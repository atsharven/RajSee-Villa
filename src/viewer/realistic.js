// Activate the optional renderer only after the user opens it.
(() => {
  const get = id => document.getElementById(id);
  const button = get("view-mode"), planning = get("planning"), section = get("realistic");
  const canvas = get("real-canvas"), status = get("real-status");
  const message = status.querySelector("[role=status]"), retry = get("real-retry");
  const comparison = get("photo-comparison"), photo = get("site-photo");
  const cameraSelect = get("real-camera"), timeSelect = get("real-light"), qualitySelect = get("real-quality");
  const details = get("real-details");
  const scripts = ["math", "sun", "sky", "scene", "mesh", "surfaces", "foliage", "gpu", "shaders", "render", "light-data"];
  const { floors, labels, boundary } = RajSee.controls;
  const roomLabels = RajSee.roomLabels(get("real-labels"));
  let projection, selectSurface;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => projection?.pick(x,y), hit => {
    selectSurface(RajSee.adv.surfaces.pickMaterial(hit));
  });

  let loading, renderer, assets, frame = 0, appearance;
  let camera, cameraDistance, yaw, pitch, zoom;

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
    const { size, faces, encoded } = RajSee.adv.lightmap;
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const buffer = await new Response(stream).arrayBuffer();
    const lightBytes = size * size * 4;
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
    return { size, layout: RajSee.adv.lightmap.layout, paintRuns: RajSee.adv.lightmap.paintRuns, images, light: new Uint8Array(buffer,0,lightBytes), interior: new Uint8Array(buffer,lightBytes) };
  }

  const realControls = section.querySelectorAll("[inert]");
  function setReady(ready) {
    for (const group of realControls) group.inert = !ready;
    status.hidden = ready;
    if (!section.hidden) get("view-options").hidden = !ready;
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
    comparison.hidden = !name;
    if (name) reference.href = "assets/Photos%20Ansal%20A%2060/" + encodeURIComponent(name);
    syncPhoto();
    redraw();
  }
  function syncPhoto() {
    if (!comparison.open || comparison.hidden) { photo.removeAttribute("src"); return; }
    photo.alt = camera.label + " at Ansal A-60";
    photo.src = get("real-reference").href;
  }
  comparison.ontoggle = syncPhoto;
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

  function setFloor() {
    const view = RajSee.controls.view;
    const { cameras, sectionAngles } = RajSee.adv.scene;
    const catalog = view === "villa" ? cameras : sectionAngles;
    cameraSelect.replaceChildren(...Object.entries(catalog).map(([key,{label}]) => new Option(label,key)));
    roomLabels.update(view);
    resetCamera();
  }

  function setup() {
    selectSurface = RajSee.finishPanel(value => { appearance = value; redraw(); });
    qualitySelect.value = matchMedia("(min-width: 900px) and (pointer: fine)").matches ? "detail" : "balanced";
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
    new ResizeObserver(redraw).observe(canvas);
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

  async function openRenderer() {
    if (renderer) return redraw();
    if (loading) return;
    loading = true;
    retry.hidden = true;
    message.textContent = "Loading realistic view…";
    try {
      // Check the actual canvas before reading or decompressing the large local assets.
      if (!canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false })) throw Error("WebGL2 is unavailable.");
      if (!assets) {
        assets = await prepare();
        setup();
      }
      initialize();
    } catch (error) { fail(error); }
    finally { loading = false; }
  }
  retry.onclick = openRenderer;

  button.onclick = () => {
    const opened = section.hidden;
    planning.hidden = opened;
    section.hidden = !opened;
    button.firstChild.data = opened ? "Planning view " : "Realistic view ";
    button.querySelector("span").textContent = opened ? "↙" : "↗";
    button.setAttribute("aria-expanded", String(opened));
    get("view-options").hidden = opened ? !renderer : get("model").hidden;
    clearHint();
    if (opened) openRenderer();
  };

  if (typeof ResizeObserver === "function" && typeof WebGL2RenderingContext === "function" && typeof DecompressionStream === "function") {
    button.hidden = false;
    button.setAttribute("aria-controls","realistic");
    button.setAttribute("aria-expanded","false");
  }
})();
