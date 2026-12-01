// Activate the optional renderer only after the user opens it.
(() => {
  const get = id => document.getElementById(id);
  const button = get("view-mode"), planning = get("planning"), section = get("realistic");
  const canvas = get("real-canvas"), status = get("real-status");
  const cameraSelect = get("real-camera"), timeSelect = get("real-light"), qualitySelect = get("real-quality");
  const paletteSelect = get("real-palette"), surfaceSelect = get("real-surface"), color = get("real-colour");
  const rough = get("real-rough"), details = get("real-details"), compare = get("real-compare");
  const { finishes } = RajSee;
  const scripts = ["math", "sun", "sky", "scene", "mesh", "surfaces", "foliage", "gpu", "shaders", "render", "light-data"];
  const storageKey = "rajsee.finish-studies.v1";
  const overrides = new Map();
  const { floors, labels, boundary } = RajSee.controls;
  const roomLabels = RajSee.roomLabels(get("real-labels"));
  let projection;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => projection?.pick(x,y), hit => {
    const { pickMaterial, names } = RajSee.adv.surfaces;
    const material = pickMaterial(hit);
    if (!Object.hasOwn(names,material)) return;
    surfaceSelect.value = material;
    updateAppearance();
  });

  function restoreStudies() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      for (const preset of Object.keys(finishes.choices)) {
        const edits = {};
        for (const key of Object.keys(RajSee.adv.surfaces.names)) {
          const value = saved?.[preset]?.[key];
          if (!value || typeof value !== "object") continue;
          const { color, rough } = value;
          const valid = {};
          if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) valid.color = color;
          if (typeof rough === "number" && rough >= .12 && rough <= 1) valid.rough = rough;
          if (Object.keys(valid).length) edits[key] = valid;
        }
        overrides.set(preset, edits);
      }
    } catch {
      // Some browsers disable storage for local files. Edits remain available until reload.
    }
  }

  function saveStudies() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(overrides)));
      get("real-save").hidden = false;
    } catch {
      get("real-save").hidden = true;
    }
  }
  let loading, renderer, assets, frame = 0, appearance;
  let camera, yaw, pitch, zoom;

  function load(name) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "src/advanced/" + name + ".js";
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(Error("Could not load " + script.src)); };
      document.head.append(script);
    });
  }
  async function prepare() {
    for (const name of scripts) await load(name);
    const { size, faces, encoded } = RajSee.adv.lightmap;
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const buffer = await new Response(stream).arrayBuffer();
    const lightBytes = size * size * 4;
    if (buffer.byteLength !== lightBytes + faces) throw Error("Invalid villa lightmap");
    let images;
    try {
      await load("texture-data");
      images = await Promise.all(RajSee.adv.textureMaps.flat().map(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      }));
    } catch {
      details.checked = false;
      details.disabled = true;
    }
    return { size, images, light: new Uint8Array(buffer,0,lightBytes), interior: new Uint8Array(buffer,lightBytes) };
  }

  function fail(error) {
    renderer = null;
    if (!section.hidden) get("view-options").hidden = true;
    console.warn("Realistic viewer:", error.message);
    status.textContent = "Realistic view is unavailable here. Return to the Planning view to explore the model.";
    status.hidden = false;
  }
  function redraw() {
    if (section.hidden || !renderer || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (section.hidden || !renderer) return;
      const cp = Math.cos(pitch);
      const arm = [Math.sin(yaw)*cp, Math.sin(pitch), Math.cos(yaw)*cp];
      const { eye, target, inside } = camera;
      const distance = Math.hypot(...target.map((x,i) => x-eye[i]));
      const origin = inside ? eye : target;

      const aspect = canvas.clientWidth / Math.max(1,canvas.clientHeight);
      // Keep the entire floor in frame on narrow screens at its reset zoom.
      const radius = camera.fitDistance?.(aspect) ?? distance;
      const point = origin.map((x,i) => x + arm[i]*radius/(inside ? 1 : zoom));
      const field = camera.fitDistance ? camera.fov : Math.max(camera.fov ?? (inside ? 0.98 : 0.73), 2*Math.atan((inside ? .61 : .43)/aspect)) / (inside ? zoom : 1);
      try {
        projection = renderer.draw({
          view: RajSee.controls.view, boundary: boundary.checked,
          camera: { eye: inside ? eye : point, target: inside ? point : target, inside, exposure: camera.exposure, fov: Math.min(1.56,field) },
          slot: Number(timeSelect.value), quality: qualitySelect.value, appearance,
          details: details.checked,
          floorMirror: ["hall","lounge","kitchen"].includes(cameraSelect.value),
        });
        if (projection) roomLabels.draw(projection.project,canvas.clientWidth,canvas.clientHeight);
      } catch (error) { fail(error); }
    });
  }
  function resetCamera() {
    clearHint();
    const whole = RajSee.controls.view === "villa";
    const { cameras, sectionCamera } = RajSee.adv.scene;
    camera = whole ? cameras[cameraSelect.value] : sectionCamera(cameraSelect.value,RajSee.controls.view);
    const from = camera.inside ? camera.eye : camera.target;
    const to = camera.inside ? camera.target : camera.eye;
    const [x,y,z] = to.map((v,i) => v-from[i]);
    yaw = Math.atan2(x,z);
    pitch = Math.atan2(y,Math.hypot(x,z));
    zoom = 1;
    get("real-caption").textContent = camera.inside ? "Drag to look around" : "Drag to orbit";
    const reference = get("real-reference"), name = camera.photo;
    reference.hidden = !name;
    if (name) reference.href = "assets/Photos%20Ansal%20A%2060/" + encodeURIComponent(name);
    redraw();
  }
  function orbit(dx,dy) {
    // The displayed projection has +X on the right looking in from the street.
    yaw += camera.inside ? -dx : dx;
    pitch = Math.max(camera.inside ? -1.10 : -.32, Math.min(Math.PI/2-.0001, pitch+dy));
    redraw();
  }
  function magnify(value) {
    zoom = Math.max(.60, Math.min(camera.inside ? 1.7 : 4, zoom*value));
    redraw();
  }

  function currentOverrides() {
    if (!overrides.has(paletteSelect.value)) overrides.set(paletteSelect.value, {});
    return overrides.get(paletteSelect.value);
  }
  function updateAppearance() {
    const colors = finishes.palette(paletteSelect.value), edits = currentOverrides(), key = surfaceSelect.value;
    const value = edits[key] ?? {};
    color.value = value.color ?? colors[key] ?? RajSee.adv.surfaces.defaults[key].color;
    get("real-hex").textContent = color.value.toUpperCase();
    rough.value = value.rough ?? RajSee.adv.surfaces.defaults[key].rough;
    const preview = compare.checked;
    color.disabled = rough.disabled = get("real-clear").disabled = preview;
    appearance = { colors, overrides: preview ? {} : edits };
    redraw();
  }
  function edit(change) {
    const key = surfaceSelect.value, edits = currentOverrides();
    edits[key] = { ...edits[key], ...change };
    saveStudies();
    updateAppearance();
  }

  function setFloor() {
    const view = RajSee.controls.view;
    const { cameras, sectionAngles } = RajSee.adv.scene;
    const catalog = view === "villa" ? cameras : sectionAngles;
    cameraSelect.replaceChildren(...Object.entries(catalog).map(([key,{label}]) => new Option(label,key)));
    roomLabels.update(view);
    resetCamera();
  }

  function setup() {
    for (const [id, choice] of Object.entries(finishes.choices)) paletteSelect.add(new Option(choice.name, id));
    for (const [id, label] of Object.entries(RajSee.adv.surfaces.names)) surfaceSelect.add(new Option(label, id));
    restoreStudies();
    paletteSelect.value = "photo";
    qualitySelect.value = matchMedia("(min-width: 900px) and (pointer: fine)").matches ? "detail" : "balanced";
    updateAppearance();
    setFloor();
    floors.addEventListener("change",setFloor);
    boundary.addEventListener("change", () => { clearHint(); redraw(); });
    labels.addEventListener("change", () => { roomLabels.update(RajSee.controls.view); redraw(); });
    RajSee.bindOrbit(canvas, { orbit, magnify, reset: resetCamera });
    get("real-out").onclick = () => magnify(1/1.18);
    get("real-in").onclick = () => magnify(1.18);
    get("real-reset").onclick = resetCamera;
    cameraSelect.onchange = resetCamera;
    timeSelect.onchange = qualitySelect.onchange = details.onchange = redraw;
    paletteSelect.onchange = surfaceSelect.onchange = compare.onchange = updateAppearance;
    color.oninput = () => edit({ color: color.value });
    rough.oninput = () => edit({ rough: Number(rough.value) });
    get("real-clear").onclick = () => {
      delete currentOverrides()[surfaceSelect.value];
      saveStudies();
      updateAppearance();
    };
    new ResizeObserver(redraw).observe(canvas);
  }

  function initialize() {
    try {
      renderer = RajSee.adv.createRenderer(canvas, assets);
      status.hidden = true;
      if (!section.hidden) get("view-options").hidden = false;
      redraw();
    } catch (error) { fail(error); }
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    renderer = null;
    status.textContent = "Restoring graphics…";
    status.hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", initialize);

  button.onclick = () => {
    const opened = section.hidden;
    planning.hidden = opened;
    section.hidden = !opened;
    button.firstChild.data = opened ? "Planning view " : "Realistic view ";
    button.querySelector("span").textContent = opened ? "↙" : "↗";
    button.setAttribute("aria-expanded", String(opened));
    get("view-options").hidden = opened ? !renderer : get("model").hidden;
    clearHint();
    if (!opened) return;
    if (!loading) {
      loading = prepare().then(result => { assets = result; setup(); initialize(); }).catch(fail);
    } else redraw();
  };

  if (typeof ResizeObserver === "function") {
    button.hidden = false;
    button.setAttribute("aria-controls","realistic");
    button.setAttribute("aria-expanded","false");
  }
})();
