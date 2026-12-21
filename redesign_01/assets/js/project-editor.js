(() => {
  if (!window.AKBVFX_EDITOR_LOCAL) return;
  const dialog = document.querySelector("#projectEditor");
  const trigger = document.querySelector("#projectEditOpen");
  const form = document.querySelector("#projectEditForm");
  const mediaList = document.querySelector("#projectEditMediaList");
  const status = document.querySelector("#projectEditStatus");
  if (!dialog || !trigger || !form || !mediaList || !status) return;

  const slug = new URLSearchParams(location.search).get("slug") || window.AKBVFX_PROJECTS?.[0]?.slug;
  const project = window.AKBVFX_PROJECTS?.find((item) => item.slug === slug);
  const original = window.AKBVFX_PROJECT_DEFAULTS?.find((item) => item.slug === slug);
  if (!project || !original) {
    trigger.hidden = true;
    return;
  }

  const field = (name) => form.querySelector(`[name="${name}"]`);
  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  };
  const detail = document.querySelector("#projectDetail");
  const control = (id) => document.querySelector(`#${id}`);
  let mediaImport = null;
  const defaultVisuals = () => ({ text: {}, positions: {} });
  let draftVisuals = JSON.parse(JSON.stringify(project.visuals || defaultVisuals()));
  const extraTextBox = (key) => draftVisuals.extraText?.find((item) => `extra:${item.id}` === key);
  let openingSnapshot = null;
  let selection = null;
  let selections = [];
  const toHex = (color) => {
    if (/^#[0-9a-f]{6}$/i.test(color || "")) return color;
    const rgb = String(color || "").match(/\d+/g)?.slice(0, 3);
    return rgb?.length === 3 ? `#${rgb.map((part) => Number(part).toString(16).padStart(2, "0")).join("")}` : "#f4f7f3";
  };
  const applyVisuals = (root, target) => {
    const article = root.querySelector(".detail-page");
    if (!article) return;
    const visuals = target.visuals || defaultVisuals();
    if (visuals.accent) {
      article.style.setProperty("--content-accent", visuals.accent);
      article.style.setProperty("--content-mark", visuals.accent);
      article.querySelectorAll(".eyebrow, .detail-meta-grid span").forEach((element) => {
        element.style.color = visuals.accent;
      });
    }
    const metadata = article.querySelector(".detail-meta-grid");
    if (metadata && visuals.gradientStart && visuals.gradientEnd) {
      metadata.style.background = `linear-gradient(${visuals.gradientAngle ?? 130}deg, ${visuals.gradientStart}, ${visuals.gradientEnd})`;
    }
    const cover = article.querySelector('[data-edit-media="cover"]');
    if (cover && visuals.coverRadius != null) cover.style.borderRadius = `${visuals.coverRadius}px`;
    article.querySelectorAll("[data-edit-field]").forEach((element) => {
      const style = visuals.text?.[element.dataset.editField];
      if (style?.size) element.style.fontSize = `${style.size}px`;
      if (style?.color) element.style.color = style.color;
      const position = visuals.positions?.[`text:${element.dataset.editField}`];
      if (position) element.style.translate = `${position.x}px ${position.y}px`;
    });
    const coverPosition = visuals.positions?.cover;
    if (cover && coverPosition) cover.style.translate = `${coverPosition.x}px ${coverPosition.y}px`;
    article.querySelectorAll('[data-edit-media="gallery"]').forEach((element) => {
      const item = target.gallery[Number(element.dataset.mediaIndex)];
      if (item?.radius != null) element.style.borderRadius = `${item.radius}px`;
      // Gallery media always occupies a grid slot; legacy free offsets caused overlaps.
      element.style.translate = "";
    });
  };
  window.AKBVFX_applyProjectVisuals = applyVisuals;
  applyVisuals(detail, project);

  const addMediaRow = (item = {}) => {
    const row = document.createElement("div");
    row.className = "project-editor-media-row";
    row.innerHTML = `
      <div class="project-editor-media-fields">
        <label>Media type
          <select data-media-field="type">
            <option value="video">Video</option>
            <option value="image">Image</option>
            <option value="pdf">PDF</option>
          </select>
        </label>
        <label>Layout
          <select data-media-field="layout">
            <option value="">Standard grid</option>
            <option value="half">Half width</option>
            <option value="wide">Full width</option>
          </select>
        </label>
        <label class="project-editor-full">Media path or URL
          <input data-media-field="src" type="text" maxlength="1000" required />
        </label>
        <label>Caption (shown on Venom Tendrils)
          <input data-media-field="caption" type="text" maxlength="500" />
        </label>
        <label>Accessible description
          <input data-media-field="alt" type="text" maxlength="500" />
        </label>
        <label>Corner radius (px)
          <input data-media-field="radius" type="number" min="0" max="64" step="1" />
        </label>
      </div>
      <div class="project-editor-media-actions">
        <button type="button" data-media-action="up" aria-label="Move media up">Up</button>
        <button type="button" data-media-action="down" aria-label="Move media down">Down</button>
        <button type="button" data-media-action="remove" aria-label="Remove media">Remove</button>
      </div>
    `;
    for (const name of ["type", "layout", "src", "caption", "alt", "radius"]) {
      row.querySelector(`[data-media-field="${name}"]`).value = name === "src"
        ? (mediaImport?.fullPath(item.src) || item.src || "")
        : item[name] ?? (name === "radius" ? 18 : "");
    }
    mediaList.appendChild(row);
  };

  const fillForm = () => {
    draftVisuals = JSON.parse(JSON.stringify(project.visuals || defaultVisuals()));
    document.querySelector("#projectEditorTitle").textContent = `Edit ${project.title}`;
    for (const name of ["title", "kicker", "date", "role", "renderer", "description", "coverType", "cover"]) {
      field(name).value = project[name] || "";
    }
    field("software").value = (project.software || []).join(", ");
    field("breakdownHeading").value = project.breakdownHeading || "Technical Process & BTS";
    document.querySelector("#projectRendererField").hidden = slug === "unreal-one-last-time-cybercity";
    mediaList.replaceChildren();
    (project.gallery || []).forEach(addMediaRow);
    control("projectVisualAccent").value = draftVisuals.accent || "#b7ddb9";
    control("projectVisualGradientStart").value = draftVisuals.gradientStart || "#244a30";
    control("projectVisualGradientEnd").value = draftVisuals.gradientEnd || "#08110b";
    window.AKBVFX_colorLibrary?.refresh();
    control("projectVisualAngle").value = draftVisuals.gradientAngle ?? 130;
    control("projectVisualAngleOutput").textContent = `${draftVisuals.gradientAngle ?? 130}°`;
    setStatus("");
  };

  const collectMedia = () => Array.from(mediaList.children, (row) => {
    const get = (name) => row.querySelector(`[data-media-field="${name}"]`).value.trim();
    return {
      type: get("type"),
      layout: get("layout"),
      src: mediaImport?.toSiteRelative(get("src")) || get("src"),
      caption: get("caption"),
      alt: get("alt"),
      radius: Number(get("radius")),
    };
  });

  const persist = (edits) => {
    try {
      localStorage.setItem(window.AKBVFX_PROJECT_EDIT_STORAGE_KEY, JSON.stringify(edits));
      return true;
    } catch (error) {
      setStatus("This browser could not save the edits. Export a backup, or allow site storage and try again.", true);
      return false;
    }
  };

  const applyEdits = (edits) => {
    const editableKeys = [
      "title", "kicker", "date", "role", "renderer", "description", "breakdownHeading",
      "software", "coverType", "cover", "gallery", "visuals", "copy",
    ];
    for (const target of window.AKBVFX_PROJECTS) {
      const base = window.AKBVFX_PROJECT_DEFAULTS.find((item) => item.slug === target.slug);
      for (const key of editableKeys) {
        if (Object.hasOwn(base, key)) target[key] = JSON.parse(JSON.stringify(base[key]));
        else delete target[key];
      }
      if (Object.hasOwn(edits, target.slug)) {
        Object.assign(target, window.AKBVFX_normalizeProjectEdit(base, edits[target.slug]));
      }
    }
    window.AKBVFX_PROJECT_OVERRIDES = edits;
    window.AKBVFX_renderProjectDetail?.();
  };

  const editableKeys = ["title", "kicker", "date", "role", "renderer", "description", "breakdownHeading", "software", "coverType", "cover", "gallery", "visuals", "copy"];
  const snapshot = () => JSON.stringify(Object.fromEntries(editableKeys
    .filter((key) => Object.hasOwn(project, key))
    .map((key) => [key, project[key]])));
  const undoStack = [];
  const redoStack = [];
  let triggerMessageTimer = null;
  const flashTrigger = (message) => {
    window.clearTimeout(triggerMessageTimer);
    trigger.textContent = message;
    triggerMessageTimer = window.setTimeout(() => { trigger.textContent = "Edit project"; }, 2200);
  };
  const historyStorageKey = `${window.AKBVFX_PROJECT_EDIT_STORAGE_KEY}:history:${slug}`;
  const historyButtons = {
    undo: [control("projectEditUndo"), control("projectEditUndoTop"), control("projectUndoQuick")],
    redo: [control("projectEditRedo"), control("projectEditRedoTop"), control("projectRedoQuick")],
  };
  const updateHistoryControls = () => {
    for (const button of historyButtons.undo) button.disabled = !undoStack.length;
    for (const button of historyButtons.redo) button.disabled = !redoStack.length;
  };
  const persistHistory = () => {
    try {
      localStorage.setItem(historyStorageKey, JSON.stringify({
        version: 1,
        current: snapshot(),
        undo: undoStack.slice(-50),
        redo: redoStack.slice(-50),
      }));
    } catch (error) {
      setStatus("The project was saved, but this browser could not keep its undo history after a reload.", true);
    }
  };
  const loadHistory = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(historyStorageKey) || "null");
      if (saved?.version !== 1 || saved.current !== snapshot()) return;
      const validSnapshot = (item) => {
        if (typeof item !== "string") return false;
        try {
          const value = JSON.parse(item);
          return value !== null && typeof value === "object" && !Array.isArray(value);
        } catch (error) {
          return false;
        }
      };
      if (Array.isArray(saved.undo)) undoStack.push(...saved.undo.filter(validSnapshot).slice(-50));
      if (Array.isArray(saved.redo)) redoStack.push(...saved.redo.filter(validSnapshot).slice(-50));
    } catch (error) {
      // An invalid or unavailable history does not affect saved project content.
    }
    updateHistoryControls();
  };
  loadHistory();
  let openingHistory = null;
  let lastHistoryGroup = "";
  let lastHistoryTime = 0;
  const recordHistory = (group = "") => {
    const now = Date.now();
    if (group && group === lastHistoryGroup && now - lastHistoryTime < 450) {
      lastHistoryTime = now;
      return;
    }
    const state = snapshot();
    if (undoStack.at(-1) !== state) undoStack.push(state);
    if (undoStack.length > 100) undoStack.shift();
    redoStack.length = 0;
    lastHistoryGroup = group;
    lastHistoryTime = now;
    updateHistoryControls();
  };
  const persistCurrentSnapshot = () => {
    const edit = window.AKBVFX_normalizeProjectEdit(original, JSON.parse(snapshot()));
    const edits = { ...window.AKBVFX_PROJECT_OVERRIDES, [slug]: edit };
    if (!persist(edits)) return false;
    applyEdits(edits);
    persistHistory();
    return true;
  };
  const restoreSnapshot = (state) => {
    inlineEdit = null;
    const values = JSON.parse(state);
    for (const key of editableKeys) {
      if (Object.hasOwn(values, key)) project[key] = values[key];
      else delete project[key];
    }
    draftVisuals = JSON.parse(JSON.stringify(project.visuals || defaultVisuals()));
    window.AKBVFX_renderProjectDetail?.();
    fillForm();
    renderSelection();
  };
  const undo = () => {
    if (!undoStack.length) return;
    const wasClosed = dialog.hidden;
    const current = snapshot();
    const previous = undoStack.pop();
    redoStack.push(current);
    restoreSnapshot(previous);
    if (dialog.hidden && !persistCurrentSnapshot()) {
      redoStack.pop();
      undoStack.push(previous);
      restoreSnapshot(current);
      updateHistoryControls();
      return;
    }
    lastHistoryGroup = "";
    updateHistoryControls();
    setStatus("Undid the last edit.");
    if (wasClosed) flashTrigger("Undone");
  };
  const redo = () => {
    if (!redoStack.length) return;
    const wasClosed = dialog.hidden;
    const current = snapshot();
    const next = redoStack.pop();
    undoStack.push(current);
    restoreSnapshot(next);
    if (dialog.hidden && !persistCurrentSnapshot()) {
      undoStack.pop();
      redoStack.push(next);
      restoreSnapshot(current);
      updateHistoryControls();
      return;
    }
    lastHistoryGroup = "";
    updateHistoryControls();
    setStatus("Redid the edit.");
    if (wasClosed) flashTrigger("Redone");
  };
  const positionKey = ({ type, key, index }) => type === "text" ? `text:${key}` : index < 0 ? "cover" : `gallery:${index}`;
  const selectedElement = (selected = selection) => selected?.type === "text"
    ? detail.querySelector(`[data-edit-field="${selected.key}"]`)
    : detail.querySelector(selected?.index < 0 ? '[data-edit-media="cover"]' : `[data-edit-media="gallery"][data-media-index="${selected.index}"]`);
  const activeSelection = (type) => [...selections].reverse().find((item) => item.type === type);
  const setPosition = (selected, x, y) => {
    if (selected.type === "media" && selected.index >= 0) return;
    draftVisuals.positions ||= {};
    draftVisuals.positions[positionKey(selected)] = { x, y };
    project.visuals = draftVisuals;
    const element = selectedElement(selected);
    if (element) element.style.translate = `${x}px ${y}px`;
    if (selected === selection || positionKey(selected) === positionKey(selection)) {
      control("projectVisualX").value = x;
      control("projectVisualY").value = y;
    }
  };

  const refreshPreview = () => {
    inlineEdit = null;
    project.visuals = draftVisuals;
    window.AKBVFX_renderProjectDetail?.();
    renderSelection();
  };
  const closeEditor = (discard = true) => {
    inlineEdit?.element.blur();
    drag = null;
    if (galleryDrag) {
      galleryDrag.ghost?.remove();
      galleryDrag.item.classList.remove("is-reordering");
      galleryDrag = null;
    }
    clearSnapGuides();
    if (discard && openingSnapshot) {
      const keys = ["title", "kicker", "date", "role", "renderer", "description", "breakdownHeading", "software", "coverType", "cover", "gallery", "visuals", "copy"];
      for (const key of keys) {
        if (Object.hasOwn(openingSnapshot, key)) project[key] = JSON.parse(JSON.stringify(openingSnapshot[key]));
        else delete project[key];
      }
      window.AKBVFX_renderProjectDetail?.();
      if (openingHistory) {
        undoStack.splice(0, undoStack.length, ...openingHistory.undo);
        redoStack.splice(0, redoStack.length, ...openingHistory.redo);
      }
    }
    dialog.hidden = true;
    document.body.classList.remove("project-editing");
    detail.querySelectorAll(".gallery-remove-button").forEach((button) => button.remove());
    detail.querySelector(".project-add-description")?.remove();
    detail.querySelectorAll("[data-editor-selected]").forEach((element) => element.removeAttribute("data-editor-selected"));
    selection = null;
    selections = [];
    openingHistory = null;
    lastHistoryGroup = "";
    updateHistoryControls();
    trigger.focus();
  };
  const syncDescriptionButton = () => {
    detail.querySelector(".project-add-description")?.remove();
    if (dialog.hidden || project.description?.trim()) return;
    const heading = detail.querySelector(".detail-copy h1");
    if (!heading) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "project-add-description";
    button.textContent = "+ Add description";
    heading.after(button);
  };
  const renderSelection = () => {
    syncDescriptionButton();
    if (!dialog.hidden) detail.querySelectorAll('[data-edit-media="gallery"]').forEach((element) => {
      if (element.querySelector(".gallery-remove-button")) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gallery-remove-button";
      button.textContent = "×";
      button.title = "Remove this gallery media";
      button.setAttribute("aria-label", `Remove gallery media ${Number(element.dataset.mediaIndex) + 1}`);
      element.appendChild(button);
    });
    detail.querySelectorAll("[data-editor-selected]").forEach((element) => element.removeAttribute("data-editor-selected"));
    selections = selections.filter((item) => Boolean(selectedElement(item)));
    selection = selections.at(-1) || null;
    for (const item of selections) selectedElement(item).setAttribute("data-editor-selected", "");
    const text = activeSelection("text");
    const media = activeSelection("media");
    const singleText = selections.length === 1 ? text : null;
    control("projectDuplicateTextBox").disabled = !singleText;
    control("projectRemoveTextBox").hidden = !singleText?.key.startsWith("extra:");
    mediaImport?.showCurrent(media ? (media.index < 0 ? project.cover : project.gallery[media.index]?.src) : project.cover);
    control("projectVisualText").hidden = !text;
    control("projectVisualMedia").hidden = !media;
    control("projectVisualPosition").hidden = !selection;
    if (selection?.type === "media" && selection.index >= 0) control("projectVisualPosition").hidden = true;
    if (!selection) {
      control("projectVisualSelection").textContent = "Select an element on the page";
      return;
    }
    control("projectVisualSelection").textContent = selections.length > 1
      ? `${selections.length} elements selected`
      : selection.type === "text"
        ? selection.key.startsWith("extra:") ? "Text box" : selection.key.replace(/^copy\./, "").replace(/^galleryCaption:(\d+)$/, (_, index) => `Gallery caption ${Number(index) + 1}`).replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())
        : selection.index < 0 ? "Cover media" : `Gallery media ${selection.index + 1}`;
    control("projectVisualTextValue").closest("label").hidden = selections.length > 1;
    control("projectVisualMediaType").closest("label").hidden = selections.length > 1;
    control("projectVisualMediaSrc").closest("label").hidden = selections.length > 1;
    control("projectVisualMediaLibrary").hidden = selections.length > 1;
    const position = draftVisuals.positions?.[positionKey(selection)] || { x: 0, y: 0 };
    control("projectVisualX").value = position.x;
    control("projectVisualY").value = position.y;
    if (text) {
      const element = selectedElement(text);
      control("projectVisualTextValue").value = text.key.startsWith("extra:") ? extraTextBox(text.key)?.text || ""
        : text.key.startsWith("copy.") || text.key.startsWith("galleryCaption:")
          ? element.textContent : text.key === "software" ? (project.software || []).join(", ") : project[text.key] || "";
      const setting = draftVisuals.text?.[text.key] || {};
      const size = setting.size || Math.round(parseFloat(getComputedStyle(element).fontSize));
      control("projectVisualSize").value = size;
      control("projectVisualSizeOutput").textContent = `${size}px`;
      control("projectVisualColor").value = toHex(setting.color || getComputedStyle(element).color);
      window.AKBVFX_colorLibrary?.refresh();
      if (!element.textContent.trim() && selections.length === 1) control("projectVisualTextValue").focus();
    }
    if (media) {
      const element = selectedElement(media);
      const item = media.index < 0 ? project : project.gallery[media.index];
      control("projectVisualMediaType").querySelector('[value="pdf"]').disabled = media.index < 0;
      control("projectVisualMediaType").value = media.index < 0 ? project.coverType : item.type;
      control("projectVisualMediaSrc").value = mediaImport?.fullPath(media.index < 0 ? project.cover : item.src)
        || (media.index < 0 ? project.cover : item.src);
      const radius = media.index < 0 ? (draftVisuals.coverRadius ?? (Math.round(parseFloat(getComputedStyle(element).borderRadius)) || 18)) : (item.radius ?? 18);
      control("projectVisualRadius").value = radius;
      control("projectVisualRadiusOutput").textContent = `${radius}px`;
    }
  };
  const selectElement = (type, key, index = -1, additive = false) => {
    const item = { type, key, index };
    if (!selectedElement(item)) return;
    const match = selections.findIndex((selected) => positionKey(selected) === positionKey(item));
    if (additive) {
      if (match < 0) selections.push(item);
      else selections.splice(match, 1);
    } else if (match < 0 || selections.length === 1) {
      selections = [item];
    }
    renderSelection();
  };
  const selectedTextPayload = () => {
    const text = selections.length === 1 ? activeSelection("text") : null;
    const element = text && selectedElement(text);
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      text: text.key.startsWith("extra:") ? extraTextBox(text.key)?.text || "" : element.textContent,
      size: Math.round(parseFloat(style.fontSize)) || 24,
      color: toHex(style.color),
      width: Math.max(40, Math.min(1200, Math.round(element.getBoundingClientRect().width) || 240)),
      weight: Number.parseInt(style.fontWeight, 10) || 600,
      style: style.fontStyle === "italic" ? "italic" : "normal",
      align: ["left", "center", "right"].includes(style.textAlign) ? style.textAlign : "left",
      transform: style.textTransform === "uppercase" ? "uppercase" : "none",
    };
  };
  const addTextBox = (copy = null) => {
    draftVisuals.extraText ||= [];
    if (draftVisuals.extraText.length >= 50) {
      setStatus("This project has reached the 50 text box limit.", true);
      return;
    }
    const article = detail.querySelector(".detail-page");
    if (!article) return;
    const articleRect = article.getBoundingClientRect();
    const sourceRect = selectedElement()?.getBoundingClientRect();
    const x = Math.max(0, Math.min(3000, Math.round(sourceRect ? sourceRect.left - articleRect.left + 24 : 32)));
    const y = Math.max(0, Math.min(10000, Math.round(sourceRect ? sourceRect.top - articleRect.top + 24 : window.innerHeight * 0.3 - articleRect.top)));
    let id;
    do { id = `tb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }
    while (draftVisuals.extraText.some((item) => item.id === id));
    recordHistory(`add-text:${id}`);
    draftVisuals.extraText.push({
      id, text: copy ? String(copy.text || "").slice(0, 5000) : "New text",
      x, y, width: copy?.width || 240, weight: copy?.weight || 600,
      style: copy?.style || "normal", align: copy?.align || "left", transform: copy?.transform || "none",
    });
    draftVisuals.text ||= {};
    draftVisuals.text[`extra:${id}`] = { size: copy?.size || 24, color: copy?.color || "#f4f7f3" };
    project.visuals = draftVisuals;
    selections = [{ type: "text", key: `extra:${id}`, index: -1 }];
    refreshPreview();
    control("projectVisualTextValue").focus();
    control("projectVisualTextValue").select();
    setStatus("Text box added. Type its text, drag it into place, then save changes.");
  };
  const removeSelectedTextBox = () => {
    const text = selections.length === 1 ? activeSelection("text") : null;
    if (!text?.key.startsWith("extra:")) return;
    recordHistory(`remove-text:${text.key}`);
    draftVisuals.extraText = (draftVisuals.extraText || []).filter((item) => `extra:${item.id}` !== text.key);
    delete draftVisuals.text?.[text.key];
    delete draftVisuals.positions?.[`text:${text.key}`];
    project.visuals = draftVisuals;
    selections = [];
    refreshPreview();
    setStatus("Text box removed. Save changes to keep the removal, or Undo to restore it.");
  };
  control("projectAddTextBox").addEventListener("click", () => addTextBox());
  control("projectDuplicateTextBox").addEventListener("click", () => {
    const copy = selectedTextPayload();
    if (copy) addTextBox(copy);
  });
  control("projectRemoveTextBox").addEventListener("click", removeSelectedTextBox);
  let copiedTextBox = null;
  const isTypingTarget = (target) => Boolean(target?.closest?.("input, textarea, [contenteditable]"));
  document.addEventListener("keydown", (event) => {
    if (dialog.hidden || isTypingTarget(event.target)) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c") {
      const copy = selectedTextPayload();
      if (!copy) return;
      copiedTextBox = copy;
      event.preventDefault();
      navigator.clipboard?.writeText?.(copy.text)?.catch?.(() => {});
    } else if (event.key === "Delete") {
      removeSelectedTextBox();
    }
  });
  document.addEventListener("paste", (event) => {
    if (dialog.hidden || isTypingTarget(event.target)) return;
    const plain = event.clipboardData?.getData("text/plain") || "";
    if (!plain && !copiedTextBox) return;
    event.preventDefault();
    addTextBox(copiedTextBox && (!plain || plain === copiedTextBox.text)
      ? copiedTextBox : { text: plain });
  });

  trigger.addEventListener("click", () => {
    openingSnapshot = JSON.parse(JSON.stringify(project));
    openingHistory = { undo: undoStack.slice(), redo: redoStack.slice() };
    lastHistoryGroup = "";
    selection = null;
    selections = [];
    fillForm();
    dialog.hidden = false;
    document.body.classList.add("project-editing");
    control("projectVisualSelection").textContent = "Select an element on the page";
    control("projectVisualText").hidden = true;
    control("projectVisualMedia").hidden = true;
    control("projectVisualPosition").hidden = true;
    renderSelection();
  });
  control("projectEditClose").addEventListener("click", () => closeEditor());
  for (const button of historyButtons.undo) button.addEventListener("click", undo);
  for (const button of historyButtons.redo) button.addEventListener("click", redo);
  document.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
    if (event.shiftKey ? !redoStack.length : !undoStack.length) return;
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  });
  for (const [id, axis] of [["projectVisualX", "x"], ["projectVisualY", "y"]]) {
    control(id).addEventListener("input", (event) => {
      if (!selection) return;
      const value = Number(event.target.value);
      if (!Number.isFinite(value)) return;
      const position = draftVisuals.positions?.[positionKey(selection)] || { x: 0, y: 0 };
      const bounded = Math.max(-500, Math.min(500, value));
      const delta = bounded - position[axis];
      recordHistory(`position:${selections.map(positionKey).join(",")}:${axis}`);
      for (const item of selections) {
        const current = draftVisuals.positions?.[positionKey(item)] || { x: 0, y: 0 };
        const next = Math.max(-500, Math.min(500, current[axis] + delta));
        setPosition(item, axis === "x" ? next : current.x, axis === "y" ? next : current.y);
      }
    });
  }
  const snapGuideX = document.createElement("div");
  const snapGuideY = document.createElement("div");
  snapGuideX.className = "project-snap-guide project-snap-guide-x";
  snapGuideY.className = "project-snap-guide project-snap-guide-y";
  snapGuideX.hidden = true;
  snapGuideY.hidden = true;
  document.body.append(snapGuideX, snapGuideY);
  const clearSnapGuides = () => {
    snapGuideX.hidden = true;
    snapGuideY.hidden = true;
  };
  const showSnapGuides = (guideX, guideY) => {
    snapGuideX.hidden = !guideX;
    snapGuideY.hidden = !guideY;
    if (guideX) {
      snapGuideX.style.left = `${guideX.value}px`;
      snapGuideX.dataset.kind = guideX.kind;
    }
    if (guideY) {
      snapGuideY.style.top = `${guideY.value}px`;
      snapGuideY.dataset.kind = guideY.kind;
    }
  };
  const getDragGeometry = () => {
    const elements = selections.map(selectedElement).filter(Boolean);
    const rects = elements.map((element) => element.getBoundingClientRect());
    const bounds = {
      left: Math.min(...rects.map((rect) => rect.left)),
      right: Math.max(...rects.map((rect) => rect.right)),
      top: Math.min(...rects.map((rect) => rect.top)),
      bottom: Math.max(...rects.map((rect) => rect.bottom)),
    };
    const lines = { x: [], y: [] };
    const addLines = (rect, kind, includeCenter = true) => {
      lines.x.push({ value: rect.left, kind }, { value: rect.right, kind });
      lines.y.push({ value: rect.top, kind }, { value: rect.bottom, kind });
      if (includeCenter) {
        lines.x.push({ value: (rect.left + rect.right) / 2, kind });
        lines.y.push({ value: (rect.top + rect.bottom) / 2, kind });
      }
    };
    for (const element of detail.querySelectorAll("[data-edit-field], [data-edit-media]")) {
      if (elements.includes(element)) continue;
      addLines(element.getBoundingClientRect(), "element");
    }
    const article = detail.querySelector(".detail-page") || detail;
    for (const element of detail.querySelectorAll(".detail-page, .detail-hero, .detail-copy, .detail-meta-grid, .detail-gallery, .gallery-grid, .section-heading")) {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      addLines(rect, "margin", false);
      addLines({
        left: rect.left + parseFloat(style.paddingLeft || 0),
        right: rect.right - parseFloat(style.paddingRight || 0),
        top: rect.top + parseFloat(style.paddingTop || 0),
        bottom: rect.bottom - parseFloat(style.paddingBottom || 0),
      }, "margin", false);
    }
    const articleRect = article.getBoundingClientRect();
    const articleStyle = getComputedStyle(article);
    const origin = {
      x: articleRect.left + parseFloat(articleStyle.paddingLeft || 0),
      y: articleRect.top + parseFloat(articleStyle.paddingTop || 0),
    };
    return { bounds, lines, origin };
  };
  const selectionForTarget = (target) => target.dataset.editField
    ? { type: "text", key: target.dataset.editField, index: -1 }
    : { type: "media", key: "", index: target.dataset.mediaIndex == null ? -1 : Number(target.dataset.mediaIndex) };
  const galleryItems = () => [...detail.querySelectorAll('.gallery-grid > [data-edit-media="gallery"]')];
  const animateGalleryReflow = (before, dragged) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const item of galleryItems()) {
      if (item === dragged || !before.has(item)) continue;
      const old = before.get(item);
      const next = item.getBoundingClientRect();
      const dx = old.left - next.left;
      const dy = old.top - next.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      item.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  };
  let galleryDrag = null;
  const finishGalleryDrag = () => {
    if (!galleryDrag) return;
    const { item, ghost, reordered } = galleryDrag;
    ghost?.remove();
    item.classList.remove("is-reordering");
    if (reordered) {
      const rows = [...mediaList.children];
      mediaList.replaceChildren(...galleryItems().map((element) => rows[Number(element.dataset.mediaIndex)]));
      project.gallery = collectMedia();
      project.visuals = draftVisuals;
      selection = null;
      selections = [];
      refreshPreview();
      setStatus("BTS media order updated. Save changes to keep it, or Undo to restore it.");
    }
    suppressNextClick = galleryDrag.moved;
    galleryDrag = null;
  };
  let drag = null;
  let inlineEdit = null;
  let suppressNextClick = false;
  detail.addEventListener("pointerdown", (event) => {
    if (dialog.hidden || event.button !== 0 || event.shiftKey) return;
    if (event.target.closest("[contenteditable]")) return;
    if (event.target.closest(".gallery-remove-button")) return;
    suppressNextClick = false;
    const target = event.target.closest("[data-edit-field], [data-edit-media]");
    if (!target || !detail.contains(target)) return;
    if (target.matches('[data-edit-media="gallery"]') && !event.ctrlKey && !event.metaKey) {
      galleryDrag = { item: target, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
        moved: false, reordered: false };
      event.preventDefault();
      return;
    }
    if (event.pointerType === "touch") return;
    const item = selectionForTarget(target);
    const deferredSelection = event.ctrlKey || event.metaKey;
    if (document.activeElement?.matches?.("input, textarea")) document.activeElement.blur();
    if (!deferredSelection) selectElement(item.type, item.key, item.index);
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      deferredSelection,
      target: item,
      items: [],
    };
    target.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }, true);
  detail.addEventListener("pointermove", (event) => {
    if (galleryDrag?.pointerId === event.pointerId) {
      const dx = event.clientX - galleryDrag.startX;
      const dy = event.clientY - galleryDrag.startY;
      if (!galleryDrag.moved && Math.hypot(dx, dy) > 7) {
        const item = galleryDrag.item;
        const rect = item.getBoundingClientRect();
        galleryDrag.slots = galleryItems().map((element) => {
          const slot = element.getBoundingClientRect();
          return { x: (slot.left + slot.right) / 2 + window.scrollX,
            y: (slot.top + slot.bottom) / 2 + window.scrollY };
        });
        const ghost = item.cloneNode(true);
        ghost.classList.add("gallery-drag-preview");
        ghost.removeAttribute("data-editor-selected");
        Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`,
          width: `${rect.width}px`, height: `${rect.height}px` });
        document.body.appendChild(ghost);
        galleryDrag.ghost = ghost;
        item.classList.add("is-reordering");
        galleryDrag.moved = true;
        item.setPointerCapture?.(event.pointerId);
      }
      if (!galleryDrag.moved) return;
      galleryDrag.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      if (event.clientY < 70) window.scrollBy(0, -18);
      else if (event.clientY > window.innerHeight - 70) window.scrollBy(0, 18);
      const pointerX = event.clientX + window.scrollX;
      const pointerY = event.clientY + window.scrollY;
      let targetIndex = 0;
      let bestDistance = Infinity;
      galleryDrag.slots.forEach((slot, index) => {
        const distance = (slot.x - pointerX) ** 2 + (slot.y - pointerY) ** 2;
        if (distance < bestDistance) { bestDistance = distance; targetIndex = index; }
      });
      const items = galleryItems();
      if (items.indexOf(galleryDrag.item) === targetIndex) return;
      if (!galleryDrag.reordered) {
        recordHistory(`gallery-reorder:${event.timeStamp}`);
        for (const key of Object.keys(draftVisuals.positions || {})) {
          if (key.startsWith("gallery:")) delete draftVisuals.positions[key];
        }
        galleryDrag.reordered = true;
      }
      const before = new Map(items.map((element) => [element, element.getBoundingClientRect()]));
      const remaining = items.filter((element) => element !== galleryDrag.item);
      galleryDrag.item.parentElement.insertBefore(galleryDrag.item, remaining[targetIndex] || null);
      animateGalleryReflow(before, galleryDrag.item);
      return;
    }
    if (!drag || event.pointerId !== drag.pointerId) return;
    const rawX = event.clientX - drag.startX;
    const rawY = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(rawX, rawY) > 4) {
      if (drag.deferredSelection && !selections.some((item) => positionKey(item) === positionKey(drag.target))) {
        selectElement(drag.target.type, drag.target.key, drag.target.index);
      }
      drag.items = selections.map((item) => ({
        selected: item,
        position: { ...(draftVisuals.positions?.[positionKey(item)] || { x: 0, y: 0 }) },
      }));
      drag.geometry = getDragGeometry();
      recordHistory(`drag:${drag.items.map((item) => positionKey(item.selected)).join(",")}`);
      drag.moved = true;
    }
    if (!drag.moved) return;
    const snapped = window.AKBVFX_snapDrag({
      ...drag.geometry,
      deltaX: rawX,
      deltaY: rawY,
      disabled: event.ctrlKey || event.metaKey,
    });
    const minX = Math.max(...drag.items.map((item) => -500 - item.position.x));
    const maxX = Math.min(...drag.items.map((item) => 500 - item.position.x));
    const minY = Math.max(...drag.items.map((item) => -500 - item.position.y));
    const maxY = Math.min(...drag.items.map((item) => 500 - item.position.y));
    const dx = Math.max(minX, Math.min(maxX, snapped.x));
    const dy = Math.max(minY, Math.min(maxY, snapped.y));
    for (const item of drag.items) {
      setPosition(item.selected, Math.round(item.position.x + dx), Math.round(item.position.y + dy));
    }
    showSnapGuides(
      Math.abs(dx - snapped.x) < 0.5 ? snapped.guideX : null,
      Math.abs(dy - snapped.y) < 0.5 ? snapped.guideY : null
    );
  }, true);
  const endDrag = (event) => {
    if (galleryDrag?.pointerId === event.pointerId) {
      finishGalleryDrag();
      return;
    }
    if (drag?.pointerId !== event.pointerId) return;
    if (event.type === "pointerup" && !drag.moved && drag.deferredSelection) {
      selectElement(drag.target.type, drag.target.key, drag.target.index, true);
    }
    suppressNextClick = drag.moved || drag.deferredSelection;
    drag = null;
    clearSnapGuides();
  };
  detail.addEventListener("pointerup", endDrag, true);
  detail.addEventListener("pointercancel", endDrag, true);
  detail.addEventListener("click", (event) => {
    if (dialog.hidden) return;
    if (event.target.closest("[contenteditable]")) {
      if (event.target.closest("a")) event.preventDefault();
      return;
    }
    if (event.target.closest(".project-add-description")) {
      event.preventDefault();
      event.stopPropagation();
      selectElement("text", "description");
      control("projectVisualTextValue").focus();
      return;
    }
    const removeButton = event.target.closest(".gallery-remove-button");
    if (removeButton) {
      event.preventDefault();
      event.stopPropagation();
      const index = Number(removeButton.closest('[data-media-index]').dataset.mediaIndex);
      if (!Number.isInteger(index) || !mediaList.children[index]) return;
      recordHistory("gallery-remove");
      mediaList.children[index].remove();
      project.gallery = collectMedia();
      selection = null;
      selections = [];
      refreshPreview();
      setStatus("Gallery media removed. Save changes to keep it, or Undo to restore it.");
      return;
    }
    const target = event.target.closest("[data-edit-field], [data-edit-media]");
    if (!target || !detail.contains(target)) return;
    event.preventDefault();
    event.stopPropagation();
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const type = target.dataset.editField ? "text" : "media";
    const key = target.dataset.editField || "";
    const index = target.dataset.mediaIndex == null ? -1 : Number(target.dataset.mediaIndex);
    if (!additive && selections.length > 1) selections = [];
    selectElement(type, key, index, additive);
  }, true);

  const updateTextValue = (key, value, sourceElement = null) => {
    recordHistory(`text:${key}`);
    if (key.startsWith("extra:")) {
      const box = extraTextBox(key);
      if (!box) return;
      box.text = value;
      project.visuals = draftVisuals;
    } else if (key.startsWith("copy.")) {
      project.copy ||= {};
      project.copy[key.slice(5)] = value;
    } else if (key.startsWith("galleryCaption:")) {
      const index = Number(key.slice(15));
      if (!project.gallery[index]) return;
      project.gallery[index].caption = value;
      const captionInput = mediaList.children[index]?.querySelector('[data-media-field="caption"]');
      if (captionInput) captionInput.value = value;
    } else {
      if (key === "software") project.software = value.split(",").map((item) => item.trim()).filter(Boolean);
      else project[key] = value;
      field(key).value = value;
    }
    const element = detail.querySelector(`[data-edit-field="${key}"]`);
    if (element && element !== sourceElement) element.textContent = value;
    if (sourceElement) control("projectVisualTextValue").value = value;
    if (key === "description") syncDescriptionButton();
  };
  control("projectVisualTextValue").addEventListener("input", (event) => {
    const text = activeSelection("text");
    if (!text || selections.length > 1) return;
    updateTextValue(text.key, event.target.value.slice(0, 5000));
  });
  const textArea = control("projectVisualTextValue");
  const resizeHandle = control("projectVisualTextResize");
  let textResize = null;
  const setTextAreaHeight = (height) => {
    textArea.style.height = `${Math.max(112, Math.min(Math.round(window.innerHeight * 0.8), Math.round(height)))}px`;
  };
  resizeHandle.addEventListener("pointerdown", (event) => {
    textResize = { y: event.clientY, height: textArea.getBoundingClientRect().height };
    resizeHandle.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  resizeHandle.addEventListener("pointermove", (event) => {
    if (!textResize) return;
    setTextAreaHeight(textResize.height + event.clientY - textResize.y);
  });
  const stopTextResize = () => { textResize = null; };
  resizeHandle.addEventListener("pointerup", stopTextResize);
  resizeHandle.addEventListener("pointercancel", stopTextResize);
  resizeHandle.addEventListener("keydown", (event) => {
    if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    setTextAreaHeight(textArea.getBoundingClientRect().height + (event.key === "ArrowDown" ? 24 : -24));
  });
  detail.addEventListener("dblclick", (event) => {
    if (dialog.hidden || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const element = event.target.closest("[data-edit-field]");
    if (!element || !detail.contains(element)) return;
    event.preventDefault();
    event.stopPropagation();
    const key = element.dataset.editField;
    if (inlineEdit?.element === element) return;
    inlineEdit?.element.blur();
    selections = [{ type: "text", key, index: -1 }];
    renderSelection();
    const initialHTML = element.innerHTML;
    const initialValue = key.startsWith("extra:") ? extraTextBox(key)?.text || ""
      : key.startsWith("copy.") || key.startsWith("galleryCaption:") ? element.innerText
        : key === "software" ? project.software.join(", ") : project[key] || "";
    element.textContent = initialValue;
    element.setAttribute("contenteditable", "plaintext-only");
    element.setAttribute("spellcheck", "true");
    element.classList.add("is-inline-editing");
    inlineEdit = { element, key, initialHTML, changed: false };
    element.focus();
    const range = document.createRange();
    range.selectNodeContents(element);
    range.collapse(false);
    const caret = window.getSelection();
    caret.removeAllRanges();
    caret.addRange(range);
  }, true);
  detail.addEventListener("input", (event) => {
    if (event.target !== inlineEdit?.element) return;
    const value = event.target.innerText.replace(/\r/g, "").slice(0, 5000);
    inlineEdit.changed = true;
    updateTextValue(inlineEdit.key, value, inlineEdit.element);
  });
  detail.addEventListener("keydown", (event) => {
    if (event.target !== inlineEdit?.element) return;
    if (event.key === "Escape" || (event.key === "Enter" && inlineEdit.key !== "description" && !inlineEdit.key.startsWith("extra:"))) {
      event.preventDefault();
      event.target.blur();
    }
  });
  detail.addEventListener("focusout", (event) => {
    if (event.target !== inlineEdit?.element) return;
    const { element, initialHTML, changed } = inlineEdit;
    element.removeAttribute("contenteditable");
    element.removeAttribute("spellcheck");
    element.classList.remove("is-inline-editing");
    if (!changed) element.innerHTML = initialHTML;
    inlineEdit = null;
  });
  control("projectVisualSize").addEventListener("input", (event) => {
    const texts = selections.filter((item) => item.type === "text");
    if (!texts.length) return;
    const size = Number(event.target.value);
    recordHistory(`size:${texts.map((item) => item.key).join(",")}`);
    draftVisuals.text ||= {};
    for (const text of texts) {
      draftVisuals.text[text.key] ||= {};
      draftVisuals.text[text.key].size = size;
      selectedElement(text).style.fontSize = `${size}px`;
    }
    project.visuals = draftVisuals;
    control("projectVisualSizeOutput").textContent = `${size}px`;
  });
  control("projectVisualColor").addEventListener("input", (event) => {
    const texts = selections.filter((item) => item.type === "text");
    if (!texts.length) return;
    recordHistory(`color:${texts.map((item) => item.key).join(",")}`);
    draftVisuals.text ||= {};
    for (const text of texts) {
      draftVisuals.text[text.key] ||= {};
      draftVisuals.text[text.key].color = event.target.value;
      selectedElement(text).style.color = event.target.value;
    }
    project.visuals = draftVisuals;
  });
  for (const [id, key] of [["projectVisualAccent", "accent"], ["projectVisualGradientStart", "gradientStart"], ["projectVisualGradientEnd", "gradientEnd"], ["projectVisualAngle", "gradientAngle"]]) {
    control(id).addEventListener("input", (event) => {
      recordHistory(`page:${key}`);
      if (key === "accent") draftVisuals.accent = event.target.value;
      else {
        draftVisuals.gradientStart = control("projectVisualGradientStart").value;
        draftVisuals.gradientEnd = control("projectVisualGradientEnd").value;
        draftVisuals.gradientAngle = Number(control("projectVisualAngle").value);
      }
      project.visuals = draftVisuals;
      applyVisuals(detail, project);
      control("projectVisualAngleOutput").textContent = `${draftVisuals.gradientAngle ?? 130}°`;
    });
  }
  control("projectVisualRadius").addEventListener("input", (event) => {
    const media = selections.filter((item) => item.type === "media");
    if (!media.length) return;
    const radius = Number(event.target.value);
    recordHistory(`radius:${media.map(positionKey).join(",")}`);
    for (const item of media) {
      if (item.index < 0) draftVisuals.coverRadius = radius;
      else {
        project.gallery[item.index].radius = radius;
        mediaList.children[item.index].querySelector('[data-media-field="radius"]').value = radius;
      }
      selectedElement(item).style.borderRadius = `${radius}px`;
    }
    project.visuals = draftVisuals;
    control("projectVisualRadiusOutput").textContent = `${radius}px`;
  });
  const updateSelectedMedia = (event) => {
    const media = activeSelection("media");
    if (!media || selections.length > 1) return;
    const entered = control("projectVisualMediaSrc").value.trim();
    const src = mediaImport?.toSiteRelative(entered) || entered;
    if (mediaImport?.isAbsoluteSourcePath(entered) && event?.target === control("projectVisualMediaSrc")) {
      mediaImport.importSourcePath(entered, (relativePath, type) => {
        if (media.index < 0 && type === "pdf") {
          recordHistory("add-media");
          addMediaRow({ type, src: relativePath });
          project.gallery = collectMedia();
          refreshPreview();
        } else {
          control("projectVisualMediaSrc").value = relativePath;
          if (type) control("projectVisualMediaType").value = type;
          updateSelectedMedia();
        }
        return true;
      });
      return;
    }
    if (!window.AKBVFX_isSafeMediaPath(src)) {
      setStatus("Enter an assets/media path or an http/https URL.", true);
      return;
    }
    if (event?.target === control("projectVisualMediaSrc")) {
      const inferred = window.AKBVFX_mediaTypeForPath(src);
      if (inferred && (media.index >= 0 || inferred !== "pdf")) control("projectVisualMediaType").value = inferred;
    }
    recordHistory(`media:${positionKey(media)}`);
    if (media.index < 0) {
      project.cover = src;
      project.coverType = control("projectVisualMediaType").value;
      field("cover").value = src;
      field("coverType").value = project.coverType;
    } else {
      const item = project.gallery[media.index];
      item.src = src;
      item.type = control("projectVisualMediaType").value;
      const row = mediaList.children[media.index];
      row.querySelector('[data-media-field="src"]').value = mediaImport?.fullPath(src) || src;
      row.querySelector('[data-media-field="type"]').value = item.type;
    }
    setStatus("");
    refreshPreview();
  };
  control("projectVisualMediaSrc").addEventListener("change", updateSelectedMedia);
  control("projectVisualMediaSrc").addEventListener("input", (event) => mediaImport?.showCurrent(event.target.value));
  control("projectVisualMediaType").addEventListener("change", updateSelectedMedia);
  const library = control("projectVisualMediaLibrary");
  const mediaOptions = new Map();
  for (const item of window.AKBVFX_PROJECT_DEFAULTS) {
    mediaOptions.set(item.cover, item.coverType);
    for (const media of item.gallery) mediaOptions.set(media.src, media.type);
  }
  mediaOptions.set("assets/media/projects/AIRPODS_FULL_BREAKDOWN_5MB.mp4", "video");
  const addMediaOption = (src, type) => {
    if (type === "pdf" || !window.AKBVFX_isSafeMediaPath(src)) return;
    if ([...library.querySelectorAll("button[data-src]")].some((item) => item.dataset.src === src)) return;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.src = src;
    button.dataset.type = type;
    button.title = mediaImport?.fullPath(src) || src;
    if (type === "image") {
      const thumbnail = document.createElement("img");
      thumbnail.src = src;
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      button.appendChild(thumbnail);
    } else {
      const label = document.createElement("span");
      label.textContent = `▶ ${window.AKBVFX_mediaFileName(src)}`;
      button.appendChild(label);
    }
    library.appendChild(button);
  };
  for (const [src, type] of mediaOptions) addMediaOption(src, type);
  control("projectMediaImport").addEventListener("akbvfx:media-imported", (event) => addMediaOption(event.detail.path, event.detail.type));
  library.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-src]");
    if (!button) return;
    control("projectVisualMediaType").value = button.dataset.type;
    control("projectVisualMediaSrc").value = button.dataset.src;
    updateSelectedMedia();
  });
  document.querySelector("#projectEditAddMedia").addEventListener("click", () => {
    recordHistory("add-media");
    addMediaRow({ type: "image" });
    project.gallery = collectMedia();
    mediaList.lastElementChild.querySelector('[data-media-field="src"]').focus();
  });
  control("projectQuickAddMedia").addEventListener("click", () => {
    control("projectEditorAdvanced").open = true;
    control("projectEditAddMedia").click();
    mediaList.lastElementChild?.scrollIntoView({ block: "center" });
  });
  control("projectQuickChooseFile").addEventListener("click", () => {
    control("projectMediaImport").querySelector("[data-media-pick-file]").click();
  });
  control("projectQuickPastePath").addEventListener("click", () => {
    const input = control("projectMediaImport").querySelector("[data-media-source-path]");
    input.scrollIntoView({ block: "center" });
    input.focus();
  });

  form.addEventListener("input", (event) => {
    if (event.target.name === "cover" || event.target.dataset.mediaField === "src") mediaImport?.showCurrent(event.target.value);
    const name = event.target.name;
    if (!["title", "kicker", "date", "role", "software", "renderer", "description", "breakdownHeading"].includes(name)) return;
    const value = event.target.value;
    recordHistory(`field:${name}`);
    if (name === "software") project.software = value.split(",").map((item) => item.trim()).filter(Boolean);
    else project[name] = value;
    const element = detail.querySelector(`[data-edit-field="${name}"]`);
    if (element) element.textContent = value;
    if (name === "description") syncDescriptionButton();
    if (selection?.type === "text" && selection.key === name) control("projectVisualTextValue").value = value;
  });
  form.addEventListener("change", (event) => {
    if (["cover", "coverType"].includes(event.target.name)) {
      if (event.target.name === "cover" && mediaImport?.isAbsoluteSourcePath(field("cover").value)) {
        mediaImport.importSourcePath(field("cover").value, (relativePath, type) => {
          if (type === "pdf") {
            field("cover").value = project.cover;
            recordHistory("add-media");
            addMediaRow({ type, src: relativePath });
            project.gallery = collectMedia();
            refreshPreview();
            return true;
          }
          field("cover").value = relativePath;
          if (type === "video" || type === "image") field("coverType").value = type;
          field("cover").dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        });
        return;
      }
      if (window.AKBVFX_isSafeMediaPath(field("cover").value.trim())) {
        if (event.target.name === "cover") {
          const inferred = window.AKBVFX_mediaTypeForPath(field("cover").value);
          if (inferred === "video" || inferred === "image") field("coverType").value = inferred;
        }
        recordHistory("cover");
        project.cover = field("cover").value.trim();
        project.coverType = field("coverType").value;
        refreshPreview();
      }
    } else if (event.target.matches("[data-media-field]")) {
      if (event.target.dataset.mediaField === "src" && mediaImport?.isAbsoluteSourcePath(event.target.value)) {
        const row = event.target.closest(".project-editor-media-row");
        mediaImport.importSourcePath(event.target.value, (relativePath, type) => {
          row.querySelector('[data-media-field="src"]').value = mediaImport?.fullPath(relativePath) || relativePath;
          if (type) row.querySelector('[data-media-field="type"]').value = type;
          recordHistory("gallery");
          project.gallery = collectMedia();
          refreshPreview();
          return true;
        });
        return;
      }
      if (event.target.dataset.mediaField === "src") {
        const inferred = window.AKBVFX_mediaTypeForPath(event.target.value);
        if (inferred) event.target.closest(".project-editor-media-row").querySelector('[data-media-field="type"]').value = inferred;
      }
      recordHistory("gallery");
      project.gallery = collectMedia();
      refreshPreview();
    }
  });

  mediaList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-media-action]");
    if (!button) return;
    const row = button.closest(".project-editor-media-row");
    recordHistory("gallery-order");
    switch (button.dataset.mediaAction) {
      case "up":
        if (row.previousElementSibling) mediaList.insertBefore(row, row.previousElementSibling);
        break;
      case "down":
        if (row.nextElementSibling) mediaList.insertBefore(row.nextElementSibling, row);
        break;
      case "remove":
        row.remove();
        break;
    }
    project.gallery = collectMedia();
    selection = null;
    selections = [];
    refreshPreview();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const cover = field("cover").value.trim();
    const gallery = collectMedia();
    if (!window.AKBVFX_isSafeMediaPath(cover) || gallery.some((item) => !window.AKBVFX_isSafeMediaPath(item.src))) {
      setStatus("Use an assets/media path or an http/https URL for every media item.", true);
      return;
    }
    const edit = window.AKBVFX_normalizeProjectEdit(original, {
      title: field("title").value.trim(),
      kicker: field("kicker").value.trim(),
      date: field("date").value.trim(),
      role: field("role").value.trim(),
      software: field("software").value.split(",").map((item) => item.trim()).filter(Boolean),
      renderer: field("renderer").value.trim(),
      description: field("description").value.trim(),
      breakdownHeading: field("breakdownHeading").value.trim(),
      coverType: field("coverType").value,
      cover,
      gallery,
      visuals: draftVisuals,
      copy: project.copy,
    });
    const edits = { ...window.AKBVFX_PROJECT_OVERRIDES, [slug]: edit };
    if (!persist(edits)) return;
    applyEdits(edits);
    lastHistoryGroup = "";
    persistHistory();
    closeEditor(false);
    flashTrigger("Saved");
  });

  document.querySelector("#projectEditReset").addEventListener("click", () => {
    if (!window.confirm(`Reset edits for ${project.title}?`)) return;
    const edits = { ...window.AKBVFX_PROJECT_OVERRIDES };
    delete edits[slug];
    if (!persist(edits)) return;
    applyEdits(edits);
    openingSnapshot = JSON.parse(JSON.stringify(project));
    undoStack.length = 0;
    redoStack.length = 0;
    lastHistoryGroup = "";
    openingHistory = { undo: [], redo: [] };
    persistHistory();
    updateHistoryControls();
    fillForm();
    setStatus("This project was restored to its original content.");
  });

  document.querySelector("#projectEditExport").addEventListener("click", () => {
    const payload = { version: 1, projects: window.AKBVFX_PROJECT_OVERRIDES };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "akbvfx-project-edits.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Backup downloaded.");
  });

  document.querySelector("#projectEditImport").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (payload.version !== 1 || !payload.projects || typeof payload.projects !== "object") {
        throw new Error("Invalid backup format");
      }
      const edits = {};
      for (const base of window.AKBVFX_PROJECT_DEFAULTS) {
        if (Object.hasOwn(payload.projects, base.slug)) {
          edits[base.slug] = window.AKBVFX_normalizeProjectEdit(base, payload.projects[base.slug]);
        }
      }
      if (!persist(edits)) return;
      applyEdits(edits);
      openingSnapshot = JSON.parse(JSON.stringify(project));
      undoStack.length = 0;
      redoStack.length = 0;
      lastHistoryGroup = "";
      openingHistory = { undo: [], redo: [] };
      persistHistory();
      updateHistoryControls();
      fillForm();
      setStatus("Backup imported. Project pages now show the imported edits.");
    } catch (error) {
      setStatus("Could not import that backup JSON file.", true);
    } finally {
      event.target.value = "";
    }
  });
  mediaImport = window.AKBVFX_initMediaImport?.({
    root: control("projectMediaImport"),
    dropTarget: dialog,
    onImported: (path, type) => {
      const place = control("projectMediaImport").querySelector("[data-media-place]").value;
      const media = activeSelection("media");
      if (place === "selected" && media && selections.length === 1 && (media.index >= 0 || type !== "pdf")) {
        control("projectVisualMediaSrc").value = path;
        if (type && (media.index >= 0 || type !== "pdf")) control("projectVisualMediaType").value = type;
        updateSelectedMedia();
      } else if (place === "cover" && type !== "pdf") {
        field("cover").value = path;
        if (type === "video" || type === "image") field("coverType").value = type;
        field("cover").dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        recordHistory("add-media");
        addMediaRow({ type: type || "image", src: path });
        project.gallery = collectMedia();
        refreshPreview();
      }
      return true;
    },
  });
  mediaImport?.showCurrent(project.cover);
  if (mediaImport) for (const button of library.querySelectorAll("button[data-src]")) button.title = mediaImport.fullPath(button.dataset.src);
})();
