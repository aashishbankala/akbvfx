(() => {
  if (!window.AKBVFX_EDITOR_LOCAL) return;
  const storageKey = "akbvfx-color-library-v1";
  const normalize = (value) => {
    const text = String(value || "").trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(text)) return text;
    if (/^#[0-9a-f]{3}$/.test(text)) return `#${[...text.slice(1)].map((digit) => digit.repeat(2)).join("")}`;
    const channels = text.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    return channels && channels.slice(1).every((channel) => Number(channel) <= 255)
      ? `#${channels.slice(1).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("")}` : null;
  };
  let saved = window.AKBVFX_PUBLISHED_STATE?.colorLibrary || {};
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) saved = JSON.parse(stored);
  } catch (error) { /* Use an in-memory library. */ }
  if (!saved || typeof saved !== "object") saved = {};
  const colors = Array.isArray(saved.colors) ? [...new Set(saved.colors.map(normalize).filter(Boolean))] : [];
  const removed = new Set(Array.isArray(saved.removed) ? saved.removed.map(normalize).filter(Boolean) : []);
  const persist = () => {
    try { localStorage.setItem(storageKey, JSON.stringify({ colors, removed: [...removed] })); }
    catch (error) { /* The palette still works until this page closes. */ }
  };
  const seed = (value) => {
    const color = normalize(value);
    if (color && !removed.has(color) && !colors.includes(color)) colors.push(color);
  };

  // The original greens remain available even after another editor color is saved.
  for (const color of [
    "#b7ddb9", "#5f9560", "#619862", "#88eea4", "#75f59c", "#58ff8f", "#0aa853",
    "#f4f7f3", "#eef4ee", "#c6d0c9", "#244a30", "#08110b",
  ]) seed(color);
  const rootStyle = getComputedStyle(document.documentElement);
  for (const name of ["--bg", "--bg-soft", "--text", "--muted", "--muted-strong", "--green", "--green-deep", "--cyan", "--content-accent", "--content-mark"]) {
    seed(rootStyle.getPropertyValue(name));
  }
  const pageHeading = document.querySelector(".projects-page .page-hero, .detail-page");
  if (pageHeading) {
    const pageStyle = getComputedStyle(pageHeading);
    for (const name of ["--projects-accent", "--content-accent", "--content-mark"]) seed(pageStyle.getPropertyValue(name));
  }
  const seedObject = (value) => {
    if (typeof value === "string") { seed(value); return; }
    if (Array.isArray(value)) { value.forEach(seedObject); return; }
    if (value && typeof value === "object") Object.values(value).forEach(seedObject);
  };
  for (const project of window.AKBVFX_PROJECTS || []) seedObject(project.visuals);
  try { seedObject(JSON.parse(localStorage.getItem("akbvfx-projects-page-settings-v1") || "null")); }
  catch (error) { /* Invalid heading settings do not affect the palette. */ }

  const inputs = [...document.querySelectorAll('.project-editor input[type="color"]')];
  const palettes = new Map();
  const beforePicker = new WeakMap();
  const lastValue = new WeakMap();
  const render = () => {
    for (const [input, swatches] of palettes) {
      const active = normalize(input.value);
      swatches.replaceChildren();
      for (const color of colors) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "editor-color-swatch";
        button.style.setProperty("--swatch-color", color);
        button.title = `${color.toUpperCase()} · right-click to remove`;
        button.setAttribute("aria-label", `Use ${color.toUpperCase()}; right-click to remove saved color`);
        button.setAttribute("aria-pressed", String(color === active));
        button.addEventListener("click", () => {
          const old = normalize(input.value);
          add(old);
          add(color, old);
          beforePicker.set(input, old);
          input.value = color;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
          render();
        });
        button.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          remove(color);
        });
        swatches.appendChild(button);
      }
    }
  };
  const add = (value, afterValue = null) => {
    const color = normalize(value);
    if (!color) return;
    removed.delete(color);
    if (!colors.includes(color)) {
      const previousIndex = colors.indexOf(normalize(afterValue));
      if (previousIndex < 0) colors.push(color);
      else colors.splice(previousIndex + 1, 0, color);
    }
    persist();
    render();
  };
  const remove = (value) => {
    const color = normalize(value);
    if (!color) return;
    const index = colors.indexOf(color);
    if (index >= 0) colors.splice(index, 1);
    removed.add(color);
    persist();
    render();
  };

  for (const input of inputs) {
    if (input.hasAttribute("value")) seed(input.value);
    const box = document.createElement("div");
    box.className = "editor-color-library";
    const caption = document.createElement("span");
    caption.className = "editor-color-library-caption";
    caption.textContent = "Used colors · right-click a dot to remove it";
    const swatches = document.createElement("div");
    swatches.className = "editor-color-swatches";
    swatches.setAttribute("aria-label", "Saved colors");
    box.append(caption, swatches);
    input.closest("label")?.after(box);
    palettes.set(input, swatches);
    lastValue.set(input, normalize(input.value));
    const remember = () => { beforePicker.set(input, normalize(input.value)); render(); };
    input.addEventListener("pointerdown", remember);
    input.addEventListener("focus", remember);
    input.addEventListener("input", render);
    input.addEventListener("change", () => {
      add(beforePicker.get(input) || lastValue.get(input));
      add(input.value, beforePicker.get(input) || lastValue.get(input));
      lastValue.set(input, normalize(input.value));
      beforePicker.set(input, normalize(input.value));
    });
  }
  persist();
  render();
  window.AKBVFX_colorLibrary = { add, remove, refresh: render, colors: () => [...colors] };
})();
