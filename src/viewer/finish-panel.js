// Finish editing is loaded with the realistic viewer and scoped to its palettes.
RajSee.finishPanel = onChange => {
  const get = id => document.getElementById(id);
  const paletteSelect = get("finish"), surfaceSelect = get("real-surface"), color = get("real-colour");
  const rough = get("real-rough"), compare = get("real-compare"), saveNote = get("real-save");
  const reset = get("real-clear"), sample = get("real-sample");
  const { finishes } = RajSee;
  const overrideNote = get("override-note");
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
  function checkedEdits(edits) {
    const result = {};
    for (const key of Object.keys(RajSee.adv.surfaces.names)) {
      const value = edits?.[key];
      if (!value || typeof value !== "object") continue;
      const { color, rough, sample } = value;
      const valid = {};
      if (!finishes.isGlass(key) && typeof sample === "string" && Object.hasOwn(finishes.samples, sample)) valid.sample = sample;
      if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) valid.color = color;
      if (typeof rough === "number" && rough >= .12 && rough <= 1) valid.rough = rough;
      if (Object.keys(valid).length) result[key] = valid;
    }
    return result;
  }
  function restoreStudies() {
    try {
      const saved = readSaved();
      for (const preset of Object.keys(overrides)) overrides[preset] = checkedEdits(saved[preset]);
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
    samples.hidden = sample.disabled;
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
    const count = Object.keys(appearance.overrides).length;
    overrideNote.hidden = count === 0;
    overrideNote.textContent = count === 1 ? "1 surface override in Realistic."
      : count + " surface overrides in Realistic.";
    onChange(appearance);
  }
  function edit(change, replace = false) {
    const key = surfaceSelect.value, edits = overrides[paletteSelect.value];
    if (change) edits[key] = replace ? change : { ...edits[key], ...change };
    else delete edits[key];
    scheduleSave();
    updateAppearance();
  }


  surfaceSelect.replaceChildren();
  sample.length = 1; // Keep the built-in palette finish option on retry.
  for (const [id, label] of Object.entries(RajSee.adv.surfaces.names)) surfaceSelect.add(new Option(label, id));

  const samples = get("samples");
  samples.replaceChildren();
  for (const [id,entry] of Object.entries(finishes.samples)) {
    sample.add(new Option(entry.name, id));
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.title = entry.name;
    swatch.setAttribute("aria-label",entry.name);
    swatch.style.backgroundColor = entry.color;
    swatch.dataset.pattern = entry.pattern;
    swatch.onclick = () => edit({ sample:id },true);
    samples.append(swatch);
  }
  restoreStudies();
  paletteSelect.addEventListener("change", updateAppearance);
  compare.onchange = updateAppearance;
  surfaceSelect.onchange = showSurface;
  sample.onchange = () => edit(sample.value ? { sample: sample.value } : null, true);
  color.oninput = () => edit({ color: color.value });
  rough.oninput = () => edit({ rough: Number(rough.value) });
  reset.onclick = () => edit(null);
  const { realistic } = RajSee.controls;
  realistic.getOverrides = () => structuredClone(overrides[paletteSelect.value]);
  realistic.applyOverrides = () => {
    for (const [preset, edits] of Object.entries(realistic.overrides ?? {})) {
      if (!Object.hasOwn(overrides, preset)) continue;
      const next = checkedEdits(edits);
      const surfaces = pending.get(preset) ?? new Set();
      for (const key of [...Object.keys(overrides[preset]), ...Object.keys(next)]) surfaces.add(key);
      pending.set(preset, surfaces);
      overrides[preset] = next;
    }
    delete realistic.overrides;
    updateAppearance();
  };
  realistic.applyOverrides();
  window.addEventListener("pagehide", saveStudies);
  return material => {
    if (!Object.hasOwn(RajSee.adv.surfaces.names,material)) return;
    surfaceSelect.closest("details").open = true;
    surfaceSelect.value = material;
    showSurface();
  };
};
