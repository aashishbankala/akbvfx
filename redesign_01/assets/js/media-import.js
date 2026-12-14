(() => {
  const editorOrigin = "http://127.0.0.1:4173";
  const localEditor = /^(?:127\.0\.0\.1|localhost)$/.test(location.hostname) && location.port === "4173";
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
    let siteDirectory = fileSiteDirectory();
    let currentPath = "";
    const mediaDirectory = () => siteDirectory ? `${siteDirectory}\\assets\\media\\projects` : "Local editor unavailable";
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
    if (!localEditor) {
      localLink.hidden = false;
      dropzone.textContent = "Open the local editor above, then drop your media file there.";
      control("pick-file").textContent = "Open local editor to choose a file";
      showStatus("This file page cannot copy uploads. Use the local editor link above; run start-editor.cmd first if it is not available.");
    } else {
      fetch("/api/editor/info").then((response) => response.json()).then((info) => {
        siteDirectory = info.siteDirectory;
        updateDestination();
      }).catch(() => showStatus("The local editor service is unavailable. Start it and reload this page.", true));
    }
    const importRequest = async (url, options, apply = onImported) => {
      if (!localEditor) {
        showStatus("Open this page through the local editor before importing media.", true);
        return;
      }
      showStatus("Copying media into the site folder…");
      try {
        const response = await fetch(url, { method: "POST", headers: { "X-AKBVFX-Editor": "1", ...options.headers }, body: options.body });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Import failed.");
        const attached = apply(data.relativePath, window.AKBVFX_mediaTypeForPath?.(data.relativePath));
        showCurrent(data.relativePath);
        showStatus(`Copied to ${data.fullPath}.${attached ? " Save changes to keep it on this project." : " Select a project to use this file."}`);
      } catch (error) {
        showStatus(error.message || "Import failed.", true);
      }
    };
    const importFile = (file) => {
      if (!file) return;
      importRequest(`/api/editor/import-file?name=${encodeURIComponent(file.name)}`, { body: file });
    };
    const importSourcePath = (sourcePath, apply = onImported) => importRequest("/api/editor/import-path", {
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourcePath }),
    }, apply);
    control("pick-file").addEventListener("click", () => {
      if (!localEditor) return localLink.click();
      fileInput.click();
    });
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
      if (!localEditor) {
        showStatus("Drop the file again in the local editor tab that just opened.", true);
        localLink.click();
        return;
      }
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
