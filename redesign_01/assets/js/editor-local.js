(() => {
  const localHost = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname);
  const enabled = location.protocol === "file:" || localHost;
  window.AKBVFX_EDITOR_LOCAL = enabled;
  if (!enabled) return;
  document.querySelectorAll(".project-edit-toolbar").forEach((toolbar) => { toolbar.hidden = false; });
})();
