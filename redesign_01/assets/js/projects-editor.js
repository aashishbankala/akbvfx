(() => {
  if (!window.AKBVFX_EDITOR_LOCAL) return;
  const panel = document.querySelector("#projectsEditor");
  const form = document.querySelector("#projectsEditForm");
  const grid = document.querySelector("#projectsGrid");
  if (!panel || !form || !grid) return;

  const projects = window.AKBVFX_PROJECTS;
  const defaults = window.AKBVFX_PROJECT_DEFAULTS;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const control = (id) => document.querySelector(`#${id}`);
  const status = control("projectsEditStatus");
  let mediaImport = null;
  const trigger = control("projectsEditOpen");
  const addTrigger = control("projectsAddOpen");
  const heading = document.querySelector("[data-projects-heading]");
  const settingsKey = "akbvfx-projects-page-settings-v1";
  const historyKey = "akbvfx-projects-page-history-v1";
  const builtInSlugs = new Set(window.AKBVFX_BUILT_IN_PROJECT_SLUGS);
  const builtInDefaults = defaults.filter((item) => builtInSlugs.has(item.slug)).map(clone);
  const currentCustomProjects = () => projects
    .filter((project) => !builtInSlugs.has(project.slug))
    .map((project) => window.AKBVFX_normalizeCustomProject(project))
    .filter(Boolean);
  const defaultSettings = {
    eyebrow: "Work", main: "Project", accentText: "Breakdowns", color: "#88eea4", size: null, elements: {},
    ...(window.AKBVFX_PUBLISHED_STATE?.settings || {}),
  };
  const normalizeSettings = (value) => {
    const input = value && typeof value === "object" ? value : defaultSettings;
    const size = Number(input.size);
    const elements = {};
    const dimension = (value, fallback) => Number.isFinite(Number(value))
      ? Math.max(0, Number(value)) : fallback;
    for (const part of ["eyebrow", "bar", "eyebrowText", "heading", "main", "accent"]) {
      const item = input.elements?.[part];
      if (!item || typeof item !== "object") continue;
      const bounded = (value, fallback, min, max) => Number.isFinite(Number(value))
        ? Math.max(min, Math.min(max, Number(value))) : fallback;
      elements[part] = {
        x: bounded(item.x, 0, -500, 500),
        y: bounded(item.y, 0, -500, 500),
        ...(item.size != null ? { size: bounded(item.size, 48, 10, 128) } : {}),
        ...(item.width != null ? { width: dimension(item.width, 500) } : {}),
        ...(item.height != null ? { height: dimension(item.height, 80) } : {}),
      };
    }
    return {
      eyebrow: typeof input.eyebrow === "string" ? input.eyebrow.slice(0, 100) : defaultSettings.eyebrow,
      main: typeof input.main === "string" ? input.main.slice(0, 100) : defaultSettings.main,
      accentText: typeof input.accentText === "string" ? input.accentText.slice(0, 100) : defaultSettings.accentText,
      color: /^#[0-9a-f]{6}$/i.test(input.color || "") ? input.color : defaultSettings.color,
      size: input.size != null && Number.isFinite(size) ? Math.max(32, Math.min(100, size)) : null,
      elements,
    };
  };
  let settings = clone(defaultSettings);
  try {
    settings = normalizeSettings(JSON.parse(localStorage.getItem(settingsKey) || "null"));
  } catch (error) {
    // The page remains editable when browser storage is unavailable.
  }
  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle("is-error", error);
  };
  const toHex = (color) => {
    if (/^#[0-9a-f]{6}$/i.test(color || "")) return color;
    const rgb = String(color || "").match(/\d+/g)?.slice(0, 3);
    return rgb?.length === 3 ? `#${rgb.map((part) => Number(part).toString(16).padStart(2, "0")).join("")}` : "#f4f7f3";
  };
  const renderHeading = () => {
    control("projectsHeadingEyebrowText").textContent = settings.eyebrow;
    control("projectsHeadingMain").textContent = settings.main;
    control("projectsHeadingAccent").textContent = settings.accentText;
    heading.style.setProperty("--projects-accent", settings.color);
    control("projectsHeadingTitle").style.fontSize = settings.size == null ? "" : `${settings.size}px`;
    for (const [part, id] of [["eyebrow", "projectsHeadingEyebrow"], ["bar", "projectsHeadingBar"], ["eyebrowText", "projectsHeadingEyebrowText"], ["heading", "projectsHeadingTitle"], ["main", "projectsHeadingMain"], ["accent", "projectsHeadingAccent"]]) {
      const element = control(id);
      const item = settings.elements?.[part] || {};
      element.style.translate = item.x || item.y ? `${item.x || 0}px ${item.y || 0}px` : "";
      element.style.fontSize = item.size == null ? (part === "heading" && settings.size != null ? `${settings.size}px` : "") : `${item.size}px`;
      element.style.width = item.width == null ? "" : `${item.width}px`;
      element.style.height = item.height == null ? "" : `${item.height}px`;
    }
  };
  const renderGrid = () => {
    closeCrop();
    window.AKBVFX_renderProjectsGrid?.();
  };
  renderHeading();

  let selected = null;
  let selectionAnchorSlug = null;
  let cropMode = null;
  let cropDrag = null;
  const cropFrom = (value) => ({ x: 0, y: 0, scale: 1, ...value });
  const cropValue = (project) => cropFrom(project?.visuals?.coverCrop);
  const sameCrop = (a, b) => {
    const first = cropFrom(a);
    const second = cropFrom(b);
    return first.x === second.x && first.y === second.y && first.scale === second.scale;
  };
  const clampCrop = (value, min, max) => Math.max(min, Math.min(max, value));
  const updateCropControls = (crop) => {
    control("projectsCropZoom").value = Math.round(crop.scale * 100);
    control("projectsCropZoomOutput").textContent = `${Math.round(crop.scale * 100)}%`;
  };
  const positionCropGhost = () => {
    if (!cropMode) return;
    const { card, media, ghost, slug } = cropMode;
    const project = projects.find((item) => item.slug === slug);
    if (!project) return;
    const crop = cropValue(project);
    const width = card.clientWidth;
    const height = card.clientHeight;
    if (!width || !height) return;
    const naturalWidth = media.naturalWidth || media.videoWidth || width;
    const naturalHeight = media.naturalHeight || media.videoHeight || height;
    const fit = Math.max(width / naturalWidth, height / naturalHeight);
    const fittedWidth = naturalWidth * fit;
    const fittedHeight = naturalHeight * fit;
    const objectX = (50 - crop.x / 2) / 100;
    const objectY = (50 - crop.y / 2) / 100;
    const baseLeft = (width - fittedWidth) * objectX;
    const baseTop = (height - fittedHeight) * objectY;
    const left = width / 2 + (baseLeft - width / 2) * crop.scale
      + width * crop.x * (crop.scale - 1) / 200;
    const top = height / 2 + (baseTop - height / 2) * crop.scale
      + height * crop.y * (crop.scale - 1) / 200;
    Object.assign(ghost.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${fittedWidth * crop.scale}px`,
      height: `${fittedHeight * crop.scale}px`,
    });
  };
  window.addEventListener("resize", positionCropGhost);
  const updateCompareButton = () => {
    if (!cropMode) return;
    const project = projects.find((item) => item.slug === cropMode.slug);
    control("projectsCropCompare").disabled = sameCrop(project?.visuals?.coverCrop, cropMode.compareCrop);
  };
  const stopCompare = () => {
    const media = cropMode?.compareMedia;
    if (media instanceof HTMLVideoElement) media.pause();
    media?.remove();
    if (cropMode) cropMode.compareMedia = null;
    control("projectsCropCompare").setAttribute("aria-pressed", "false");
  };
  const showCompare = () => {
    if (!cropMode || control("projectsCropCompare").disabled || cropMode.compareMedia) return;
    const source = cropMode.card.querySelector("img.project-media, video.project-media");
    if (!source) return;
    const overlay = source.cloneNode(true);
    overlay.className = "project-cover-compare-media";
    overlay.removeAttribute("style");
    overlay.setAttribute("aria-hidden", "true");
    window.AKBVFX_applyCardCoverCrop?.(overlay, cropMode.compareCrop);
    cropMode.viewport.appendChild(overlay);
    cropMode.compareMedia = overlay;
    control("projectsCropCompare").setAttribute("aria-pressed", "true");
    if (overlay instanceof HTMLVideoElement) {
      overlay.muted = true;
      const syncTime = () => {
        try { overlay.currentTime = source.currentTime; } catch (error) { /* Start at the first frame if seeking is unavailable. */ }
        overlay.play().catch(() => {});
      };
      if (overlay.readyState >= 1) syncTime();
      else overlay.addEventListener("loadedmetadata", syncTime, { once: true });
    }
  };
  const closeCrop = () => {
    if (!cropMode) return;
    stopCompare();
    const { card, slug, media, viewport, ghost, syncGhost } = cropMode;
    if (syncGhost) {
      for (const eventName of ["timeupdate", "seeked", "play", "pause"]) media.removeEventListener(eventName, syncGhost);
    }
    if (ghost instanceof HTMLVideoElement) ghost.pause();
    ghost.remove();
    viewport.replaceWith(media);
    card.classList.remove("is-cropping");
    card.querySelectorAll(".project-cover-crop-tip, .project-cover-crop-handle").forEach((element) => element.remove());
    const project = projects.find((item) => item.slug === slug);
    window.AKBVFX_applyCardCoverCrop?.(card, project?.visuals?.coverCrop || null);
    control("projectsCoverCrop").hidden = true;
    cropMode = null;
    cropDrag = null;
  };
  const applyCrop = (crop) => {
    if (!cropMode) return;
    const project = projects.find((item) => item.slug === cropMode.slug);
    if (!project) return;
    project.visuals ||= { text: {}, positions: {} };
    project.visuals.coverCrop = {
      x: clampCrop(crop.x, -100, 100),
      y: clampCrop(crop.y, -100, 100),
      scale: clampCrop(crop.scale, 1, 4),
    };
    cropMode.compareCrop = cropMode.savedCrop;
    window.AKBVFX_applyCardCoverCrop?.(cropMode.card, project.visuals.coverCrop);
    positionCropGhost();
    updateCropControls(project.visuals.coverCrop);
    updateCompareButton();
  };
  const openCrop = (card) => {
    const media = card?.querySelector("img.project-media, video.project-media");
    if (!media) return;
    closeCrop();
    selectCard(card.dataset.project);
    const project = selectedProject();
    if (!project) return;
    const savedProject = JSON.parse(committedSnapshot).projects.find((item) => item.slug === project.slug);
    const savedCrop = cropFrom(savedProject?.visuals?.coverCrop);
    const compareCrop = sameCrop(project.visuals?.coverCrop, savedCrop)
      ? cropFrom(project.visuals?.previousCoverCrop || savedCrop) : savedCrop;
    const viewport = document.createElement("span");
    viewport.className = "project-cover-crop-viewport";
    media.before(viewport);
    viewport.appendChild(media);
    const ghost = media.cloneNode(true);
    ghost.className = "project-cover-crop-ghost";
    ghost.removeAttribute("style");
    ghost.setAttribute("aria-hidden", "true");
    let syncGhost = null;
    if (ghost instanceof HTMLVideoElement) {
      ghost.muted = true;
      ghost.preload = "auto";
      syncGhost = () => {
        if (!ghost.isConnected) return;
        try {
          if (Math.abs(ghost.currentTime - media.currentTime) > 0.2) ghost.currentTime = media.currentTime;
        } catch (error) { /* The preview can start at frame zero. */ }
        if (media.paused) ghost.pause();
        else if (ghost.paused) ghost.play().catch(() => {});
      };
      if (ghost.readyState >= 1) syncGhost();
      else ghost.addEventListener("loadedmetadata", syncGhost, { once: true });
      for (const eventName of ["timeupdate", "seeked", "play", "pause"]) media.addEventListener(eventName, syncGhost);
    } else {
      ghost.loading = "eager";
    }
    card.prepend(ghost);
    if (syncGhost && ghost.readyState >= 1) syncGhost();
    cropMode = { card, slug: project.slug, media, viewport, ghost, syncGhost, savedCrop, compareCrop, compareMedia: null };
    card.classList.add("is-cropping");
    if (media instanceof HTMLVideoElement) media.addEventListener("loadedmetadata", positionCropGhost, { once: true });
    else media.addEventListener("load", positionCropGhost, { once: true });
    const tip = document.createElement("span");
    tip.className = "project-cover-crop-tip";
    tip.textContent = "Drag cover to move · corner to resize";
    const handle = document.createElement("span");
    handle.className = "project-cover-crop-handle";
    handle.setAttribute("aria-label", "Drag to resize cover");
    card.append(tip, handle);
    window.AKBVFX_applyCardCoverCrop?.(card, cropValue(project));
    positionCropGhost();
    updateCropControls(cropValue(project));
    control("projectsCoverCrop").hidden = false;
    updateCompareButton();
    setStatus("Crop the cover, then save changes when it looks right.");
  };
  const selectedProjects = () => selected?.type === "card"
    ? projects.filter((item) => selected.slugs?.has(item.slug)) : [];
  const isMultiSelection = () => selectedProjects().length > 1;
  const selectedProject = () => selected?.type === "card" ? projects.find((item) => item.slug === selected.slug) : null;
  const selectedCard = () => selected?.type === "card" ? grid.querySelector(`[data-project="${selected.slug}"]`) : null;
  let elementSelection = null;
  const selectedVisualElement = () => {
    if (!elementSelection) return null;
    if (elementSelection.scope === "heading") {
      return elementSelection.part === "heading"
        ? control("projectsHeadingTitle")
        : heading.querySelector(`[data-project-element="${elementSelection.part}"]`);
    }
    const card = grid.querySelector(`[data-project="${elementSelection.slug}"]`);
    return elementSelection.part === "card" ? card : card?.querySelector(`[data-project-element="${elementSelection.part}"]`);
  };
  const selectedElementSetting = (create = false) => {
    if (!elementSelection) return null;
    if (elementSelection.scope === "heading") {
      if (create) settings.elements ||= {};
      if (create) settings.elements[elementSelection.part] ||= { x: 0, y: 0 };
      return settings.elements?.[elementSelection.part] || null;
    }
    const project = projects.find((item) => item.slug === elementSelection.slug);
    if (!project) return null;
    if (create) project.visuals ||= { text: {}, positions: {} };
    if (create) project.visuals.cardElements ||= {};
    if (create) project.visuals.cardElements[elementSelection.part] ||= { x: 0, y: 0 };
    return project.visuals?.cardElements?.[elementSelection.part] || null;
  };
  const applySelectedElementSetting = () => {
    const element = selectedVisualElement();
    if (!element) return;
    const setting = selectedElementSetting() || {};
    const part = elementSelection.part;
    element.style.translate = setting.x || setting.y ? `${setting.x || 0}px ${setting.y || 0}px` : "";
    if (part === "badges") {
      if (setting.size == null) element.style.removeProperty("--badge-size");
      else element.style.setProperty("--badge-size", `${setting.size}px`);
    } else if (setting.size != null) element.style.fontSize = `${setting.size}px`;
    else if (elementSelection.scope === "heading") element.style.fontSize = part === "heading" && settings.size != null ? `${settings.size}px` : "";
    else if (["title", "kicker", "date", "software"].includes(part)) {
      const visuals = selectedProject()?.visuals || {};
      const legacySize = part === "title" ? visuals.cardTitleSize : part === "kicker" ? visuals.cardKickerSize : visuals.cardMetaSize;
      element.style.fontSize = legacySize == null ? "" : `${legacySize}px`;
    }
    element.style.width = setting.width == null ? "" : `${setting.width}${part === "card" ? "%" : "px"}`;
    element.style.height = setting.height == null ? "" : `${setting.height}px`;
    if (part === "card") element.style.aspectRatio = setting.height == null ? "" : "auto";
  };
  const renderElementControls = () => {
    const detailElement = selectedVisualElement();
    const visible = Boolean(detailElement && (elementSelection.scope === "heading" || !isMultiSelection() || elementSelection.part === "card"));
    control("projectsElementControls").hidden = !visible;
    document.querySelectorAll("[data-project-element-selected]").forEach((item) => item.removeAttribute("data-project-element-selected"));
    if (!visible) return;
    if (elementSelection.part !== "card") detailElement.setAttribute("data-project-element-selected", "");
    const setting = selectedElementSetting() || {};
    const part = elementSelection.part;
    const names = {
      eyebrow: "Work label group", bar: "Green bar", eyebrowText: "Work text",
      heading: "Project heading", main: "Project text", accent: "Breakdowns text",
      card: "Project card", content: "Card text group", kicker: "Category text",
      title: "Project title", date: "Date pill", software: "Software pill", badges: "Software badges",
    };
    control("projectsElementName").textContent = names[part] || "Selected element";
    const sizeVisible = !["card", "content", "bar"].includes(part);
    control("projectsElementSizeLabel").hidden = !sizeVisible;
    const size = setting.size ?? (Math.round(parseFloat(getComputedStyle(detailElement).fontSize)) || 24);
    control("projectsElementSize").value = part === "badges" ? setting.size ?? 54 : size;
    control("projectsElementSizeOutput").textContent = `${part === "badges" ? setting.size ?? 54 : size}px`;
    const card = part === "card";
    control("projectsElementWidthUnit").textContent = card ? "%" : "px";
    control("projectsElementWidth").removeAttribute("min");
    control("projectsElementWidth").removeAttribute("max");
    control("projectsElementWidth").value = setting.width ?? (card ? 100 : Math.round(detailElement.getBoundingClientRect().width));
    control("projectsElementHeight").removeAttribute("min");
    control("projectsElementHeight").removeAttribute("max");
    control("projectsElementHeight").value = setting.height ?? Math.round(detailElement.getBoundingClientRect().height);
    control("projectsElementX").value = setting.x || 0;
    control("projectsElementY").value = setting.y || 0;
  };
  const selectCard = (slug, { shift = false, toggle = false } = {}) => {
    if (cropMode && (cropMode.slug !== slug || shift || toggle)) closeCrop();
    const cards = Array.from(grid.children).filter((item) => item.classList.contains("project-card"));
    const slugs = cards.map((item) => item.dataset.project);
    if (shift) {
      const anchorIndex = slugs.indexOf(selectionAnchorSlug);
      const targetIndex = slugs.indexOf(slug);
      const range = anchorIndex < 0 || targetIndex < 0
        ? [slug] : slugs.slice(Math.min(anchorIndex, targetIndex), Math.max(anchorIndex, targetIndex) + 1);
      selected = { type: "card", slug, slugs: new Set(toggle && selected?.type === "card"
        ? [...selected.slugs, ...range] : range) };
      if (anchorIndex < 0) selectionAnchorSlug = slug;
    } else if (toggle) {
      const next = new Set(selected?.type === "card" ? selected.slugs : []);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      selected = next.size ? { type: "card", slug: next.has(slug) ? slug : [...next].at(-1), slugs: next } : null;
      selectionAnchorSlug = slug;
    } else {
      selected = { type: "card", slug, slugs: new Set([slug]) };
      selectionAnchorSlug = slug;
    }
    elementSelection = selected?.slugs?.size ? { scope: "card", slug: selected.slug, part: "card" } : null;
    control("projectsNewSection").hidden = true;
    renderSelection();
  };
  const renderSelection = () => {
    heading.removeAttribute("data-projects-selected");
    grid.querySelectorAll("[data-projects-selected]").forEach((item) => item.removeAttribute("data-projects-selected"));
    if (selected?.type === "card") {
      selected.slugs = new Set(selectedProjects().map((item) => item.slug));
      if (!selected.slugs.size) selected = null;
      else if (!selected.slugs.has(selected.slug)) selected.slug = [...selected.slugs].at(-1);
    }
    const project = selectedProject();
    const multiple = isMultiSelection();
    mediaImport?.showCurrent(project?.cover || control("projectsNewCover").value);
    control("projectsHeadingControls").hidden = selected?.type !== "heading";
    control("projectsCardControls").hidden = !project;
    for (const id of ["projectsEditTitle", "projectsEditKicker", "projectsEditDate", "projectsEditSoftware", "projectsEditCoverType", "projectsEditCover"]) {
      control(id).closest("label").hidden = multiple;
    }
    for (const id of ["projectsEditMediaLibrary", "projectsEditDetailLink", "projectsDeleteCustom"]) control(id).hidden = multiple;
    control("projectsCropOpen").hidden = multiple;
    if (selected?.type === "heading") {
      heading.setAttribute("data-projects-selected", "");
      control("projectsEditSelection").textContent = "Projects heading";
      control("projectsEditEyebrow").value = settings.eyebrow;
      control("projectsEditHeadingMain").value = settings.main;
      control("projectsEditHeadingAccent").value = settings.accentText;
      control("projectsEditHeadingColor").value = settings.color;
      window.AKBVFX_colorLibrary?.refresh();
      const size = settings.size ?? Math.round(parseFloat(getComputedStyle(control("projectsHeadingTitle")).fontSize));
      control("projectsEditHeadingSize").value = size;
      control("projectsEditHeadingSizeOutput").textContent = `${size}px`;
      renderElementControls();
      return;
    }
    if (!project) {
      control("projectsEditSelection").textContent = "Select the heading or a project card";
      renderElementControls();
      return;
    }
    const card = selectedCard();
    for (const chosen of selected.slugs) grid.querySelector(`[data-project="${chosen}"]`)?.setAttribute("data-projects-selected", "");
    control("projectsEditSelection").textContent = multiple
      ? `${selected.slugs.size} projects selected · Style changes apply to all` : project.title;
    control("projectsEditTitle").value = project.title;
    control("projectsEditKicker").value = project.kicker;
    control("projectsEditDate").value = project.date;
    control("projectsEditSoftware").value = project.software.join(", ");
    control("projectsEditCoverType").value = project.coverType;
    control("projectsEditCover").value = project.cover;
    const visuals = project.visuals || {};
    const radius = visuals.cardRadius ?? (Math.round(parseFloat(getComputedStyle(card).borderRadius)) || 28);
    const titleSize = visuals.cardTitleSize ?? Math.round(parseFloat(getComputedStyle(card.querySelector("h3")).fontSize));
    const kickerSize = visuals.cardKickerSize ?? Math.round(parseFloat(getComputedStyle(card.querySelector(".project-card-content p")).fontSize));
    const metaSize = visuals.cardMetaSize ?? Math.round(parseFloat(getComputedStyle(card.querySelector(".project-card-meta span")).fontSize));
    control("projectsEditRadius").value = radius;
    control("projectsEditRadiusOutput").textContent = `${radius}px`;
    control("projectsEditTitleSize").value = titleSize;
    control("projectsEditTitleSizeOutput").textContent = `${titleSize}px`;
    control("projectsEditKickerSize").value = kickerSize;
    control("projectsEditKickerSizeOutput").textContent = `${kickerSize}px`;
    control("projectsEditMetaSize").value = metaSize;
    control("projectsEditMetaSizeOutput").textContent = `${metaSize}px`;
    control("projectsEditTitleColor").value = toHex(visuals.cardTitleColor || getComputedStyle(card.querySelector("h3")).color);
    control("projectsEditKickerColor").value = toHex(visuals.cardKickerColor || getComputedStyle(card.querySelector("p")).color);
    window.AKBVFX_colorLibrary?.refresh();
    const link = control("projectsEditDetailLink");
    link.href = `project.html?slug=${encodeURIComponent(project.slug)}`;
    control("projectsDeleteCustom").hidden = multiple || !window.AKBVFX_CUSTOM_PROJECTS.some((item) => item.slug === project.slug);
    renderElementControls();
  };

  const snapshot = () => JSON.stringify({
    settings,
    custom: currentCustomProjects(),
    projects: projects.map((project) => {
      const base = defaults.find((item) => item.slug === project.slug);
      return base ? { slug: project.slug, ...window.AKBVFX_normalizeProjectEdit(base, project) } : clone(project);
    }),
  });
  const restoreSnapshot = (state) => {
    const saved = JSON.parse(state);
    settings = normalizeSettings(saved.settings);
    const custom = Array.isArray(saved.custom)
      ? saved.custom.map(window.AKBVFX_normalizeCustomProject).filter(Boolean)
      : [];
    window.AKBVFX_CUSTOM_PROJECTS = custom;
    defaults.splice(0, defaults.length, ...builtInDefaults.map(clone), ...custom.map(clone));
    const bySlug = new Map(defaults.map((item) => [item.slug, item]));
    const next = Array.isArray(saved.projects) ? saved.projects.flatMap((item) => {
      const base = bySlug.get(item?.slug);
      return base ? [{ ...clone(base), ...window.AKBVFX_normalizeProjectEdit(base, item) }] : [];
    }) : [];
    projects.splice(0, projects.length, ...next);
    renderHeading();
    renderGrid();
    renderSelection();
  };
  const undoStack = [];
  const redoStack = [];
  const historyButtons = {
    undo: [control("projectsEditUndo"), control("projectsUndoQuick")],
    redo: [control("projectsEditRedo"), control("projectsRedoQuick")],
  };
  const updateHistoryButtons = () => {
    for (const button of historyButtons.undo) button.disabled = !undoStack.length;
    for (const button of historyButtons.redo) button.disabled = !redoStack.length;
  };
  const persistHistory = () => {
    try {
      localStorage.setItem(historyKey, JSON.stringify({
        version: 1,
        current: snapshot(),
        undo: undoStack.slice(-25),
        redo: redoStack.slice(-25),
      }));
    } catch (error) {
      setStatus("Projects saved, but undo history could not be kept after a refresh.", true);
    }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(historyKey) || "null");
    if (saved?.version === 1 && saved.current === snapshot()) {
      const valid = (item) => {
        try {
          const value = JSON.parse(item);
          return value && typeof value === "object" && Array.isArray(value.projects);
        } catch (error) {
          return false;
        }
      };
      if (Array.isArray(saved.undo)) undoStack.push(...saved.undo.filter(valid).slice(-25));
      if (Array.isArray(saved.redo)) redoStack.push(...saved.redo.filter(valid).slice(-25));
    }
  } catch (error) {
    // Invalid history does not affect saved projects.
  }
  updateHistoryButtons();
  let openingSnapshot = null;
  let openingHistory = null;
  let committedSnapshot = snapshot();
  let lastGroup = "";
  let lastGroupTime = 0;
  const recordHistory = (group) => {
    const now = Date.now();
    if (group === lastGroup && now - lastGroupTime < 450) {
      lastGroupTime = now;
      return;
    }
    const state = snapshot();
    if (undoStack.at(-1) !== state) undoStack.push(state);
    if (undoStack.length > 80) undoStack.shift();
    redoStack.length = 0;
    lastGroup = group;
    lastGroupTime = now;
    updateHistoryButtons();
  };
  const saveState = () => {
    if (projects.some((project) => !project.title.trim() || !window.AKBVFX_isSafeMediaPath(project.cover))) {
      setStatus("Every project needs a title and a valid cover path or URL.", true);
      return false;
    }
    if (!panel.hidden) {
      const savedProjects = new Map(JSON.parse(committedSnapshot).projects.map((item) => [item.slug, item]));
      for (const project of projects) {
        const previousCrop = savedProjects.get(project.slug)?.visuals?.coverCrop;
        if (sameCrop(previousCrop, project.visuals?.coverCrop)) continue;
        project.visuals ||= { text: {}, positions: {} };
        project.visuals.previousCoverCrop = cropFrom(previousCrop);
      }
    }
    const overrides = {};
    for (const project of projects) {
      const base = defaults.find((item) => item.slug === project.slug);
      if (!base) continue;
      const edit = window.AKBVFX_normalizeProjectEdit(base, project);
      Object.assign(project, edit);
      const baseline = window.AKBVFX_normalizeProjectEdit(base, base);
      if (JSON.stringify(edit) !== JSON.stringify(baseline)) overrides[project.slug] = edit;
    }
    window.AKBVFX_CUSTOM_PROJECTS = currentCustomProjects();
    const writes = [
      [window.AKBVFX_CUSTOM_PROJECT_STORAGE_KEY, JSON.stringify(window.AKBVFX_CUSTOM_PROJECTS)],
      [window.AKBVFX_PROJECT_EDIT_STORAGE_KEY, JSON.stringify(overrides)],
      [window.AKBVFX_PROJECT_ORDER_STORAGE_KEY, JSON.stringify(projects.map((project) => project.slug))],
      [settingsKey, JSON.stringify(settings)],
    ];
    try {
      const previous = writes.map(([key]) => [key, localStorage.getItem(key)]);
      try {
        for (const [key, value] of writes) localStorage.setItem(key, value);
      } catch (error) {
        for (const [key, value] of previous) {
          if (value == null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        }
        throw error;
      }
    } catch (error) {
      setStatus("This browser could not save these projects. Check site storage or try again.", true);
      return false;
    }
    window.AKBVFX_PROJECT_OVERRIDES = overrides;
    committedSnapshot = snapshot();
    persistHistory();
    return true;
  };
  let triggerTimer = null;
  const flashTrigger = (message) => {
    window.clearTimeout(triggerTimer);
    trigger.textContent = message;
    triggerTimer = window.setTimeout(() => { trigger.textContent = "Edit projects"; }, 2200);
  };
  const undo = () => {
    if (!undoStack.length) return;
    const current = snapshot();
    const previous = undoStack.pop();
    redoStack.push(current);
    restoreSnapshot(previous);
    if (panel.hidden && !saveState()) {
      redoStack.pop();
      undoStack.push(previous);
      restoreSnapshot(current);
      return;
    }
    lastGroup = "";
    updateHistoryButtons();
    setStatus("Undid the last change.");
    if (panel.hidden) flashTrigger("Undone");
  };
  const redo = () => {
    if (!redoStack.length) return;
    const current = snapshot();
    const next = redoStack.pop();
    undoStack.push(current);
    restoreSnapshot(next);
    if (panel.hidden && !saveState()) {
      undoStack.pop();
      redoStack.push(next);
      restoreSnapshot(current);
      return;
    }
    lastGroup = "";
    updateHistoryButtons();
    setStatus("Redid the change.");
    if (panel.hidden) flashTrigger("Redone");
  };

  const openEditor = (showNew = false) => {
    if (panel.hidden) {
      openingSnapshot = snapshot();
      openingHistory = { undo: undoStack.slice(), redo: redoStack.slice() };
      panel.hidden = false;
      document.body.classList.add("project-editing");
    }
    control("projectsNewSection").hidden = !showNew;
    renderSelection();
    setStatus("");
    if (showNew) control("projectsNewTitle").focus();
  };
  const closeEditor = (discard = true) => {
    finishCardDrag();
    elementDrag = null;
    closeCrop();
    if (discard && openingSnapshot) {
      restoreSnapshot(openingSnapshot);
      undoStack.splice(0, undoStack.length, ...openingHistory.undo);
      redoStack.splice(0, redoStack.length, ...openingHistory.redo);
    }
    panel.hidden = true;
    document.body.classList.remove("project-editing");
    selected = null;
    elementSelection = null;
    selectionAnchorSlug = null;
    heading.removeAttribute("data-projects-selected");
    grid.querySelectorAll("[data-projects-selected]").forEach((item) => item.removeAttribute("data-projects-selected"));
    openingSnapshot = null;
    openingHistory = null;
    lastGroup = "";
    updateHistoryButtons();
    trigger.focus();
  };
  trigger.addEventListener("click", () => openEditor());
  addTrigger.addEventListener("click", () => openEditor(true));
  control("projectsShowNew").addEventListener("click", () => {
    control("projectsNewSection").hidden = false;
    control("projectsNewTitle").focus();
  });
  control("projectsEditClose").addEventListener("click", () => closeEditor());
  for (const button of historyButtons.undo) button.addEventListener("click", undo);
  for (const button of historyButtons.redo) button.addEventListener("click", redo);
  document.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
    if (event.shiftKey ? !redoStack.length : !undoStack.length) return;
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  });
  document.querySelector(".projects-page").addEventListener("click", (event) => {
    if (panel.hidden) return;
    const card = event.target.closest("#projectsGrid .project-card");
    const clickedHeading = event.target.closest("[data-projects-heading]");
    if (!card && !clickedHeading) return;
    event.preventDefault();
    event.stopPropagation();
    if (suppressCardClick) {
      suppressCardClick = false;
      return;
    }
    if (card) {
      const part = !event.shiftKey && !event.ctrlKey && !event.metaKey
        ? event.target.closest("[data-project-element]")?.dataset.projectElement : null;
      selectCard(card.dataset.project, { shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey });
      if (part && !cropMode) {
        elementSelection = { scope: "card", slug: card.dataset.project, part };
        renderElementControls();
      }
    }
    else {
      closeCrop();
      selected = { type: "heading" };
      elementSelection = { scope: "heading", part: event.target.closest("[data-project-element]")?.dataset.projectElement || "heading" };
      selectionAnchorSlug = null;
      control("projectsNewSection").hidden = true;
      renderSelection();
    }
  }, true);
  grid.addEventListener("dblclick", (event) => {
    if (panel.hidden) return;
    const card = event.target.closest(".project-card")
      || document.elementFromPoint(event.clientX, event.clientY)?.closest(".project-card");
    if (!card || !grid.contains(card)) return;
    event.preventDefault();
    event.stopPropagation();
    openCrop(card);
  }, true);
  control("projectsCropOpen").addEventListener("click", () => openCrop(selectedCard()));
  const compareButton = control("projectsCropCompare");
  compareButton.setAttribute("aria-pressed", "false");
  compareButton.addEventListener("pointerdown", (event) => {
    if (compareButton.disabled) return;
    event.preventDefault();
    compareButton.setPointerCapture?.(event.pointerId);
    showCompare();
  });
  compareButton.addEventListener("pointerup", stopCompare);
  compareButton.addEventListener("pointercancel", stopCompare);
  compareButton.addEventListener("lostpointercapture", stopCompare);
  compareButton.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    showCompare();
  });
  compareButton.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") stopCompare();
  });
  compareButton.addEventListener("blur", stopCompare);
  compareButton.addEventListener("click", (event) => event.preventDefault());
  window.addEventListener("blur", stopCompare);
  control("projectsCropZoom").addEventListener("input", (event) => {
    if (!cropMode) return;
    recordHistory(`crop:zoom:${cropMode.slug}`);
    applyCrop({ ...cropValue(selectedProject()), scale: Number(event.target.value) / 100 });
  });
  control("projectsCropReset").addEventListener("click", () => {
    if (!cropMode) return;
    const project = selectedProject();
    if (project?.visuals?.coverCrop) {
      recordHistory(`crop:reset:${project.slug}`);
      delete project.visuals.coverCrop;
    }
    cropMode.compareCrop = cropMode.savedCrop;
    window.AKBVFX_applyCardCoverCrop?.(cropMode.card, { x: 0, y: 0, scale: 1 });
    positionCropGhost();
    updateCropControls({ x: 0, y: 0, scale: 1 });
    updateCompareButton();
  });
  control("projectsCropDone").addEventListener("click", closeCrop);

  let cardDrag = null;
  let elementDrag = null;
  let suppressCardClick = false;
  const startElementDrag = (event, scope, part, slug = null) => {
    if (scope === "card") selectCard(slug);
    else {
      closeCrop();
      selected = { type: "heading" };
      selectionAnchorSlug = null;
      control("projectsNewSection").hidden = true;
    }
    elementSelection = { scope, part, ...(slug ? { slug } : {}) };
    renderSelection();
    elementDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      position: { x: selectedElementSetting()?.x || 0, y: selectedElementSetting()?.y || 0 },
      moved: false,
    };
    event.preventDefault();
  };
  const elementDragGeometry = () => {
    const element = selectedVisualElement();
    const parent = elementSelection.scope === "heading" ? heading : elementSelection.part === "card" ? grid : selectedCard();
    const bounds = element.getBoundingClientRect();
    const parentBounds = parent.getBoundingClientRect();
    const lines = { x: [], y: [] };
    const addLines = (rect, kind) => {
      lines.x.push({ value: rect.left, kind }, { value: rect.right, kind }, { value: (rect.left + rect.right) / 2, kind });
      lines.y.push({ value: rect.top, kind }, { value: rect.bottom, kind }, { value: (rect.top + rect.bottom) / 2, kind });
    };
    addLines(parentBounds, "margin");
    for (const other of parent.querySelectorAll("[data-project-element], .project-card")) {
      if (other === element || other.contains(element)) continue;
      addLines(other.getBoundingClientRect(), "element");
    }
    return { bounds, lines, origin: { x: parentBounds.left, y: parentBounds.top } };
  };
  heading.addEventListener("pointerdown", (event) => {
    if (panel.hidden || event.button !== 0 || event.pointerType === "touch") return;
    const part = event.target.closest("[data-project-element]")?.dataset.projectElement;
    if (!part) return;
    suppressCardClick = false;
    startElementDrag(event, "heading", part);
  }, true);
  const gridCards = () => Array.from(grid.children).filter((item) => item.classList.contains("project-card"));
  const animateReflow = (before, draggedCard) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const card of gridCards()) {
      if (card === draggedCard || !before.has(card)) continue;
      const old = before.get(card);
      const next = card.getBoundingClientRect();
      const x = old.left - next.left;
      const y = old.top - next.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      card.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }],
        { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
    }
  };
  const finishCardDrag = () => {
    if (!cardDrag) return;
    const { card, ghost, moved, reordered } = cardDrag;
    if (moved) {
      const ghostRect = ghost.getBoundingClientRect();
      const slot = card.getBoundingClientRect();
      ghost.remove();
      card.classList.remove("is-reordering");
      document.body.classList.remove("projects-reordering");
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        card.animate(
          [{ transform: `translate(${ghostRect.left - slot.left}px, ${ghostRect.top - slot.top}px)` }, { transform: "translate(0, 0)" }],
          { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" }
        );
      }
      renderSelection();
      if (reordered) setStatus("Project order updated. Save changes to keep it, or Undo to move it back.");
    }
    cardDrag = null;
  };
  grid.addEventListener("pointerdown", (event) => {
    if (panel.hidden || event.button !== 0) return;
    const card = event.target.closest(".project-card");
    if (!card || !grid.contains(card)) return;
    if (event.pointerType === "touch" && cropMode?.slug !== card.dataset.project) return;
    suppressCardClick = false;
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      selectCard(card.dataset.project, { shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey });
      suppressCardClick = true;
      event.preventDefault();
      return;
    }
    if (cropMode?.slug === card.dataset.project) {
      cropDrag = {
        card,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startCrop: cropValue(selectedProject()),
        mode: event.target.closest(".project-cover-crop-handle") ? "resize" : "pan",
        changed: false,
      };
      grid.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
    const part = event.target.closest("[data-project-element]")?.dataset.projectElement;
    if (part || event.altKey) {
      startElementDrag(event, "card", part || "card", card.dataset.project);
      return;
    }
    selectCard(card.dataset.project);
    cardDrag = { card, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false, reordered: false };
    event.preventDefault();
  }, true);
  window.addEventListener("pointermove", (event) => {
    if (elementDrag?.pointerId === event.pointerId) {
      const rawX = event.clientX - elementDrag.startX;
      const rawY = event.clientY - elementDrag.startY;
      if (!elementDrag.moved && Math.hypot(rawX, rawY) > 5) {
        elementDrag.geometry = elementDragGeometry();
        recordHistory(`element-drag:${elementSelection.scope}:${elementSelection.slug || "heading"}:${elementSelection.part}:${event.timeStamp}`);
        elementDrag.moved = true;
        selectedVisualElement()?.setPointerCapture?.(event.pointerId);
      }
      if (!elementDrag.moved) return;
      const snapped = window.AKBVFX_snapDrag?.({
        ...elementDrag.geometry, deltaX: rawX, deltaY: rawY,
        disabled: event.ctrlKey || event.metaKey,
      }) || { x: rawX, y: rawY };
      const setting = selectedElementSetting(true);
      setting.x = Math.max(-500, Math.min(500, Math.round(elementDrag.position.x + snapped.x)));
      setting.y = Math.max(-500, Math.min(500, Math.round(elementDrag.position.y + snapped.y)));
      applySelectedElementSetting();
      control("projectsElementX").value = setting.x;
      control("projectsElementY").value = setting.y;
      return;
    }
    if (cropDrag?.pointerId === event.pointerId) {
      const dx = event.clientX - cropDrag.startX;
      const dy = event.clientY - cropDrag.startY;
      if (!cropDrag.changed && Math.hypot(dx, dy) <= 6) return;
      const crop = { ...cropDrag.startCrop };
      if (cropDrag.mode === "resize") {
        crop.scale = clampCrop(crop.scale + (dx + dy)
          / Math.min(cropDrag.card.clientWidth, cropDrag.card.clientHeight) * 1.5, 1, 4);
      } else {
        const width = cropDrag.card.clientWidth;
        const height = cropDrag.card.clientHeight;
        const media = cropMode.media;
        const naturalWidth = media.naturalWidth || media.videoWidth || width;
        const naturalHeight = media.naturalHeight || media.videoHeight || height;
        const fit = Math.max(width / naturalWidth, height / naturalHeight);
        const extraWidth = naturalWidth * fit * crop.scale - width;
        const extraHeight = naturalHeight * fit * crop.scale - height;
        if (extraWidth > 0.5) crop.x = clampCrop(crop.x + dx * 200 / extraWidth, -100, 100);
        if (extraHeight > 0.5) crop.y = clampCrop(crop.y + dy * 200 / extraHeight, -100, 100);
        if (sameCrop(crop, cropDrag.startCrop) && !cropDrag.blockedHintShown) {
          setStatus("This cover has no extra image in that direction. Use Zoom or the corner handle first.");
          cropDrag.blockedHintShown = true;
        }
      }
      if (sameCrop(crop, cropDrag.startCrop) && !cropDrag.changed) return;
      if (!cropDrag.changed) {
        recordHistory(`crop:drag:${cropMode.slug}:${event.timeStamp}`);
        cropDrag.changed = true;
      }
      applyCrop(crop);
      return;
    }
    if (!cardDrag || event.pointerId !== cardDrag.pointerId) return;
    const dx = event.clientX - cardDrag.startX;
    const dy = event.clientY - cardDrag.startY;
    if (!cardDrag.moved && Math.hypot(dx, dy) > 7) {
      const rect = cardDrag.card.getBoundingClientRect();
      cardDrag.slots = gridCards().map((card) => {
        const slot = card.getBoundingClientRect();
        return { x: (slot.left + slot.right) / 2 + window.scrollX, y: (slot.top + slot.bottom) / 2 + window.scrollY };
      });
      const ghost = cardDrag.card.cloneNode(true);
      ghost.classList.add("project-card-drag-preview");
      ghost.removeAttribute("data-projects-selected");
      Object.assign(ghost.style, {
        left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
      });
      document.body.appendChild(ghost);
      const sourceVideo = cardDrag.card.querySelector("video");
      const previewVideo = ghost.querySelector("video");
      if (sourceVideo && previewVideo) {
        const syncPreview = () => {
          try { previewVideo.currentTime = sourceVideo.currentTime; } catch (error) { /* The preview can start at frame zero. */ }
          previewVideo.play().catch(() => {});
        };
        if (previewVideo.readyState >= 1) syncPreview();
        else previewVideo.addEventListener("loadedmetadata", syncPreview, { once: true });
      }
      cardDrag.ghost = ghost;
      cardDrag.card.classList.add("is-reordering");
      document.body.classList.add("projects-reordering");
      cardDrag.moved = true;
      // Capture only an actual drag; capturing a click hides its double-click target.
      grid.setPointerCapture?.(event.pointerId);
    }
    if (!cardDrag.moved) return;
    cardDrag.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    if (event.clientY < 70) window.scrollBy(0, -18);
    else if (event.clientY > window.innerHeight - 70) window.scrollBy(0, 18);
    const pointerX = event.clientX + window.scrollX;
    const pointerY = event.clientY + window.scrollY;
    let targetIndex = 0;
    let bestDistance = Infinity;
    cardDrag.slots.forEach((slot, index) => {
      const distance = (slot.x - pointerX) ** 2 + (slot.y - pointerY) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        targetIndex = index;
      }
    });
    const cards = gridCards();
    if (cards.indexOf(cardDrag.card) === targetIndex) return;
    if (!cardDrag.reordered) {
      recordHistory(`reorder:${cardDrag.card.dataset.project}:${event.timeStamp}`);
      cardDrag.reordered = true;
    }
    const before = new Map(cards.map((card) => [card, card.getBoundingClientRect()]));
    cards.forEach((card) => card.getAnimations().forEach((animation) => animation.cancel()));
    const withoutDragged = cards.filter((card) => card !== cardDrag.card);
    grid.insertBefore(cardDrag.card, withoutDragged[targetIndex] || null);
    const projectBySlug = new Map(projects.map((project) => [project.slug, project]));
    projects.splice(0, projects.length, ...gridCards().map((card) => projectBySlug.get(card.dataset.project)));
    animateReflow(before, cardDrag.card);
  }, true);
  window.addEventListener("pointerup", (event) => {
    if (elementDrag?.pointerId === event.pointerId) {
      suppressCardClick = elementDrag.moved;
      elementDrag = null;
      return;
    }
    if (cropDrag?.pointerId === event.pointerId) {
      suppressCardClick = true;
      if (cropDrag.changed) setStatus("Cover crop updated. Save changes to keep it, or Undo to revert it.");
      cropDrag = null;
      return;
    }
    if (cardDrag?.pointerId !== event.pointerId) return;
    suppressCardClick = cardDrag.moved;
    finishCardDrag();
  }, true);
  window.addEventListener("pointercancel", (event) => {
    if (elementDrag?.pointerId === event.pointerId) {
      elementDrag = null;
      return;
    }
    if (cropDrag?.pointerId === event.pointerId) {
      cropDrag = null;
      return;
    }
    if (cardDrag?.pointerId === event.pointerId) finishCardDrag();
  }, true);

  const editHeading = (id, key) => control(id).addEventListener("input", (event) => {
    if (selected?.type !== "heading") return;
    recordHistory(`heading:${key}`);
    settings[key] = event.target.value;
    renderHeading();
    if (key === "size") control("projectsEditHeadingSizeOutput").textContent = `${settings.size}px`;
  });
  editHeading("projectsEditEyebrow", "eyebrow");
  editHeading("projectsEditHeadingMain", "main");
  editHeading("projectsEditHeadingAccent", "accentText");
  editHeading("projectsEditHeadingColor", "color");
  control("projectsEditHeadingSize").addEventListener("input", (event) => {
    if (selected?.type !== "heading") return;
    recordHistory("heading:size");
    settings.size = Number(event.target.value);
    if (settings.elements?.heading) delete settings.elements.heading.size;
    renderHeading();
    control("projectsEditHeadingSizeOutput").textContent = `${settings.size}px`;
    renderElementControls();
  });

  for (const [id, key] of [["projectsElementSize", "size"], ["projectsElementWidth", "width"], ["projectsElementHeight", "height"], ["projectsElementX", "x"], ["projectsElementY", "y"]]) {
    control(id).addEventListener("input", (event) => {
      if (!elementSelection || !selectedVisualElement()) return;
      const value = Number(event.target.value);
      if (!Number.isFinite(value)) return;
      const part = elementSelection.part;
      const min = key === "size" ? 10 : key === "width" || key === "height" ? 0 : -500;
      const max = key === "size" ? 128 : key === "width" || key === "height" ? Infinity : 500;
      recordHistory(`element:${elementSelection.scope}:${elementSelection.slug || "heading"}:${part}:${key}`);
      const bounded = Math.max(min, Math.min(max, value));
      if (elementSelection.scope === "card" && part === "card" && isMultiSelection()) {
        for (const project of selectedProjects()) {
          project.visuals ||= { text: {}, positions: {} };
          project.visuals.cardElements ||= {};
          const setting = project.visuals.cardElements.card ||= { x: 0, y: 0 };
          setting[key] = bounded;
          const card = grid.querySelector(`[data-project="${project.slug}"]`);
          if (key === "x" || key === "y") card.style.translate = `${setting.x || 0}px ${setting.y || 0}px`;
          else if (key === "width") card.style.width = `${bounded}%`;
          else if (key === "height") {
            card.style.height = `${bounded}px`;
            card.style.aspectRatio = "auto";
          }
        }
      } else {
        selectedElementSetting(true)[key] = bounded;
        applySelectedElementSetting();
      }
      if (key === "size") control("projectsElementSizeOutput").textContent = `${selectedElementSetting().size}px`;
    });
  }
  control("projectsElementReset").addEventListener("click", () => {
    if (!elementSelection) return;
    recordHistory(`element-reset:${elementSelection.scope}:${elementSelection.slug || "heading"}:${elementSelection.part}`);
    if (elementSelection.scope === "heading") {
      delete settings.elements?.[elementSelection.part];
      renderHeading();
    } else {
      for (const project of elementSelection.part === "card" && isMultiSelection() ? selectedProjects() : [selectedProject()]) {
        if (project?.visuals?.cardElements) delete project.visuals.cardElements[elementSelection.part];
      }
      renderGrid();
    }
    renderSelection();
  });

  const editCardText = (id, key) => control(id).addEventListener("input", (event) => {
    const project = selectedProject();
    if (!project || isMultiSelection()) return;
    recordHistory(`card:${project.slug}:${key}`);
    project[key] = event.target.value;
    const card = selectedCard();
    const element = card?.querySelector(key === "title" ? "h3" : key === "kicker" ? ".project-card-content p" : ".project-card-meta span");
    if (element) element.textContent = event.target.value;
    if (key === "title") {
      card?.setAttribute("aria-label", `Open ${project.title}`);
      control("projectsEditSelection").textContent = project.title;
    }
  });
  editCardText("projectsEditTitle", "title");
  editCardText("projectsEditKicker", "kicker");
  editCardText("projectsEditDate", "date");
  control("projectsEditSoftware").addEventListener("input", (event) => {
    const project = selectedProject();
    if (!project || isMultiSelection()) return;
    recordHistory(`card:${project.slug}:software`);
    project.software = event.target.value.split(",").map((item) => item.trim()).filter(Boolean);
    const meta = selectedCard()?.querySelector(".project-card-meta span:nth-child(2)");
    if (meta) meta.textContent = project.software.join(" / ");
  });
  control("projectsEditSoftware").addEventListener("change", () => {
    renderGrid();
    renderSelection();
  });
  const updateCover = (event) => {
    const project = selectedProject();
    if (!project || isMultiSelection()) return;
    const source = control("projectsEditCover").value.trim();
    if (mediaImport?.isAbsoluteSourcePath(source)) {
      mediaImport.importSourcePath(source, (relativePath, type) => {
        control("projectsEditCover").value = relativePath;
        if (type === "video" || type === "image") control("projectsEditCoverType").value = type;
        updateCover();
        return true;
      });
      return;
    }
    if (!window.AKBVFX_isSafeMediaPath(source)) {
      setStatus("Enter an assets/media path, an assets/images path, or an http/https URL.", true);
      return;
    }
    if (event?.target === control("projectsEditCover")) {
      const inferred = window.AKBVFX_mediaTypeForPath(source);
      if (inferred === "video" || inferred === "image") control("projectsEditCoverType").value = inferred;
    }
    recordHistory(`card:${project.slug}:cover`);
    project.cover = source;
    project.coverType = control("projectsEditCoverType").value;
    renderGrid();
    renderSelection();
    setStatus("");
  };
  control("projectsEditCover").addEventListener("change", updateCover);
  control("projectsEditCover").addEventListener("input", (event) => mediaImport?.showCurrent(event.target.value));
  control("projectsEditCoverType").addEventListener("change", updateCover);
  for (const [id, key, output, selector, property] of [
    ["projectsEditRadius", "cardRadius", "projectsEditRadiusOutput", null, "borderRadius"],
    ["projectsEditTitleSize", "cardTitleSize", "projectsEditTitleSizeOutput", "h3", "fontSize"],
    ["projectsEditKickerSize", "cardKickerSize", "projectsEditKickerSizeOutput", ".project-card-content p", "fontSize"],
    ["projectsEditMetaSize", "cardMetaSize", "projectsEditMetaSizeOutput", ".project-card-meta span", "fontSize"],
    ["projectsEditTitleColor", "cardTitleColor", null, "h3", "color"],
    ["projectsEditKickerColor", "cardKickerColor", null, ".project-card-content p", "color"],
  ]) {
    control(id).addEventListener("input", (event) => {
      const chosen = selectedProjects();
      if (!chosen.length) return;
      recordHistory(`cards:${chosen.map((project) => project.slug).join(",")}:${key}`);
      const value = id.endsWith("Color") ? event.target.value : Number(event.target.value);
      for (const project of chosen) {
        project.visuals ||= { text: {}, positions: {} };
        project.visuals[key] = value;
        const linkedParts = key === "cardTitleSize" ? ["title"] : key === "cardKickerSize" ? ["kicker"] : key === "cardMetaSize" ? ["date", "software"] : [];
        for (const part of linkedParts) if (project.visuals.cardElements?.[part]) delete project.visuals.cardElements[part].size;
        const card = grid.querySelector(`[data-project="${project.slug}"]`);
        const elements = selector ? card?.querySelectorAll(selector) : [card].filter(Boolean);
        elements?.forEach((element) => {
          element.style[property] = typeof value === "number" ? `${value}px` : value;
        });
      }
      if (output) control(output).textContent = `${value}px`;
      renderElementControls();
    });
  }

  const mediaLibrary = control("projectsEditMediaLibrary");
  const mediaOptions = new Map();
  for (const project of defaults) {
    mediaOptions.set(project.cover, project.coverType);
    for (const media of project.gallery) mediaOptions.set(media.src, media.type);
  }
  mediaOptions.set("assets/media/projects/AIRPODS_FULL_BREAKDOWN_5MB.mp4", "video");
  const addMediaOption = (src, type) => {
    if (type === "pdf" || !window.AKBVFX_isSafeMediaPath(src)) return;
    if ([...mediaLibrary.querySelectorAll("button[data-src]")].some((item) => item.dataset.src === src)) return;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.src = src;
    button.dataset.type = type;
    button.title = mediaImport?.fullPath(src) || src;
    if (type === "image") {
      const image = document.createElement("img");
      image.src = src;
      image.alt = "";
      image.loading = "lazy";
      button.appendChild(image);
    } else {
      const label = document.createElement("span");
      label.textContent = `▶ ${window.AKBVFX_mediaFileName(src)}`;
      button.appendChild(label);
    }
    mediaLibrary.appendChild(button);
  };
  for (const [src, type] of mediaOptions) addMediaOption(src, type);
  control("projectsMediaImport").addEventListener("akbvfx:media-imported", (event) => addMediaOption(event.detail.path, event.detail.type));
  mediaLibrary.addEventListener("click", (event) => {
    if (isMultiSelection()) return;
    const button = event.target.closest("button[data-src]");
    if (!button) return;
    control("projectsEditCover").value = button.dataset.src;
    control("projectsEditCoverType").value = button.dataset.type;
    updateCover();
  });
  control("projectsEditDetailLink").addEventListener("click", (event) => {
    if (isMultiSelection()) {
      event.preventDefault();
      return;
    }
    if (snapshot() === committedSnapshot) return;
    event.preventDefault();
    setStatus("Save these changes before opening the full project page.", true);
  });
  control("projectsDeleteCustom").addEventListener("click", () => {
    const project = selectedProject();
    if (!project || isMultiSelection() || !window.AKBVFX_CUSTOM_PROJECTS.some((item) => item.slug === project.slug)) return;
    recordHistory(`remove-project:${project.slug}`);
    const slug = project.slug;
    window.AKBVFX_CUSTOM_PROJECTS = window.AKBVFX_CUSTOM_PROJECTS.filter((item) => item.slug !== slug);
    const currentIndex = projects.findIndex((item) => item.slug === slug);
    if (currentIndex >= 0) projects.splice(currentIndex, 1);
    const defaultIndex = defaults.findIndex((item) => item.slug === slug);
    if (defaultIndex >= 0) defaults.splice(defaultIndex, 1);
    selected = null;
    selectionAnchorSlug = null;
    renderGrid();
    renderSelection();
    setStatus("Project removed from the preview. Save changes to keep the removal, or Undo to restore it.");
  });

  const createProject = () => {
    const title = control("projectsNewTitle").value.trim();
    if (!title) {
      setStatus("Enter a project title first.", true);
      control("projectsNewTitle").focus();
      return false;
    }
    const cover = control("projectsNewCover").value.trim();
    if (mediaImport?.isAbsoluteSourcePath(cover)) {
      mediaImport.importSourcePath(cover, (relativePath, type) => {
        control("projectsNewCover").value = relativePath;
        if (type === "video" || type === "image") control("projectsNewCoverType").value = type;
        createProject();
        return true;
      });
      return false;
    }
    const inferredCoverType = window.AKBVFX_mediaTypeForPath(cover);
    if (inferredCoverType === "video" || inferredCoverType === "image") control("projectsNewCoverType").value = inferredCoverType;
    if (cover && !window.AKBVFX_isSafeMediaPath(cover)) {
      setStatus("Use an assets/media path, an assets/images path, or an http/https URL for the cover.", true);
      return false;
    }
    const rootSlug = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "new-project";
    let slug = rootSlug;
    let suffix = 2;
    while (defaults.some((item) => item.slug === slug)) slug = `${rootSlug}-${suffix++}`;
    // Reuse the selected card's current design (or the first card's design)
    // without carrying over its media crop or project-specific text boxes.
    const designSource = selectedProject() || projects[0] || defaults[0];
    const inheritedVisuals = clone(designSource?.visuals || {});
    delete inheritedVisuals.coverCrop;
    delete inheritedVisuals.previousCoverCrop;
    delete inheritedVisuals.extraText;
    const custom = window.AKBVFX_normalizeCustomProject({
      slug,
      title,
      kicker: control("projectsNewKicker").value.trim() || "New Project",
      date: control("projectsNewDate").value.trim() || "2026",
      software: control("projectsNewSoftware").value.split(",").map((item) => item.trim()).filter(Boolean),
      coverType: control("projectsNewCoverType").value,
      cover,
      description: control("projectsNewDescription").value.trim(),
      visuals: inheritedVisuals,
    });
    if (!custom) {
      setStatus("Could not create this project. Try a different title.", true);
      return false;
    }
    recordHistory("create-project");
    window.AKBVFX_CUSTOM_PROJECTS.unshift(clone(custom));
    defaults.push(clone(custom));
    projects.unshift(clone(custom));
    renderGrid();
    selected = { type: "card", slug, slugs: new Set([slug]) };
    selectionAnchorSlug = slug;
    control("projectsNewSection").hidden = true;
    renderSelection();
    selectedCard()?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    for (const id of ["projectsNewTitle", "projectsNewKicker", "projectsNewSoftware", "projectsNewCover", "projectsNewDescription"]) control(id).value = "";
    setStatus("Project added to the preview. Save changes to keep it and open its full page.");
    return true;
  };
  control("projectsCreateProject").addEventListener("click", createProject);
  control("projectsExportData").addEventListener("click", () => {
    let colorLibrary = null;
    try { colorLibrary = JSON.parse(localStorage.getItem("akbvfx-color-library-v1") || "null"); }
    catch (error) { /* Saved colors are optional in a site backup. */ }
    const data = {
      format: "akbvfx-redesign-state-v1",
      exportedAt: new Date().toISOString(),
      ...JSON.parse(snapshot()),
      colorLibrary,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "akbvfx-redesign-site-data.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Site data exported. Keep this file with your portfolio backup.");
  });
  control("projectsNewCover").addEventListener("input", (event) => mediaImport?.showCurrent(event.target.value));
  control("projectsNewSection").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.target.tagName === "TEXTAREA") return;
    event.preventDefault();
    createProject();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!control("projectsNewSection").hidden && control("projectsNewTitle").value.trim() && !createProject()) return;
    if (!isMultiSelection() && selectedProject() && control("projectsEditCover").value.trim() !== selectedProject().cover) {
      setStatus("Finish the cover path or choose existing media before saving.", true);
      return;
    }
    if (!saveState()) return;
    lastGroup = "";
    closeEditor(false);
    flashTrigger("Saved");
  });
  mediaImport = window.AKBVFX_initMediaImport?.({
    root: control("projectsMediaImport"),
    dropTarget: panel,
    onImported: (path, type) => {
      if (!control("projectsNewSection").hidden) {
        control("projectsNewCover").value = path;
        if (type === "video" || type === "image") control("projectsNewCoverType").value = type;
        return true;
      }
      if (!selectedProject() || isMultiSelection() || type === "pdf") return false;
      control("projectsEditCover").value = path;
      if (type === "video" || type === "image") control("projectsEditCoverType").value = type;
      updateCover();
      return true;
    },
  });
  mediaImport?.showCurrent(selectedProject()?.cover || "");
  if (mediaImport) for (const button of mediaLibrary.querySelectorAll("button[data-src]")) button.title = mediaImport.fullPath(button.dataset.src);
})();
