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
  const references = {
    front: "IMG20261103114234.jpg", court: "Iphone Wide Side Porch.jpeg",
    terrace: "IMG20261103115018.jpg",
    hall: "IMG20261026164257.jpg", kitchen: "IMG-20260226-WA0079.jpg",
    rear: "Iphone Wide Back left.jpeg",
  };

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
      const point = origin.map((x,i) => x + arm[i]*distance/(inside ? 1 : zoom));
      const aspect = canvas.clientWidth / Math.max(1,canvas.clientHeight);
      const field = Math.max(camera.fov ?? (inside ? 0.98 : 0.73), 2*Math.atan((inside ? .61 : .43)/aspect)) / (inside ? zoom : 1);
      try {
        renderer.draw({
          camera: { eye: inside ? eye : point, target: inside ? point : target, inside, exposure: camera.exposure, fov: Math.min(1.56,field) },
          slot: Number(timeSelect.value), quality: qualitySelect.value, appearance,
          details: details.checked,
        });
      } catch (error) { fail(error); }
    });
  }
  function resetCamera() {
    camera = RajSee.adv.scene.cameras[cameraSelect.value];
    const from = camera.inside ? camera.eye : camera.target;
    const to = camera.inside ? camera.target : camera.eye;
    const [x,y,z] = to.map((v,i) => v-from[i]);
    yaw = Math.atan2(x,z);
    pitch = Math.atan2(y,Math.hypot(x,z));
    zoom = 1;
    get("real-caption").textContent = camera.inside ? "Drag to look around" : "Drag to orbit";
    const reference = get("real-reference"), name = references[cameraSelect.value];
    reference.hidden = !name;
    if (name) reference.href = "assets/Photos%20Ansal%20A%2060/" + encodeURIComponent(name);
    redraw();
  }
  function orbit(dx,dy) {
    yaw += camera.inside ? dx : -dx;
    pitch = Math.max(camera.inside ? -1.10 : .03, Math.min(1.45, pitch+dy));
    redraw();
  }
  function magnify(value) {
    zoom = Math.max(.60, Math.min(camera.inside ? 1.7 : 1.65, zoom*value));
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

  function setup() {
    for (const [id, choice] of Object.entries(finishes.choices)) paletteSelect.add(new Option(choice.name, id));
    for (const [id, label] of Object.entries(RajSee.adv.surfaces.names)) surfaceSelect.add(new Option(label, id));
    restoreStudies();
    paletteSelect.value = "photo";
    qualitySelect.value = matchMedia("(min-width: 900px) and (pointer: fine)").matches ? "detail" : "balanced";
    updateAppearance();
    resetCamera();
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
