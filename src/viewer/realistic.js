// Load WebGL2 resources only when Realistic is first requested.
(() => {
  const { controls } = RajSee;
  const { get, floors, labels, boundary } = controls;
  const section = get("realistic");
  const canvas = get("real-canvas"), status = get("real-status");
  const message = status.querySelector("[role=status]"), retry = get("real-retry");
  const cameraSelect = get("real-camera"), timeSelect = get("real-light"), qualitySelect = get("real-quality");
  const garden = get("real-garden"), season = get("season");
  const details = get("real-details");
  const scripts = ["math", "sun", "daylight", "sky", "scene", "mesh", "surfaces", "foliage", "gpu", "shaders", "render", "light-data"];
  const roomLabels = RajSee.roomLabels(get("real-labels"));
  let projection, loading, renderer, assets;
  let camera, cameraDistance, yaw, pitch, zoom, focus;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => projection?.pick(x,y));
  const lastCamera = new Map();
  let cameraCatalog;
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

  function setReady(ready) {
    status.hidden = ready;
    controls.register(canvas, ready && navigation);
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
  // Limit the starting field before applying zoom, even on portrait screens.
  function indoorField(aspect) {
    return Math.min(1.56, Math.max(camera.fov ?? .98, 2 * Math.atan(.61 / aspect)));
  }
  function cameraPose(aspect) {
    const { eye, inside, exposure, roomGlass } = camera;
    let radius = cameraDistance;
    let fov = camera.fov ?? (inside ? .98 : .73);
    if (inside) {
      fov = indoorField(aspect) / zoom;
    } else {
      if (camera.fitDistance) {
        // Keep the closest cut edge clear of the camera bar.
        const usableHeight = Math.max(.6, 1 - 142 / canvas.clientHeight);
        radius = camera.fitDistance(aspect / usableHeight) / usableHeight;
      } else {
        radius *= Math.max(1, .43 / (aspect * Math.tan(fov / 2)));
      }
      radius /= zoom;
      const clearance = Math.max(-1, Math.min(1, (.4 - focus[1]) / radius));
      pitch = Math.max(pitch, Math.asin(clearance));
    }
    const cp = Math.cos(pitch);
    const arm = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
    const origin = inside ? eye : focus;
    const point = origin.map((value, axis) => value + arm[axis] * radius);
    return { eye: inside ? eye : point, target: inside ? point : focus, inside, exposure, roomGlass, fov: Math.min(1.9, fov) };
  }

  function draw(width, height, match) {
    if (!renderer) return;
    try {
      projection = renderer.draw({
        view: controls.view, boundary: boundary.checked, dayOfYear: Number(season.value),
        camera: match ? { ...match, ...match.photoPose } : cameraPose(width / height),
        slot: Number(timeSelect.value), quality: qualitySelect.value,
        details: details.checked, lawn: garden.value === "grass",
        floorMirror: (match ?? camera).floorMirror === true
      });
      if (projection && !match) roomLabels.draw(projection.project, width, height);
    } catch (error) { fail(error); }
  }

  RajSee.captureMatch = match => {
    if (!renderer || section.hidden || !canvas.clientWidth) return;
    const style = canvas.style.cssText;
    try {
      Object.assign(canvas.style, { width: match.fit[0]+"px", height: match.fit[1]+"px" });
      draw(canvas.clientWidth, canvas.clientHeight, match);
      if (projection) return canvas.toDataURL("image/png");
    } finally {
      canvas.style.cssText = style;
      redraw();
    }
  };

  function resetCamera() {
    clearHint();
    const from = camera.inside ? camera.eye : camera.target;
    const to = camera.inside ? camera.target : camera.eye;
    const [x,y,z] = to.map((v,i) => v-from[i]);
    cameraDistance = Math.hypot(x, y, z);
    yaw = Math.atan2(x,z);
    pitch = Math.atan2(y,Math.hypot(x,z));
    focus = camera.target.slice();
    zoom = 1;
    redraw();
  }
  function selectCamera() {
    const view = controls.view, key = cameraSelect.value;
    const { cameras, sectionCamera } = RajSee.adv.scene;
    camera = view === "villa" ? cameras[key] : sectionCamera(key, view);
    resetCamera();
  }

  const navigation = {
    draw,
    reset: resetCamera,
    orbit(dx, dy) {
      const speed = camera.inside ? 1 / zoom : 1;
      yaw += camera.inside ? -dx * speed : dx;
      pitch = Math.max(camera.inside ? -1.10 : -.32, Math.min(Math.PI/2-.0001, pitch + dy * speed));
      redraw();
    },
    magnify(value) {
      const minZoom = camera.inside ? indoorField(canvas.clientWidth / canvas.clientHeight) / 1.9 : .6;
      zoom = Math.max(minZoom, Math.min(camera.inside ? 2.5 : 4, zoom * value));
      redraw();
    },
    pan(dx, dy) {
      if (camera.inside) return;
      const pose = cameraPose(canvas.clientWidth / canvas.clientHeight);
      const m = RajSee.adv.math;
      const forward = m.norm(m.sub(focus, pose.eye));
      const left = m.norm(m.cross(forward, [0,1,0])), up = m.cross(left,forward);
      const scale = 2 * Math.hypot(...m.sub(focus, pose.eye)) * Math.tan(pose.fov / 2) / canvas.clientHeight;
      focus = focus.map((v,i) => v + (dx * left[i] + dy * up[i]) * scale);
      focus[1] = Math.max(0, focus[1]);
      redraw();
    }
  };

  function fillCameraOptions(catalog, wholeVilla) {
    cameraSelect.replaceChildren();
    if (!wholeVilla) {
      for (const [key, preset] of Object.entries(catalog)) cameraSelect.add(new Option(preset.label, key));
      return;
    }
    const groups = {
      "Exterior": ["front", "street", "roadMatch", "garden", "facade", "entry", "neighbour", "side", "court", "rear", "rearStreet", "service", "roof"],
      "Ground floor": ["hall", "lounge", "kitchen", "bedroom1", "wc1", "bedroom2"],
      "First floor": ["landing", "master", "balcony", "bath", "bedroom3", "terrace", "edge", "lawn"]
    };
    for (const [label, keys] of Object.entries(groups)) {
      const group = document.createElement("optgroup");
      group.label = label;
      for (const key of keys) group.append(new Option(catalog[key].label, key));
      cameraSelect.append(group);
    }
  }

  function setFloor() {
    const view = controls.view;
    const { cameras, sectionAngles } = RajSee.adv.scene;
    const wholeVilla = view === "villa";
    const catalog = wholeVilla ? cameras : sectionAngles;
    if (catalog !== cameraCatalog) {
      if (cameraCatalog) lastCamera.set(cameraCatalog, cameraSelect.value);
      cameraCatalog = catalog;
      fillCameraOptions(catalog, wholeVilla);
      if (lastCamera.has(catalog)) cameraSelect.value = lastCamera.get(catalog);
      else if (!wholeVilla && matchMedia("(orientation: portrait)").matches) cameraSelect.value = "plan";
    }
    roomLabels.update(view);
    selectCamera();
  }

  function setup() {
    setFloor();
    floors.addEventListener("change", setFloor);
    for (const field of [boundary, season, garden, timeSelect, qualitySelect, details]) {
      field.addEventListener("change", redraw);
    }
    labels.addEventListener("change", () => { roomLabels.update(controls.view); redraw(); });
    RajSee.bindOrbit(canvas, navigation);
    cameraSelect.onchange = selectCamera;
  }

  function initialize() {
    try {
      renderer = RajSee.adv.createRenderer(canvas, assets);
      roomLabels.update(controls.view);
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

  RajSee.openRealistic = openRenderer;
  get("view-mode").hidden = !(window.ResizeObserver && window.WebGL2RenderingContext && window.DecompressionStream);
})();
