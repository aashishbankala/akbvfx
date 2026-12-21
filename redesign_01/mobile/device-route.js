(() => {
  const deviceQuery = matchMedia(
    "(max-width: 1024px), (hover: none) and (pointer: coarse) and (max-width: 1366px)"
  );
  function routeToDesktop() {
    if (deviceQuery.matches) return;
    const section = location.hash.slice(1);
    let page = "index.html";
    if (section.startsWith("work/")) {
      page = "project.html?slug=" + encodeURIComponent(decodeURIComponent(section.slice(5)));
    } else if (section === "art") {
      page = "artwork.html";
    } else if (section === "about") {
      page = "about.html";
    } else if (section === "work" || section.startsWith("work-")) {
      page = "projects.html";
    } else if (section === "contact") {
      page = "index.html#contact";
    }
    location.replace("../" + page);
  }
  routeToDesktop();
  deviceQuery.addEventListener("change", routeToDesktop);
})();
