(() => {
  const editorOrigin = "http://127.0.0.1:4173";
  const localEditor = /^(?:127\.0\.0\.1|localhost)$/.test(location.hostname) && location.port === "4173";
  const filePage = location.protocol === "file:";
  const allowedExtensions = new Set([".mp4", ".m4v", ".mov", ".webm", ".ogv", ".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".pdf"]);
  window.AKBVFX_mediaFileName = (path) => decodeURIComponent(String(path || "").split(/[?#]/, 1)[0].split(/[\\/]/).pop() || "");
  const fileSiteDirectory = () => {
    if (location.protocol !== "file:") return "";
    const pathname = decodeURIComponent(location.pathname).replace(/^\/([a-zA-Z]:)/, "$1").replace(/\//g, "\\");
    return pathname.slice(0, pathname.lastIndexOf("\\"));
  };
  window.AKBVFX_initMediaImport = ({ root, dropTarget = root, onImported }) => {
    if (!root) return null;
    const control = (name) => root.querySelector(`[data-media-${name}]`);
    const dropzone = control("dropzone");
    const fileInput = control("file-input");
    const sourceInput = control("source-path");
    const status = control("import-status");
    const localLink = control("local-link");
    const connectButton = control("connect-folder");
    let siteDirectory = fileSiteDirectory();
    let siteHandle = null;
    let currentPath = "";
    const mediaDirectory = () => siteDirectory ? `${siteDirectory}\\assets\\media\\projects` : "Site folder unavailable";
    const fullPath = (value) => {
      const path = String(value || "").trim();
      if (!path || !siteDirectory || !/^assets\//i.test(path)) return path;
      return `${siteDirectory}\\${path.split(/[?#]/, 1)[0].replace(/\//g, "\\")}`;
    };
    const isAbsoluteSourcePath = (value) => /^(?:[a-zA-Z]:[\\/]|\\\\|file:\/\/)/i.test(String(value || "").trim().replace(/^"/, ""));
    const showCurrent = (value) => {
      currentPath = String(value || "");
      control("current-path").textContent = fullPath(currentPath) || "Select media to see its full path.";
    };
    const showStatus = (message, error = false) => {
      status.textContent = message;
      status.classList.toggle("is-error", error);
    };
    const updateDestination = () => {
      control("destination").textContent = mediaDirectory();
      showCurrent(currentPath);
    };
    updateDestination();
    const page = location.pathname.split("/").pop() || "projects.html";
    localLink.href = `${editorOrigin}/${page}${location.search}`;
    if (filePage && typeof window.showDirectoryPicker === "function") {
      connectButton.hidden = false;
      showStatus("Connect the redesign_01 site folder once, then choose or drop a file here.");
    } else if (localEditor) {
      fetch("/api/editor/info").then((response) => response.json()).then((info) => {
        siteDirectory = info.siteDirectory;
        updateDestination();
      }).catch(() => showStatus("The local editor service is unavailable. Start it and reload this page.", true));
    } else {
      localLink.hidden = false;
      showStatus("Direct folder access is unavailable in this browser. Open the local editor to import media.", true);
    }
    connectButton?.addEventListener("click", async () => {
      try {
        const handle = await window.showDirectoryPicker({ mode: "readwrite", id: "akbvfx-redesign-site" });
        if (handle.name !== "redesign_01") throw new Error("Wrong site folder");
        await handle.getFileHandle("projects.html");
        const assets = await handle.getDirectoryHandle("assets");
        const media = await assets.getDirectoryHandle("media");
        await media.getDirectoryHandle("projects");
        siteHandle = handle;
        connectButton.textContent = "Site folder connected ✓";
        showStatus("Site folder connected. Choose or drop a file to copy it into assets/media/projects.");
      } catch (error) {
        if (error.name !== "AbortError") showStatus("Select the redesign_01 folder containing projects.html and assets/media/projects.", true);
      }
    });
    const applyImported = (relativePath, absolutePath, apply = onImported) => {
      const type = window.AKBVFX_mediaTypeForPath?.(relativePath);
      const attached = apply(relativePath, type);
      showCurrent(relativePath);
      root.dispatchEvent(new CustomEvent("akbvfx:media-imported", { detail: { path: relativePath, type, fullPath: absolutePath }, bubbles: true }));
      showStatus(`Copied to ${absolutePath}.${attached ? " Save changes to keep it on this project." : " Select a project to use this file."}`);
    };
    const importRequest = async (url, options, apply = onImported) => {
      if (!localEditor) {
        showStatus("Use Choose a file or drag and drop on this page.", true);
        return;
      }
      showStatus("Copying media into the site folder…");
      try {
        const response = await fetch(url, { method: "POST", headers: { "X-AKBVFX-Editor": "1", ...options.headers }, body: options.body });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Import failed.");
        applyImported(data.relativePath, data.fullPath, apply);
      } catch (error) {
        showStatus(error.message || "Import failed.", true);
      }
    };
    const importFile = async (file) => {
      if (!file) return;
      if (localEditor) return importRequest(`/api/editor/import-file?name=${encodeURIComponent(file.name)}`, { body: file });
      if (!filePage || !siteHandle) return showStatus("Click Connect site folder first, select redesign_01, then choose or drop the file again.", true);
      try {
        const originalName = String(file.name || "").split(/[\\/]/).pop();
        const extension = (originalName.match(/\.[^.]+$/)?.[0] || "").toLowerCase();
        if (!allowedExtensions.has(extension)) throw new Error("Choose a supported video, image, or PDF file.");
        if (file.size > 2 * 1024 * 1024 * 1024) throw new Error("The file is larger than the 2 GB import limit.");
        const stem = originalName.slice(0, -extension.length).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^[.-]+|[.-]+$/g, "").slice(0, 100) || "media";
        showStatus("Copying media into the site folder…");
        const assets = await siteHandle.getDirectoryHandle("assets");
        const media = await assets.getDirectoryHandle("media");
        const directory = await media.getDirectoryHandle("projects");
        let name;
        for (let suffix = 0; ; suffix += 1) {
          name = `${stem}${suffix ? `-${suffix}` : ""}${extension}`;
          try { await directory.getFileHandle(name); }
          catch (error) { if (error.name === "NotFoundError") break; throw error; }
        }
        const destination = await directory.getFileHandle(name, { create: true });
        const writable = await destination.createWritable();
        try { await writable.write(file); await writable.close(); }
        catch (error) { await writable.abort().catch(() => {}); throw error; }
        const relativePath = `assets/media/projects/${name}`;
        applyImported(relativePath, fullPath(relativePath));
      } catch (error) {
        showStatus(error.message || "Could not copy this file. Reconnect the site folder and try again.", true);
      }
    };
    const importSourcePath = (sourcePath, apply = onImported) => importRequest("/api/editor/import-path", {
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourcePath }),
    }, apply);
    control("pick-file").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      importFile(fileInput.files?.[0]);
      fileInput.value = "";
    });
    control("import-path").addEventListener("click", () => {
      const sourcePath = sourceInput.value.trim();
      if (!sourcePath) return showStatus("Paste the full source file path first.", true);
      importSourcePath(sourcePath);
    });
    sourceInput.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      control("import-path").click();
    });
    dropTarget.addEventListener("dragover", (event) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      dropzone.classList.add("is-dragover");
    });
    dropTarget.addEventListener("dragleave", (event) => {
      if (!dropTarget.contains(event.relatedTarget)) dropzone.classList.remove("is-dragover");
    });
    dropTarget.addEventListener("drop", (event) => {
      if (!event.dataTransfer?.files?.length) return;
      event.preventDefault();
      dropzone.classList.remove("is-dragover");
      importFile(event.dataTransfer.files[0]);
    });
    control("copy-path").addEventListener("click", async () => {
      const value = fullPath(currentPath);
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showStatus("Full path copied.");
      } catch {
        showStatus("Select the full path shown above to copy it.");
      }
    });
    return { showCurrent, fullPath, isAbsoluteSourcePath, importSourcePath };
  };
})();
