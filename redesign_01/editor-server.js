// Local-only server for previewing the portfolio and importing editor media.
const http = require("node:http");
const fs = require("node:fs");
const files = require("node:fs/promises");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const { pipeline } = require("node:stream/promises");
const { Transform } = require("node:stream");

const siteDirectory = __dirname;
const mediaDirectory = path.join(siteDirectory, "assets", "media", "projects");
const port = Number(process.env.AKBVFX_EDITOR_PORT || 4173);
const maxBytes = 2 * 1024 * 1024 * 1024;
const allowedExtensions = new Set([".mp4", ".m4v", ".mov", ".webm", ".ogv", ".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".pdf"]);
const mimeTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".avif": "image/avif",
  ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
  ".ogv": "video/ogg", ".pdf": "application/pdf",
};

const respond = (res, status, data) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
};
const cleanName = (name) => {
  const fileName = path.basename(String(name || "").replace(/\\/g, "/"));
  const extension = path.extname(fileName).toLowerCase();
  if (!allowedExtensions.has(extension)) throw Object.assign(new Error("Choose a supported video, image, or PDF file."), { status: 400 });
  const stem = path.basename(fileName, path.extname(fileName)).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^[.-]+|[.-]+$/g, "").slice(0, 100) || "media";
  return { stem, extension };
};
const candidatePath = ({ stem, extension }, suffix) => path.join(mediaDirectory, `${stem}${suffix ? `-${suffix}` : ""}${extension}`);
const resultFor = async (destination) => ({
  relativePath: `assets/media/projects/${path.basename(destination)}`,
  fullPath: destination,
  bytes: (await files.stat(destination)).size,
});
const readBody = async (req, limit) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("The request is too large."), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
};
const importPath = async (req) => {
  const input = JSON.parse(await readBody(req, 8192));
  let source = String(input.sourcePath || "").trim().replace(/^"(.*)"$/, "$1");
  if (/^file:\/\//i.test(source)) source = fileURLToPath(source);
  if (!path.isAbsolute(source)) throw Object.assign(new Error("Paste the full absolute file path."), { status: 400 });
  const file = await files.stat(source);
  if (!file.isFile()) throw Object.assign(new Error("That path is not a file."), { status: 400 });
  if (file.size > maxBytes) throw Object.assign(new Error("The file is too large for this editor."), { status: 413 });
  const name = cleanName(source);
  await files.mkdir(mediaDirectory, { recursive: true });
  if (path.dirname(source).toLowerCase() === mediaDirectory.toLowerCase()) return resultFor(source);
  for (let suffix = 0; suffix < 10000; suffix++) {
    const destination = candidatePath(name, suffix);
    try {
      await files.copyFile(source, destination, fs.constants.COPYFILE_EXCL);
      return resultFor(destination);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  throw new Error("Could not choose a destination filename.");
};
const importUpload = async (req, url) => {
  const name = cleanName(url.searchParams.get("name"));
  if (Number(req.headers["content-length"] || 0) > maxBytes) throw Object.assign(new Error("The file is too large for this editor."), { status: 413 });
  await files.mkdir(mediaDirectory, { recursive: true });
  for (let suffix = 0; suffix < 10000; suffix++) {
    const destination = candidatePath(name, suffix);
    let handle;
    try {
      handle = await files.open(destination, "wx");
    } catch (error) {
      if (error.code === "EEXIST") continue;
      throw error;
    }
    let size = 0;
    try {
      await pipeline(req, new Transform({
        transform(chunk, encoding, callback) {
          size += chunk.length;
          callback(size > maxBytes ? Object.assign(new Error("The file is too large for this editor."), { status: 413 }) : null, chunk);
        },
      }), handle.createWriteStream({ autoClose: true }));
      return resultFor(destination);
    } catch (error) {
      await files.rm(destination, { force: true });
      throw error;
    }
  }
  throw new Error("Could not choose a destination filename.");
};
const serveFile = async (req, res, url) => {
  const segments = decodeURIComponent(url.pathname).split("/").filter(Boolean);
  if (segments.some((segment) => segment === ".." || segment.startsWith("."))) return respond(res, 403, { error: "That path is not available." });
  const target = path.resolve(siteDirectory, ...(segments.length ? segments : ["index.html"]));
  const relative = path.relative(siteDirectory, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return respond(res, 403, { error: "That path is not available." });
  let stat;
  try { stat = await files.stat(target); } catch { return respond(res, 404, { error: "File not found." }); }
  if (!stat.isFile()) return respond(res, 404, { error: "File not found." });
  const type = mimeTypes[path.extname(target).toLowerCase()] || "application/octet-stream";
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  let start = 0;
  let end = stat.size - 1;
  let status = 200;
  if (req.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (!match || (!match[1] && !match[2])) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      return res.end();
    }
    if (match[1]) {
      start = Number(match[1]);
      end = match[2] ? Number(match[2]) : end;
    } else {
      start = Math.max(0, stat.size - Number(match[2]));
    }
    if (start >= stat.size || end < start) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      return res.end();
    }
    end = Math.min(end, stat.size - 1);
    headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
    status = 206;
  }
  headers["Content-Length"] = end - start + 1;
  res.writeHead(status, headers);
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(target, { start, end }).pipe(res);
};

const server = http.createServer(async (req, res) => {
  try {
    const host = String(req.headers.host || "");
    if (!new RegExp(`^(?:127\\.0\\.0\\.1|localhost):${port}$`, "i").test(host)) return respond(res, 403, { error: "Local access only." });
    const url = new URL(req.url, `http://${host}`);
    if (url.pathname.startsWith("/api/editor/")) {
      const origin = req.headers.origin;
      if (origin && origin !== `http://${host}`) return respond(res, 403, { error: "Open the site through this local editor address." });
      if (url.pathname === "/api/editor/info" && req.method === "GET") {
        return respond(res, 200, { siteDirectory, mediaDirectory });
      }
      if (req.method !== "POST" || req.headers["x-akbvfx-editor"] !== "1") return respond(res, 405, { error: "Use the project editor to import media." });
      const result = url.pathname === "/api/editor/import-path" ? await importPath(req)
        : url.pathname === "/api/editor/import-file" ? await importUpload(req, url) : null;
      return result ? respond(res, 200, result) : respond(res, 404, { error: "Import action not found." });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return respond(res, 405, { error: "Method not allowed." });
    return await serveFile(req, res, url);
  } catch (error) {
    respond(res, error.status || (error.code === "ENOENT" ? 404 : 500), { error: error.message || "Import failed." });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`AKB VFX editor: http://127.0.0.1:${port}/projects.html`);
  console.log(`Media folder: ${mediaDirectory}`);
});
