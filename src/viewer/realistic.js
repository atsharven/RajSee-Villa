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
  const overrides = Object.fromEntries(Object.keys(finishes.choices).map(id => [id, {}]));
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
      for (const [preset, edits] of Object.entries(overrides)) {
        for (const key of Object.keys(RajSee.adv.surfaces.names)) {
          const value = saved?.[preset]?.[key];
          if (!value || typeof value !== "object") continue;
          const { color, rough } = value;
          const valid = {};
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
    try {
      localStorage.setItem(storageKey, JSON.stringify(overrides));
      get("real-save").hidden = false;
    } catch {
      get("real-save").hidden = true;
    }
  }
  let loading, renderer, assets, frame = 0, appearance;
  let camera, cameraDistance, yaw, pitch, zoom;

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
    projection = null;
    clearHint();
    if (!section.hidden) get("view-options").hidden = true;
    console.warn("Realistic viewer:", error.message);
    status.textContent = "Realistic view is unavailable here. Return to the Planning view to explore the model.";
    status.hidden = false;
  }
  function cameraPose(aspect) {
    const { eye, target, inside, exposure } = camera;
    const cp = Math.cos(pitch);
    const arm = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
    const origin = inside ? eye : target;
    const radius = (camera.fitDistance?.(aspect) ?? cameraDistance) / (inside ? 1 : zoom);
    const point = origin.map((value, axis) => value + arm[axis] * radius);
    let fov = camera.fov;
    if (!camera.fitDistance) {
      const minField = 2 * Math.atan((inside ? .61 : .43) / aspect);
      fov = Math.max(fov ?? (inside ? .98 : .73), minField) / (inside ? zoom : 1);
    }
    return { eye: inside ? eye : point, target: inside ? point : target, inside, exposure, fov: Math.min(1.56, fov) };
  }

  function redraw() {
    if (section.hidden || !renderer || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (section.hidden || !renderer) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      try {
        projection = renderer.draw({
          view: RajSee.controls.view, boundary: boundary.checked,
          camera: cameraPose(width / height),
          slot: Number(timeSelect.value), quality: qualitySelect.value, appearance,
          details: details.checked,
          floorMirror: camera.floorMirror === true,
        });
        if (projection) roomLabels.draw(projection.project, width, height);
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
    cameraDistance = Math.hypot(x, y, z);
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

  function updateAppearance() {
    const colors = finishes.palette(paletteSelect.value);
    const edits = overrides[paletteSelect.value], key = surfaceSelect.value;
    const activeEdits = compare.checked ? {} : edits;
    const value = RajSee.adv.surfaces.resolve(key, colors, activeEdits);
    color.value = value.color;
    get("real-hex").textContent = color.value.toUpperCase();
    rough.value = value.rough;
    color.disabled = rough.disabled = get("real-clear").disabled = compare.checked;
    appearance = { colors, overrides: activeEdits };
    redraw();
  }
  function edit(change) {
    const key = surfaceSelect.value, edits = overrides[paletteSelect.value];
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
      delete overrides[paletteSelect.value][surfaceSelect.value];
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
    projection = null;
    clearHint();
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
