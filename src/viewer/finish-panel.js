// Finish editing is loaded with the realistic viewer and scoped to its palettes.
RajSee.finishPanel = onChange => {
  const get = id => document.getElementById(id);
  const paletteSelect = get("real-palette"), surfaceSelect = get("real-surface"), color = get("real-colour");
  const rough = get("real-rough"), compare = get("real-compare"), saveNote = get("real-save");
  const reset = get("real-clear"), sample = get("real-sample");
  const { finishes } = RajSee;
  const storageKey = "rajsee.finish-studies.v1";
  const overrides = Object.fromEntries(Object.keys(finishes.choices).map(id => [id, {}]));
  let saveTimer;
  const pending = new Map();
  function readSaved() {
    const raw = localStorage.getItem(storageKey);
    let saved;
    try { saved = JSON.parse(raw); } catch { return {}; }
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  }
  function restoreStudies() {
    try {
      const saved = readSaved();
      for (const [preset, edits] of Object.entries(overrides)) {
        for (const key of Object.keys(RajSee.adv.surfaces.names)) {
          const value = saved?.[preset]?.[key];
          if (!value || typeof value !== "object") continue;
          const { color, rough, sample } = value;
          const valid = {};
          if (!finishes.isGlass(key) && typeof sample === "string" && Object.hasOwn(finishes.samples, sample)) valid.sample = sample;
          if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) valid.color = color;
          if (typeof rough === "number" && rough >= .12 && rough <= 1) valid.rough = rough;
          if (Object.keys(valid).length) edits[key] = valid;
        }
      }
    } catch {
      // Some browsers disable storage for local files. Edits remain available until reload.
    }
  }

  function saveStudies() {
    if (!saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveNote.hidden = false;
    try {
      const saved = readSaved();
      for (const [preset, surfaces] of pending) {
        const current = saved[preset];
        const edits = current && typeof current === "object" && !Array.isArray(current) ? { ...current } : {};
        for (const key of surfaces) {
          if (overrides[preset][key]) edits[key] = overrides[preset][key];
          else delete edits[key];
        }
        saved[preset] = edits;
      }
      localStorage.setItem(storageKey, JSON.stringify(saved));
      pending.clear();
      saveNote.textContent = "Edits saved in this browser.";
    } catch {
      saveNote.textContent = "Edits last for this session. Browser storage is unavailable.";
    }
  }
  function scheduleSave() {
    const preset = paletteSelect.value;
    if (!pending.has(preset)) pending.set(preset,new Set());
    pending.get(preset).add(surfaceSelect.value);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStudies, 300);
  }

  let appearance;
  function showSurface() {
    const key = surfaceSelect.value;
    const value = RajSee.adv.surfaces.resolve(key, appearance.colors, appearance.overrides);
    sample.value = value.sample ?? "";
    sample.disabled = compare.checked || finishes.isGlass(key);
    color.value = value.color;
    get("real-hex").textContent = color.value.toUpperCase();
    rough.value = value.rough;
    get("rough-value").textContent = Number(rough.value).toFixed(2);
    color.disabled = rough.disabled = compare.checked;
    reset.disabled = compare.checked || !Object.hasOwn(appearance.overrides, key);
  }
  function updateAppearance() {
    const preset = paletteSelect.value;
    appearance = { colors: finishes.palette(preset), overrides: compare.checked ? {} : overrides[preset] };
    showSurface();
    onChange(appearance);
  }
  function edit(change, replace = false) {
    const key = surfaceSelect.value, edits = overrides[paletteSelect.value];
    if (change) edits[key] = replace ? change : { ...edits[key], ...change };
    else delete edits[key];
    scheduleSave();
    updateAppearance();
  }

  paletteSelect.replaceChildren();
  surfaceSelect.replaceChildren();
  sample.length = 1; // Keep the built-in palette finish option on retry.
  for (const [id, choice] of Object.entries(finishes.choices)) paletteSelect.add(new Option(choice.name, id));
  for (const [id, label] of Object.entries(RajSee.adv.surfaces.names)) surfaceSelect.add(new Option(label, id));
  for (const [id, entry] of Object.entries(finishes.samples)) sample.add(new Option(entry.name, id));
  restoreStudies();
  paletteSelect.value = "photo";
  paletteSelect.onchange = compare.onchange = updateAppearance;
  surfaceSelect.onchange = showSurface;
  sample.onchange = () => edit(sample.value ? { sample: sample.value } : null, true);
  color.oninput = () => edit({ color: color.value });
  rough.oninput = () => edit({ rough: Number(rough.value) });
  reset.onclick = () => edit(null);
  updateAppearance();
  window.addEventListener("pagehide", saveStudies);
  return material => {
    if (!Object.hasOwn(RajSee.adv.surfaces.names,material)) return;
    surfaceSelect.closest("details").open = true;
    surfaceSelect.value = material;
    showSurface();
  };
};
