// Activate the optional renderer only after the user opens it.
(() => {
  const get = id => document.getElementById(id);
  const button = get("view-mode"), planning = get("planning"), section = get("realistic");
  const canvas = get("real-canvas"), status = get("real-status");
  const message = status.querySelector("[role=status]"), retry = get("real-retry");
  const cameraSelect = get("real-camera"), timeSelect = get("real-light"), qualitySelect = get("real-quality");
  const garden = get("real-garden"), season = get("season");
  const details = get("real-details");
  const scripts = ["math", "sun", "daylight", "sky", "scene", "mesh", "surfaces", "foliage", "gpu", "shaders", "render", "light-data"];
  const { floors, labels, boundary, variant, furnished, realistic } = RajSee.controls;
  const roomLabels = RajSee.roomLabels(get("real-labels"));
  let projection, selectSurface;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => projection?.pick(x,y), hit => {
    selectSurface(RajSee.adv.surfaces.pickMaterial(hit));
  });

  let loading, renderer, assets, appearance;
  let camera, cameraDistance, yaw, pitch, zoom;
  let cameraCatalog;
  const lastCamera = new Map();
  const redraw = RajSee.bindViewport(canvas, draw);

  const loadedScripts = new Set();
  function load(name) {
    if (loadedScripts.has(name)) return;
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "src/" + name + ".js";
      script.onload = () => { loadedScripts.add(name); resolve(); };
      script.onerror = () => { script.remove(); reject(Error("Could not load " + name + ".js.")); };
      document.head.append(script);
    });
  }
  async function prepare() {
    for (const name of scripts) await load("advanced/" + name);
    await load("viewer/finish-panel");
    const { width, height, faces, encoded, layout, paintRuns } = RajSee.adv.lightmap;
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const buffer = await new Response(stream).arrayBuffer();
    const lightBytes = width * height * 4;
    if (buffer.byteLength !== lightBytes + faces) throw Error("Invalid villa lightmap");
    let images;
    try {
      await load("advanced/texture-data");
      images = await Promise.all(RajSee.adv.textureMaps.flat().map(async url => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      }));
      const side = images[0]?.width;
      if (images.length !== 2 * RajSee.adv.surfaces.scanCount || !Number.isInteger(Math.log2(side))
        || !images.every(image => image.width === side && image.height === side)) throw Error("Invalid detail maps");
    } catch {
      images = undefined;
      details.checked = false;
      details.disabled = true;
    }
    return { width, height, layout, paintRuns, images, light: new Uint8Array(buffer,0,lightBytes), interior: new Uint8Array(buffer,lightBytes) };
  }

  const realControls = [...document.querySelectorAll("[data-real-controls]")];
  function syncControls() {
    const opened = !section.hidden;
    const ready = Boolean(renderer);
    for (const group of realControls) {
      group.inert = !ready;
      group.hidden = !opened || (group.id === "garden-option" && RajSee.controls.view !== "villa");
    }
    get("daylight-intro").hidden = opened;
    section.querySelector(".tools").inert = !ready;
    cameraSelect.disabled = !ready;
    get("view-options").hidden = opened ? !ready : get("model").hidden;
    get("real-reference").hidden = !opened || !ready || !camera?.photo;
  }
  function setReady(ready) {
    status.hidden = ready;
    syncControls();
  }

  function fail(error) {
    renderer?.dispose();
    renderer = null;
    projection = null;
    clearHint();
    roomLabels.update("villa");
    setReady(false);
    console.warn("Realistic viewer:", error.message);
    message.textContent = `Realistic view unavailable. ${error.message}`;
    retry.hidden = false;
  }
  function cameraPose(aspect) {
    const { eye, target, inside, exposure, roomGlass } = camera;
    const radius = (camera.fitDistance?.(aspect) ?? cameraDistance) / (inside ? 1 : zoom);
    // Enforce eye clearance at the current zoom and aspect, including after a resize.
    if (!inside) pitch = Math.max(pitch, Math.asin(Math.max(-1, Math.min(1, (.4 - target[1]) / radius))));
    const cp = Math.cos(pitch);
    const arm = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
    const origin = inside ? eye : target;
    const point = origin.map((value, axis) => value + arm[axis] * radius);
    let fov = camera.fov;
    if (!camera.fitDistance) {
      const minField = 2 * Math.atan((inside ? .61 : .43) / aspect);
      fov = Math.max(fov ?? (inside ? .98 : .73), minField) / (inside ? zoom : 1);
    }
    return { eye: inside ? eye : point, target: inside ? point : target, inside, exposure, roomGlass, fov: Math.min(1.56, fov) };
  }

  function draw(width, height, study = variant.value, pose) {
    if (!renderer) return;
    try {
      projection = renderer.draw({
        view: RajSee.controls.view, boundary: boundary.checked,
        variant: study, furnished: furnished.checked, dayOfYear: Number(season.value),
        camera: pose ?? cameraPose(width / height),
        slot: Number(timeSelect.value), quality: qualitySelect.value, appearance,
        details: details.checked, lawn: garden.value === "grass",
        floorMirror: camera.floorMirror === true,
      });
      if (projection) roomLabels.draw(projection.project, width, height);
    } catch (error) { fail(error); }
  }
  RajSee.captureView = (study, matchPhoto = false) => {
    if (!renderer || section.hidden || !canvas.clientWidth) return;
    const style = canvas.style.cssText;
    const fit = matchPhoto && camera.fit;
    try {
      if (fit) Object.assign(canvas.style, { width: fit[0]+"px", height: fit[1]+"px", maxWidth:"none", maxHeight:"none" });
      draw(canvas.clientWidth, canvas.clientHeight, study, fit ? { ...camera, ...camera.photoPose } : undefined);
      if (projection) return canvas.toDataURL("image/png");
    } finally {
      canvas.style.cssText = style;
      redraw();
    }
  };
  function saveImage() {
    const note = get("image-status");
    const light = timeSelect.value === "-1" ? "neutral" : "time-" + timeSelect.value.replace(".", "-");
    const nameParts = ["RajSee", variant.value, RajSee.controls.view, cameraSelect.value, get("finish").value, "day-" + season.value, light];
    if (furnished.checked) nameParts.push("furnished");
    if (RajSee.controls.view === "villa") nameParts.push(garden.value);
    const filename = nameParts.join("-");
    // Capture in the same task as the draw, before WebGL releases its drawing buffer.
    draw(canvas.clientWidth, canvas.clientHeight);
    if (!projection) return;
    canvas.toBlob(blob => {
      note.hidden = false;
      if (!blob) { note.textContent = "Could not create the image. Try again."; return; }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
      note.textContent = "Prepared " + link.download;
    }, "image/png");
  }
  function resetCamera() {
    clearHint();
    const from = camera.inside ? camera.eye : camera.target;
    const to = camera.inside ? camera.target : camera.eye;
    const [x,y,z] = to.map((v,i) => v-from[i]);
    cameraDistance = Math.hypot(x, y, z);
    yaw = Math.atan2(x,z);
    pitch = Math.atan2(y,Math.hypot(x,z));
    zoom = 1;
    redraw();
  }
  function selectCamera() {
    const view = RajSee.controls.view, key = cameraSelect.value;
    const { cameras, sectionCamera } = RajSee.adv.scene;
    camera = view === "villa" ? cameras[key] : sectionCamera(key, view);
    get("real-caption").textContent = camera.inside ? "Drag to look around" : "Drag to orbit";
    const reference = get("real-reference"), name = camera.photo;
    if (name) reference.href = "assets/Photos%20Ansal%20A%2060/" + encodeURIComponent(name);
    else reference.removeAttribute("href");
    syncControls();
    resetCamera();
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

  function fillCameraOptions(catalog, wholeVilla) {
    const primary = wholeVilla ? ["front", "street", "entry", "court", "hall", "rear"] : ["axon", "plan"];
    const remaining = Object.keys(catalog).filter(key => !primary.includes(key));
    const outdoorCloseups = new Set(["facade", "garden", "lawn", "terrace", "service"]);
    const outdoor = key => !catalog[key].inside || outdoorCloseups.has(key);
    const groups = wholeVilla ? [
      ["Main views", primary],
      ["Exterior and photo views", remaining.filter(outdoor)],
      ["Rooms and details", remaining.filter(key => !outdoor(key))]
    ] : [["Main views", primary], ["Other angles", remaining]];
    cameraSelect.replaceChildren();
    for (const [label, keys] of groups) {
      const group = document.createElement("optgroup");
      group.label = label;
      for (const key of keys) {
        if (catalog[key]) group.append(new Option(catalog[key].label, key));
      }
      if (group.children.length) cameraSelect.append(group);
    }
  }

  function setFloor() {
    const view = RajSee.controls.view;
    const { cameras, sectionAngles } = RajSee.adv.scene;
    const wholeVilla = view === "villa";
    const catalog = wholeVilla ? cameras : sectionAngles;
    if (catalog !== cameraCatalog) {
      if (cameraCatalog) lastCamera.set(cameraCatalog, cameraSelect.value);
      cameraCatalog = catalog;
      fillCameraOptions(catalog, wholeVilla);
      if (lastCamera.has(catalog)) cameraSelect.value = lastCamera.get(catalog);
    }
    roomLabels.update(view);
    selectCamera();
  }

  function setup() {
    selectSurface ??= RajSee.finishPanel(value => { appearance = value; redraw(); });
    realistic.applyCamera = () => {
      const key = realistic.camera;
      if (key && [...cameraSelect.options].some(option => option.value === key)) {
        cameraSelect.value = key;
        selectCamera();
      }
      delete realistic.camera;
    };
    setFloor();
    realistic.applyCamera();
    floors.addEventListener("change",setFloor);
    for (const field of [boundary, variant, furnished, season, garden]) {
      field.addEventListener("change", () => { clearHint(); redraw(); });
    }
    labels.addEventListener("change", () => { roomLabels.update(RajSee.controls.view); redraw(); });
    RajSee.bindOrbit(canvas, { orbit, magnify, reset: resetCamera });
    get("real-out").onclick = () => magnify(1/1.18);
    get("real-in").onclick = () => magnify(1.18);
    get("real-reset").onclick = resetCamera;
    get("real-image").onclick = saveImage;
    cameraSelect.onchange = selectCamera;
    timeSelect.onchange = qualitySelect.onchange = details.onchange = redraw;
  }

  function initialize() {
    try {
      renderer = RajSee.adv.createRenderer(canvas, assets);
      roomLabels.update(RajSee.controls.view);
      retry.hidden = true;
      setReady(true);
      redraw();
    } catch (error) { fail(error); }
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    projection = null;
    clearHint();
    renderer = null;
    retry.hidden = true;
    message.textContent = "Restoring graphics…";
    setReady(false);
  });
  canvas.addEventListener("webglcontextrestored", () => { if (assets) initialize(); });

  async function loadRenderer() {
    retry.hidden = true;
    message.textContent = "Loading realistic view…";
    try {
      // Check the actual canvas before reading or decompressing the large local assets.
      if (!canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false })) throw Error("WebGL2 is unavailable.");
      if (!assets) {
        const prepared = await prepare();
        setup();
        assets = prepared;
      }
      initialize();
    } catch (error) { fail(error); }
  }
  function openRenderer() {
    if (renderer) return redraw();
    loading ??= loadRenderer().finally(() => { loading = null; });
    return loading;
  }
  retry.onclick = openRenderer;

  function showMode(opened) {
    planning.hidden = opened;
    section.hidden = !opened;
    for (const control of document.querySelectorAll("[data-webgl]")) control.hidden = opened || get("model").hidden;
    cameraSelect.hidden = !opened;
    button.setAttribute("aria-pressed", String(opened));
    get("planning-mode").setAttribute("aria-pressed", String(!opened));
    syncControls();
    clearHint();
    if (opened) return openRenderer();
  }
  realistic.open = () => showMode(true);
  get("planning-mode").onclick = () => showMode(false);
  get("daylight-real").onclick = button.onclick = realistic.open;

  if (typeof ResizeObserver === "function" && typeof WebGL2RenderingContext === "function" && typeof DecompressionStream === "function") {
    button.hidden = false;
  } else {
    get("daylight-real").disabled = true;
  }
})();
