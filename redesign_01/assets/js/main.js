const projects = window.AKBVFX_PROJECTS || [];
const listedProjects = () => projects.filter((project) => project.slug !== "showreel-2026");
const software = window.AKBVFX_SOFTWARE || [];
const artwork = window.AKBVFX_ARTWORK || [];
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
})[char]);
const mediaSource = (value) =>
  window.AKBVFX_isSafeMediaPath?.(value) ? escapeHTML(value.trim()) : "";
const pageName = window.location.pathname.split("/").pop() || "index.html";
const navigationEntry = performance.getEntriesByType?.("navigation")?.[0];
const isReloadNavigation =
  navigationEntry?.type === "reload" || performance.navigation?.type === 1;

history.scrollRestoration = "manual";

if (isReloadNavigation && pageName === "index.html") {
  window.addEventListener("load", () => {
    window.scrollTo(0, 0);
  });
}

const createMedia = (project, className = "project-media", mediaStyle = "") => {
  const style = mediaStyle ? ` style="${mediaStyle}"` : "";
  if (project.coverType === "video") {
    const isDetail = className.includes("detail-media");
    const controls = isDetail ? " controls" : "";
    const autoplay = isDetail ? " autoplay" : "";
    const source = mediaSource(project.cover);
    const sourceAttribute = isDetail ? `src="${source}"` : `data-src="${source}"`;
    const preload = isDetail ? "auto" : "none";
    return `
      <video class="${className}"${style} ${sourceAttribute}${autoplay} muted loop${controls} playsinline preload="${preload}"></video>
    `;
  }

  if (project.coverType === "image") {
    const loading = className.includes("detail-media") ? "eager" : "lazy";
    return `
      <img class="${className}"${style} src="${mediaSource(project.cover)}" alt="${escapeHTML(project.title)}" loading="${loading}" />
    `;
  }

  return `
    <div class="${className} generated-visual ${escapeHTML(project.visualClass || "")}">
      <span>${escapeHTML(project.kicker)}</span>
    </div>
  `;
};

const normalizeSoftwareName = (name = "") => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const formatProjectTitle = (title = "") => escapeHTML(title).replace(/:\s+/g, ":<br />");

const getSoftwareLogos = (project) => {
  const projectSoftware = project.software || [];
  const seen = new Set();

  return projectSoftware
    .map((name) => {
      const normalized = normalizeSoftwareName(name);
      return software.find((item) => normalizeSoftwareName(item.name) === normalized);
    })
    .filter(Boolean)
    .filter((item) => {
      const normalized = normalizeSoftwareName(item.name);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
};

const projectSoftwareBadges = (project, style = "") => {
  const items = getSoftwareLogos(project);
  if (!items.length) return "";

  return `
    <span class="project-software-badges" data-project-element="badges"${style ? ` style="${style}"` : ""} aria-label="${escapeHTML(items.map((item) => item.name).join(", "))}">
      ${items
        .map(
          (item) => `
            <span class="project-software-badge" title="${escapeHTML(item.name)}">
              <img src="${escapeHTML(item.logo)}" alt="${escapeHTML(item.name)} logo" loading="lazy" />
            </span>
          `
        )
        .join("")}
    </span>
  `;
};

const coverCropStyle = ({ x = 0, y = 0, scale = 1 }) =>
  `object-position:${50 - x / 2}% ${50 - y / 2}%;transform:translate(${x * (scale - 1) / 2}%,${y * (scale - 1) / 2}%) scale(${scale});`;
window.AKBVFX_applyCardCoverCrop = (card, crop) => {
  const media = card?.matches?.("img, video") ? card : card?.querySelector(".project-media");
  if (!media) return;
  if (!crop) {
    media.style.objectPosition = "";
    media.style.transform = "";
    return;
  }
  media.style.objectPosition = `${50 - crop.x / 2}% ${50 - crop.y / 2}%`;
  media.style.transform = `translate(${crop.x * (crop.scale - 1) / 2}%, ${crop.y * (crop.scale - 1) / 2}%) scale(${crop.scale})`;
};

const projectCard = (project, context = "grid") => {
  const visuals = project.visuals || {};
  const cropStyle = visuals.coverCrop ? coverCropStyle(visuals.coverCrop) : "";
  const partStyle = (part, extra = "") => {
    const setting = visuals.cardElements?.[part] || {};
    const values = [extra];
    if (setting.x || setting.y) values.push(`translate:${setting.x || 0}px ${setting.y || 0}px`);
    if (Number.isFinite(setting.size)) values.push(part === "badges" ? `--badge-size:${setting.size}px` : `font-size:${setting.size}px`);
    if (Number.isFinite(setting.width)) values.push(`width:${setting.width}${part === "card" ? "%" : "px"}`);
    if (Number.isFinite(setting.height)) values.push(`height:${setting.height}px${part === "card" ? ";aspect-ratio:auto" : ""}`);
    return values.filter(Boolean).join(";");
  };
  const attr = (style) => style ? ` style="${style}"` : "";
  const radiusStyle = Number.isFinite(visuals.cardRadius) ? `border-radius:${visuals.cardRadius}px` : "";
  const cardStyle = context === "rail" ? radiusStyle : partStyle("card", radiusStyle);
  const titleStyle = partStyle("title", `${Number.isFinite(visuals.cardTitleSize) ? `font-size:${visuals.cardTitleSize}px;` : ""}${visuals.cardTitleColor ? `color:${escapeHTML(visuals.cardTitleColor)}` : ""}`);
  const kickerStyle = partStyle("kicker", `${Number.isFinite(visuals.cardKickerSize) ? `font-size:${visuals.cardKickerSize}px;` : ""}${visuals.cardKickerColor ? `color:${escapeHTML(visuals.cardKickerColor)}` : ""}`);
  const dateStyle = partStyle("date", Number.isFinite(visuals.cardMetaSize) ? `font-size:${visuals.cardMetaSize}px` : "");
  const softwareStyle = partStyle("software", Number.isFinite(visuals.cardMetaSize) ? `font-size:${visuals.cardMetaSize}px` : "");
  return `
  <a class="project-card" data-project="${escapeHTML(project.slug)}" href="project.html?slug=${encodeURIComponent(project.slug)}" aria-label="Open ${escapeHTML(project.title)}"${attr(cardStyle)}>
    ${createMedia(project, "project-media", cropStyle)}
    <span class="project-card-click-hint" aria-hidden="true"><svg viewBox="0 0 24 24"><g transform="rotate(-30 12 12)" stroke-linecap="round" stroke-linejoin="round"><path d="M9 13V6a1.5 1.5 0 0 1 3 0v5l1-1a1.5 1.5 0 0 1 2.5.5 1.5 1.5 0 0 1 2.5 1 1.5 1.5 0 0 1 2 1.5v3c0 3-2 5-5 5h-2c-2 0-3.5-1-5-3l-2.5-3.5a1.6 1.6 0 0 1 2.5-2z"/><path d="M10.5 1v1M6 3l1 1M4 7h2M15 3l-1 1"/></g></svg></span>
    ${projectSoftwareBadges(project, partStyle("badges"))}
    <div class="project-card-content" data-project-element="content"${attr(partStyle("content"))}>
      <p data-project-element="kicker"${attr(kickerStyle)}>${escapeHTML(project.kicker)}</p>
      <h3 data-project-element="title"${attr(titleStyle)}>${escapeHTML(project.title)}</h3>
      <div class="project-card-meta">
        <span data-project-element="date"${attr(dateStyle)}>${escapeHTML(project.date)}</span>
        <span data-project-element="software"${attr(softwareStyle)}>${escapeHTML(project.software.join(" / "))}</span>
      </div>
    </div>
  </a>
`;
};

const renderSoftware = () => {
  const track = document.querySelector("#softwareTrack");
  if (!track) return;

  // Two identical, viewport-wide cycles make the CSS animation seamless.
  // Each cycle contains enough chips to cover even the widest layout.
  const chips = [...software, ...software, ...software]
    .map(
      (item) => `
        <span class="software-chip ${item.tone === "mono" ? "is-mono" : ""}" title="${item.name}" aria-label="${item.name}">
          <img src="${item.logo}" alt="${item.name} logo" loading="lazy" />
        </span>
      `
    )
    .join("");
  track.innerHTML = `<div class="software-cycle">${chips}</div><div class="software-cycle" aria-hidden="true">${chips}</div>`;
};

const renderHomeProjects = () => {
  const rail = document.querySelector("#homeProjectRail");
  const displayed = listedProjects();
  if (!rail || !displayed.length) return;

  const cards = displayed.map((project) => projectCard(project, "rail")).join("");
  if (!rail.children.length) rail.innerHTML = cards.repeat(2);

  const cycleWidth = rail.children[displayed.length]?.offsetLeft - rail.children[0]?.offsetLeft;
  if (!cycleWidth) return;

  const viewportWidth = rail.parentElement?.clientWidth || window.innerWidth;
  const gap = parseFloat(window.getComputedStyle(rail).gap) || 0;
  const copies = Math.max(3, Math.ceil((viewportWidth + gap) / cycleWidth) + 2);
  if (rail.children.length !== copies * displayed.length) rail.innerHTML = cards.repeat(copies);
};

const renderProjectsGrid = () => {
  const grid = document.querySelector("#projectsGrid");
  if (!grid) return;

  grid.innerHTML = listedProjects().map((project) => projectCard(project, "grid")).join("");
};
window.AKBVFX_renderProjectsGrid = renderProjectsGrid;

const setupCardVideoPlayback = () => {
  const visibleVideos = new Set();
  const updatePlayback = (video) => {
    if (visibleVideos.has(video) && !document.hidden) {
      if (!video.hasAttribute("src") && video.dataset.src) {
        video.src = video.dataset.src;
        video.load();
      }
      if (video.paused) video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visibleVideos.add(target);
        else visibleVideos.delete(target);
        updatePlayback(target);
      });
    },
    { rootMargin: "180px 240px" }
  );

  const observeVideos = () => {
    document.querySelectorAll(".project-card video, .gallery-item video").forEach((video) => observer.observe(video));
  };

  observeVideos();
  const rail = document.querySelector("#homeProjectRail");
  const grid = document.querySelector("#projectsGrid");
  const detail = document.querySelector("#projectDetail");
  for (const container of [rail, grid, detail].filter(Boolean)) {
    new MutationObserver(() => {
      visibleVideos.forEach((video) => {
        if (!video.isConnected) {
          video.pause();
          visibleVideos.delete(video);
        }
      });
      observeVideos();
    }).observe(container, { childList: true });
  }

  document.addEventListener("visibilitychange", () => {
    visibleVideos.forEach(updatePlayback);
  });
};

const setupHeroVideoPlayback = () => {
  const video = document.querySelector("#heroVideo");
  if (!video) return;

  let isVisible = false;
  const updatePlayback = () => {
    if (isVisible && !document.hidden) {
      if (video.paused) video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    updatePlayback();
  }).observe(video);
  document.addEventListener("visibilitychange", updatePlayback);
};

const renderArtworkGrid = () => {
  const grid = document.querySelector("#artworkGrid");
  if (!grid) return;

  grid.innerHTML = artwork
    .map((item, index) => {
      const ratio = item.ratio || "4 / 5";
      const label = `Open ${item.title}`;
      const layoutClass = item.layout ? ` art-${item.layout}` : "";

      if (item.type === "image") {
        return `
          <a class="art-card${layoutClass}" href="${item.src}" style="--art-ratio: ${ratio}; --art-delay: ${Math.min(index % 6, 5) * 34}ms" data-art-index="${index}" data-reveal aria-label="${label}">
            <img src="${item.src}" alt="${item.title}" loading="lazy" decoding="async" />
            <span class="art-card-caption">${item.title}</span>
          </a>
        `;
      }

      if (item.type === "video") {
        return `
          <a class="art-card${layoutClass}" href="${item.src}" style="--art-ratio: ${ratio}; --art-delay: ${Math.min(index % 6, 5) * 34}ms" data-art-index="${index}" data-reveal aria-label="${label}">
            <video src="${item.src}" autoplay muted loop playsinline></video>
            <span class="art-card-caption">${item.title}</span>
          </a>
        `;
      }

      return `
        <a class="art-card${layoutClass}" href="#" style="--art-ratio: ${ratio}; --art-delay: ${Math.min(index % 6, 5) * 34}ms" data-art-index="${index}" data-reveal aria-label="${label}">
          <div class="art-placeholder ${item.visualClass || ""}"></div>
          <span class="art-card-caption">${item.title}</span>
        </a>
      `;
    })
    .join("");
};

const setupArtworkLightbox = () => {
  const grid = document.querySelector("#artworkGrid");
  if (!grid || !artwork.length) return;

  let activeIndex = 0;

  const lightbox = document.createElement("div");
  lightbox.className = "art-lightbox";
  lightbox.setAttribute("aria-hidden", "true");
  lightbox.innerHTML = `
    <button class="art-lightbox-close" type="button" aria-label="Close artwork preview">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.4 5 19 17.6 17.6 19 5 6.4 6.4 5Zm11.2 0L19 6.4 6.4 19 5 17.6 17.6 5Z" />
      </svg>
    </button>
    <button class="rail-arrow art-lightbox-arrow art-lightbox-prev" type="button" aria-label="Previous artwork">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.8 5 8 12l6.8 7 1.4-1.42L10.8 12l5.4-5.58L14.8 5Z" />
      </svg>
    </button>
    <figure class="art-lightbox-frame">
      <img src="" alt="" />
      <figcaption></figcaption>
    </figure>
    <button class="rail-arrow art-lightbox-arrow art-lightbox-next" type="button" aria-label="Next artwork">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m9.2 19 6.8-7-6.8-7-1.4 1.42L13.2 12l-5.4 5.58L9.2 19Z" />
      </svg>
    </button>
  `;
  document.body.appendChild(lightbox);

  const image = lightbox.querySelector("img");
  const caption = lightbox.querySelector("figcaption");
  const closeButton = lightbox.querySelector(".art-lightbox-close");
  const previousButton = lightbox.querySelector(".art-lightbox-prev");
  const nextButton = lightbox.querySelector(".art-lightbox-next");

  const showArtwork = (index) => {
    activeIndex = (index + artwork.length) % artwork.length;
    const item = artwork[activeIndex];
    image.src = item.src;
    image.alt = item.title;
    caption.textContent = item.title;
  };

  const openArtwork = (index) => {
    showArtwork(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("has-art-lightbox");
    closeButton.focus({ preventScroll: true });
  };

  const closeArtwork = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("has-art-lightbox");
    image.removeAttribute("src");
  };

  grid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-art-index]");
    if (!card) return;

    event.preventDefault();
    openArtwork(Number(card.getAttribute("data-art-index")) || 0);
  });

  previousButton.addEventListener("click", () => showArtwork(activeIndex - 1));
  nextButton.addEventListener("click", () => showArtwork(activeIndex + 1));
  closeButton.addEventListener("click", closeArtwork);

  lightbox.addEventListener("click", (event) => {
    const interactiveElement = event.target.closest(
      ".art-lightbox-frame img, .art-lightbox-arrow, .art-lightbox-close"
    );

    if (!interactiveElement) closeArtwork();
  });

  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("is-open")) return;

    if (event.key === "Escape") closeArtwork();
    if (event.key === "ArrowLeft") showArtwork(activeIndex - 1);
    if (event.key === "ArrowRight") showArtwork(activeIndex + 1);
  });
};

const renderGalleryItem = (item, showCaption = true, index = 0) => {
  const layoutClass = ["half", "wide"].includes(item.layout) ? ` gallery-${item.layout}` : "";
  const caption = item.caption || "";
  const mediaLabel = escapeHTML(caption || item.alt || "project media");
  const figcaption = caption && showCaption ? `<figcaption data-edit-field="galleryCaption:${index}">${escapeHTML(caption)}</figcaption>` : "";
  const src = mediaSource(item.src);

  if (item.type === "video") {
    return `
      <figure class="gallery-item${layoutClass}" data-edit-media="gallery" data-media-index="${index}">
        <video data-src="${src}" aria-label="${mediaLabel}" muted loop controls playsinline preload="none"></video>
        ${figcaption}
      </figure>
    `;
  }

  if (item.type === "pdf") {
    return `
      <figure class="gallery-item gallery-pdf${layoutClass}" data-edit-media="gallery" data-media-index="${index}">
        <iframe src="${src}" title="${mediaLabel}" loading="lazy"></iframe>
        ${figcaption}
      </figure>
    `;
  }

  return `
    <figure class="gallery-item${layoutClass}" data-edit-media="gallery" data-media-index="${index}">
      <a class="gallery-image-link" href="${src}" target="_blank" rel="noreferrer" aria-label="Open ${mediaLabel}">
        <img src="${src}" alt="${mediaLabel}" loading="lazy" decoding="async" />
      </a>
      ${figcaption}
    </figure>
  `;
};

const projectCopy = (project, key, fallback) => Object.hasOwn(project.copy || {}, key)
  ? project.copy[key] : fallback;

const renderProjectDetail = () => {
  const detail = document.querySelector("#projectDetail");
  if (!detail) return;

  const slug = new URLSearchParams(window.location.search).get("slug") || projects[0]?.slug;
  const project = projects.find((item) => item.slug === slug);
  const navigationProjects = listedProjects();
  const projectIndex = navigationProjects.findIndex((item) => item.slug === slug);
  const previousProject =
    projectIndex >= 0 && navigationProjects.length > 1
      ? navigationProjects[(projectIndex - 1 + navigationProjects.length) % navigationProjects.length]
      : null;
  const nextProject =
    projectIndex >= 0 && navigationProjects.length > 1 ? navigationProjects[(projectIndex + 1) % navigationProjects.length] : null;

  if (!project) {
    detail.innerHTML = `
      <section class="page-hero" data-reveal>
        <p class="eyebrow">Project not found</p>
        <h1>This project is not available yet.</h1>
        <a class="button button-primary" href="projects.html">Back to Projects</a>
      </section>
    `;
    return;
  }

  document.title = `${project.title} | AKB VFX`;

  detail.innerHTML = `
    <article class="detail-page" data-project="${escapeHTML(project.slug)}">
      <section class="detail-hero" data-reveal>
        <div class="detail-copy">
          <a class="button button-ghost back-link" href="projects.html" data-edit-field="copy.back">${escapeHTML(projectCopy(project, "back", "Back to Projects"))}</a>
          <p class="eyebrow" data-edit-field="kicker">${escapeHTML(project.kicker)}</p>
          <h1 data-edit-field="title">${formatProjectTitle(project.title)}</h1>
          <p class="project-description" data-edit-field="description">${escapeHTML(project.description)}</p>
        </div>
        <div class="detail-media-wrap" data-edit-media="cover">
          ${createMedia(project, "detail-media")}
        </div>
      </section>

      <section class="detail-meta-grid" data-reveal>
        <div>
          <span data-edit-field="copy.dateLabel">${escapeHTML(projectCopy(project, "dateLabel", "Project Date"))}</span>
          <strong data-edit-field="date">${escapeHTML(project.date)}</strong>
        </div>
        <div>
          <span data-edit-field="copy.roleLabel">${escapeHTML(projectCopy(project, "roleLabel", "Responsibility"))}</span>
          <strong data-edit-field="role">${escapeHTML(project.role)}</strong>
        </div>
        <div>
          <span data-edit-field="copy.softwareLabel">${escapeHTML(projectCopy(project, "softwareLabel", "Primary Software"))}</span>
          <strong data-edit-field="software">${escapeHTML(project.software.join(", "))}</strong>
        </div>
        ${
          project.slug === "unreal-one-last-time-cybercity"
            ? ""
            : `<div>
                <span data-edit-field="copy.rendererLabel">${escapeHTML(projectCopy(project, "rendererLabel", "Renderer"))}</span>
                <strong data-edit-field="renderer">${escapeHTML(project.renderer)}</strong>
              </div>`
        }
      </section>

      <section class="detail-gallery" data-reveal>
        <div class="section-heading">
          <p class="eyebrow" data-edit-field="copy.mediaLabel">${escapeHTML(projectCopy(project, "mediaLabel", "Project Media"))}</p>
          <h2 data-edit-field="breakdownHeading">${escapeHTML(project.breakdownHeading || "Technical Process & BTS")}</h2>
        </div>
        ${
          project.gallery.length
            ? `<div class="gallery-grid">${project.gallery
                .map((item, index) => renderGalleryItem(item, project.slug === "houdini-venom-tendrils", index))
                .join("")}</div>`
            : `<div class="empty-gallery">
                <p data-edit-field="copy.emptyGallery">${escapeHTML(projectCopy(project, "emptyGallery", "Additional behind-the-scenes media will appear here when it is ready for this project."))}</p>
              </div>`
        }
      </section>

      ${
        nextProject
          ? `<nav class="project-detail-nav" data-reveal aria-label="Project navigation">
              <a class="button button-deep-green previous-project-link" href="project.html?slug=${encodeURIComponent(previousProject.slug)}">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m14 5 7 7-7 7-1.4-1.45 4.5-4.55H3v-2h14.1l-4.5-4.55L14 5Z" />
                </svg>
                <span data-edit-field="copy.previousLabel">${escapeHTML(projectCopy(project, "previousLabel", "Previous Project"))}</span>
                <strong data-edit-field="copy.previousTitle">${escapeHTML(projectCopy(project, "previousTitle", previousProject.title))}</strong>
              </a>
              <a class="button button-ghost all-projects-link" href="projects.html" data-edit-field="copy.allLabel">${escapeHTML(projectCopy(project, "allLabel", "All Projects"))}</a>
              <a class="button button-deep-green next-project-link" href="project.html?slug=${encodeURIComponent(nextProject.slug)}">
                <span data-edit-field="copy.nextLabel">${escapeHTML(projectCopy(project, "nextLabel", "Next Project"))}</span>
                <strong data-edit-field="copy.nextTitle">${escapeHTML(projectCopy(project, "nextTitle", nextProject.title))}</strong>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m14 5 7 7-7 7-1.4-1.45 4.5-4.55H3v-2h14.1l-4.5-4.55L14 5Z" />
                </svg>
              </a>
            </nav>`
          : ""
      }
      ${(project.visuals?.extraText || []).map((box) => `
        <div class="detail-free-text" data-edit-field="extra:${escapeHTML(box.id)}"
          style="left:${Number(box.x) || 0}px;top:${Number(box.y) || 0}px;width:${Number(box.width) || 240}px;font-weight:${Number(box.weight) || 600};font-style:${box.style === "italic" ? "italic" : "normal"};text-align:${["left", "center", "right"].includes(box.align) ? box.align : "left"};text-transform:${box.transform === "uppercase" ? "uppercase" : "none"}">${escapeHTML(box.text)}</div>
      `).join("")}
    </article>
  `;
  window.AKBVFX_applyProjectVisuals?.(detail, project);
};

window.AKBVFX_renderProjectDetail = renderProjectDetail;

const setupVideoControls = () => {
  const button = document.querySelector("#soundToggle");
  const video = document.querySelector("#heroVideo");
  if (!button || !video) return;

  const icon = button.querySelector("img");
  const updateButton = () => {
    const label = video.muted ? "Turn sound on" : "Turn sound off";
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    if (icon) {
      icon.src = video.muted ? "assets/images/ui/sound-off.png" : "assets/images/ui/sound-on.png";
    }
  };

  updateButton();
  video.addEventListener("volumechange", updateButton);

  button.addEventListener("click", () => {
    video.muted = !video.muted;
    updateButton();
    if (video.paused) video.play();
  });
};

const setupDemoReelFullscreen = () => {
  const button = document.querySelector("#watchDemoReel");
  const video = document.querySelector("#heroVideo");
  const cover = document.querySelector(".hero-video-link");
  if (!button || !video) return;

  let wasMuted = video.muted;
  const restoreBackgroundVideo = () => {
    if (document.fullscreenElement === video || video.webkitDisplayingFullscreen) return;
    video.controls = false;
    video.muted = wasMuted;
  };

  const openFullscreen = (restart) => {
    wasMuted = video.muted;
    video.controls = true;
    video.muted = false;
    if (restart) video.currentTime = 0;

    if (video.requestFullscreen) {
      video.requestFullscreen().catch(restoreBackgroundVideo);
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    } else {
      restoreBackgroundVideo();
      return;
    }

    video.play().catch(() => {});
  };

  button.addEventListener("click", () => openFullscreen(true));
  cover?.addEventListener("click", (event) => {
    event.preventDefault();
    openFullscreen(false);
  });

  document.addEventListener("fullscreenchange", restoreBackgroundVideo);
  video.addEventListener("webkitendfullscreen", restoreBackgroundVideo);
};

const setupReveal = () => {
  const elements = document.querySelectorAll("[data-reveal]");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-visible");
      });
    },
    { threshold: 0.18 }
  );

  elements.forEach((element) => observer.observe(element));
};

const setupScrollMotion = () => {
  const root = document.documentElement;
  let ticking = false;

  const update = () => {
    const height = Math.max(window.innerHeight, 1);
    const amount = Math.min(window.scrollY / height, 1.6);
    const glow = Math.min(Math.max((window.scrollY - height * 0.82) / (height * 0.42), 0), 1);
    const navFade = Math.min(Math.max((window.scrollY - 72) / 72, 0), 1);
    root.style.setProperty("--scroll-progress", amount.toFixed(3));
    root.style.setProperty("--background-glow", glow.toFixed(3));
    root.style.setProperty("--nav-fade-opacity", navFade.toFixed(3));
  };

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    },
    { passive: true }
  );

  window.addEventListener("resize", update);
  update();
};

const setupMobileNav = () => {
  const topbar = document.querySelector(".topbar");
  const toggle = document.querySelector(".mobile-nav-toggle");
  if (!topbar || !toggle) return;
  const currentLink = topbar.querySelector(".main-nav a[aria-current='page']");
  const currentPath = window.location.pathname.split("/").pop() || "index.html";
  const fallbackPage =
    currentPath === "project.html"
      ? "Projects"
      : currentPath === "index.html"
        ? "Demo Reel"
        : "Menu";
  const currentPage = document.createElement("button");
  currentPage.className = "mobile-current-page";
  currentPage.type = "button";
  currentPage.textContent = currentLink?.textContent?.trim() || fallbackPage;
  currentPage.setAttribute("aria-label", "Open menu");
  topbar.insertBefore(currentPage, toggle);

  const closeMenu = () => {
    topbar.classList.remove("nav-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    currentPage.setAttribute("aria-label", "Open menu");
  };

  const toggleMenu = () => {
    const isOpen = topbar.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    currentPage.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  };

  toggle.addEventListener("click", toggleMenu);
  currentPage.addEventListener("click", toggleMenu);

  topbar.querySelectorAll(".main-nav a, .social-links a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeMenu();
  });
};

const setupProjectRailControls = () => {
  const rail = document.querySelector(".project-rail");
  if (!rail) return;

  document.querySelectorAll("[data-project-nudge]").forEach((button) => {
    button.addEventListener("click", () => {
      const direction = Number(button.getAttribute("data-project-nudge")) || 1;
      rail.dispatchEvent(
        new CustomEvent("akb:nudge-scroll", {
          detail: { direction },
        })
      );
      button.classList.add("is-active");
      window.setTimeout(() => button.classList.remove("is-active"), 520);
    });
  });
};

const setupAutoScroll = () => {
  const scrollers = [
    {
      element: document.querySelector(".project-rail"),
      speed: 78,
      responsiveBoost: 0.04,
    },
  ].filter((item) => item.element);

  scrollers.forEach(({ element, speed, responsiveBoost = 0 }) => {
    const isProjectRail = element.classList.contains("project-rail");
    let lastTime = performance.now();
    let loopPoint = 0;
    let hasSetInitialPosition = false;
    let nudgeSpeed = 0;
    let nudgeUntil = 0;
    let canScroll = false;
    let isVisible = false;
    let isTouching = false;
    let resumeAt = 0;

    const currentSpeed = () => speed + Math.min(window.innerWidth, 2200) * responsiveBoost;

    const measure = () => {
      if (isProjectRail) {
        const cards = element.querySelectorAll(".project-card");
        loopPoint = (cards[listedProjects().length]?.offsetLeft || 0) - (cards[0]?.offsetLeft || 0);
      } else {
        loopPoint = element.scrollWidth / 3;
      }
      canScroll = loopPoint > 0 && element.scrollWidth > element.clientWidth;
      if (!canScroll) return;

      if (element.scrollLeft < 1) {
        element.scrollLeft = loopPoint;
      }
      hasSetInitialPosition = true;
    };

    const normalize = () => {
      if (!loopPoint) measure();
      if (!loopPoint) return;

      if (element.scrollLeft >= loopPoint * 2) {
        element.scrollLeft -= loopPoint;
      } else if (element.scrollLeft <= 0) {
        element.scrollLeft += loopPoint;
      }
    };

    // Let touch take over the moving rail, then resume its automatic drift
    // after the swipe has had time to settle.
    if (isProjectRail) {
      let settleTimer;
      element.addEventListener("touchstart", () => {
        isTouching = true;
        window.clearTimeout(settleTimer);
      }, { passive: true });
      const finishTouch = () => {
        isTouching = false;
        resumeAt = performance.now() + 3200;
      };
      element.addEventListener("touchend", finishTouch, { passive: true });
      element.addEventListener("touchcancel", finishTouch, { passive: true });
      element.addEventListener("scroll", () => {
        if (window.innerWidth > 900 || !loopPoint || (!isTouching && performance.now() >= resumeAt)) return;
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          if (isTouching) return;
          const position = element.scrollLeft;
          if (position < loopPoint * 0.5) element.scrollLeft = position + loopPoint;
          else if (position > loopPoint * 2.5) element.scrollLeft = position - loopPoint;
        }, 160);
      }, { passive: true });
    }

    window.addEventListener("resize", () => {
      const preservePosition = isProjectRail && hasSetInitialPosition && loopPoint > 0;
      const phase = preservePosition ? (element.scrollLeft % loopPoint) / loopPoint : 0;
      if (isProjectRail) renderHomeProjects();
      measure();
      if (preservePosition && loopPoint) element.scrollLeft = loopPoint * (1 + phase);
    });
    new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { rootMargin: "200px" }
    ).observe(element);
    window.requestAnimationFrame(() => {
      measure();
      window.requestAnimationFrame(measure);
    });

    element.addEventListener("akb:nudge-scroll", (event) => {
      const direction = event.detail?.direction || 1;
      nudgeSpeed = direction * Math.max(currentSpeed() * 5.5, element.clientWidth * 1.4);
      nudgeUntil = performance.now() + 520;
    });

    const tick = (now) => {
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (isVisible && canScroll && !document.hidden && !isTouching && now >= resumeAt) {
        const boost = now < nudgeUntil ? nudgeSpeed : 0;
        element.scrollLeft += (currentSpeed() + boost) * delta;
        normalize();
      }

      window.requestAnimationFrame(tick);
    };

    window.requestAnimationFrame(tick);
  });
};

const setupParticleField = () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "particle-field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    canvas.remove();
    return;
  }

  const random = (() => {
    let seed = 94281;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  })();

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particles = [];
  let lastTime = performance.now();
  let scrollX = 0;
  let scrollTargetX = window.scrollY * 0.1;

  const wrap = (value, min, max) => {
    const range = max - min;
    return ((((value - min) % range) + range) % range) + min;
  };

  const createParticles = () => {
    const count = Math.min(150, Math.max(76, Math.floor((width * height) / 14500)));
    particles = Array.from({ length: count }, () => ({
      x: random() * width,
      y: random() * height,
      radius: 0.55 + random() * 1.65,
      alpha: 0.12 + random() * 0.26,
      hueMix: random(),
      vx: 3 + random() * 7,
      vy: -2.5 - random() * 5.5,
      phase: random() * Math.PI * 2,
      orbitX: 8 + random() * 34,
      orbitY: 6 + random() * 24,
      speedX: 0.18 + random() * 0.36,
      speedY: 0.16 + random() * 0.32,
    }));
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    createParticles();
  };

  const updateScrollTarget = () => {
    scrollTargetX = window.scrollY * 0.1;
  };

  const draw = (now) => {
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    const time = now * 0.001;
    lastTime = now;
    scrollX += (scrollTargetX - scrollX) * 0.08;

    context.clearRect(0, 0, width, height);

    particles.forEach((particle) => {
      particle.x = wrap(particle.x + particle.vx * delta, -70, width + 70);
      particle.y = wrap(particle.y + particle.vy * delta, -70, height + 70);

      const x = wrap(
        particle.x + scrollX + Math.sin(time * particle.speedX + particle.phase) * particle.orbitX,
        -80,
        width + 80
      );
      const y = wrap(
        particle.y + Math.cos(time * particle.speedY + particle.phase) * particle.orbitY,
        -80,
        height + 80
      );
      const glow = context.createRadialGradient(x, y, 0, x, y, particle.radius * 4.6);
      const color =
        particle.hueMix > 0.68
          ? `138, 255, 220`
          : particle.hueMix > 0.34
            ? `88, 255, 143`
            : `10, 168, 83`;

      glow.addColorStop(0, `rgba(${color}, ${particle.alpha * 0.55})`);
      glow.addColorStop(0.34, `rgba(${color}, ${particle.alpha * 0.14})`);
      glow.addColorStop(1, `rgba(${color}, 0)`);

      context.fillStyle = glow;
      context.beginPath();
      context.arc(x, y, particle.radius * 4.6, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = `rgba(${color}, ${Math.min(particle.alpha + 0.08, 0.42)})`;
      context.beginPath();
      context.arc(x, y, particle.radius, 0, Math.PI * 2);
      context.fill();
    });

    window.requestAnimationFrame(draw);
  };

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  resize();
  window.requestAnimationFrame(draw);
};

renderSoftware();
renderHomeProjects();
renderProjectsGrid();
renderProjectDetail();
setupCardVideoPlayback();
setupHeroVideoPlayback();
renderArtworkGrid();
setupArtworkLightbox();
setupVideoControls();
setupDemoReelFullscreen();
setupReveal();
setupScrollMotion();
setupMobileNav();
setupProjectRailControls();
setupAutoScroll();
setupParticleField();
