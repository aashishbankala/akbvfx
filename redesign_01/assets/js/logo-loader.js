(() => {
  const logoUrl = new URL("../images/logo-png.png", document.currentScript.src).href;
  const style = document.createElement("style");
  style.textContent = ".logo-loader {\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: 9999;\r\n  display: grid;\r\n  place-items: center;\r\n  pointer-events: none;\r\n  background:\r\n    radial-gradient(ellipse 140% 105% at 50% 50%, rgba(164, 255, 195, 0.34) 0%, rgba(88, 255, 143, 0.28) 36%, rgba(10, 168, 83, 0.16) 68%, rgba(0, 0, 0, 0) 100%),\r\n    linear-gradient(135deg, #000 0%, #04150c 20%, #0a6035 50%, #052312 78%, #000 100%);\r\n  animation: loader-fade 1150ms cubic-bezier(0.22, 1, 0.36, 1) forwards;\r\n}\r\n\r\n.logo-loader img {\r\n  --loader-logo-x: -8px;\r\n  width: min(28vw, 180px);\r\n  height: min(28vw, 180px);\r\n  object-fit: contain;\r\n  animation: logo-bounce-out 1000ms cubic-bezier(0.2, 0.9, 0.2, 1) forwards;\r\n}\r\n\r\n.logo-loader.is-leaving img {\r\n  animation-duration: 520ms;\r\n}\r\n\r\n@keyframes logo-bounce-out {\r\n  0% {\r\n    transform: translateX(var(--loader-logo-x)) scale(0);\r\n    opacity: 0;\r\n  }\r\n  34% {\r\n    transform: translateX(var(--loader-logo-x)) scale(1.18);\r\n    opacity: 1;\r\n  }\r\n  52% {\r\n    transform: translateX(var(--loader-logo-x)) scale(0.92);\r\n    opacity: 1;\r\n  }\r\n  70% {\r\n    transform: translateX(var(--loader-logo-x)) scale(1);\r\n    opacity: 1;\r\n  }\r\n  100% {\r\n    transform: translateX(var(--loader-logo-x)) scale(0);\r\n    opacity: 0;\r\n  }\r\n}\r\n\r\n@keyframes loader-fade {\r\n  0%,\r\n  72% {\r\n    opacity: 1;\r\n  }\r\n  100% {\r\n    opacity: 0;\r\n  }\r\n}\r\n\r\n";
  document.head.append(style);
  function show() {
    document.querySelectorAll(".logo-loader").forEach(loader => loader.remove());
    const loader = document.createElement("div");
    loader.className = "logo-loader";
    loader.setAttribute("aria-hidden", "true");
    const image = document.createElement("img");
    image.src = logoUrl;
    image.alt = "";
    loader.append(image);
    document.body.append(loader);
    setTimeout(() => loader.classList.add("is-leaving"), 650);
    setTimeout(() => loader.remove(), 1150);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show, {once:true});
  else show();
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        link.target === "_blank" || link.hasAttribute("download")) return;
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin) return;
    if (target.pathname !== location.pathname ||
        (target.hash !== location.hash && (/^#work\//.test(target.hash) || /^#work\//.test(location.hash)))) show();
  }, true);
  window.addEventListener("popstate", show);
})();
