(() => {
  const { model, data, finishes, createRenderer, viewParts } = RajSee;
  const get = id => document.getElementById(id);
  const canvas = get("model");
  const angle = get("angle");
  const finish = get("finish");
  const { boundary, labels, floors } = RajSee.controls;
  const roomLabels = RajSee.roomLabels(get("room-labels"));
  const fallback = get("fallback");
  const webglControls = document.querySelectorAll("[data-webgl]");
  for (const [id, choice] of Object.entries(finishes.choices)) finish.add(new Option(choice.name, id));

  const angles = {
    axon: [0.79, 0.5],
    plan: [0, Math.PI / 2],
    front: [0, 0.1],
    court: [Math.PI / 2, 0.14],
    rear: [Math.PI, 0.14],
    neighbour: [-Math.PI / 2, 0.14]
  };
  let view = "villa";
  let yaw, pitch, fitAngle, zoom, renderer;
  let frame = 0, projection, pick;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => projection && pick?.(...projection.ray(x,y)));

  function redraw() {
    if (!frame && renderer) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    projection = renderer?.draw(yaw, pitch, zoom, fitAngle);
    if (!projection) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    get("scale-line").style.width = 2 * projection.scale + "px";
    roomLabels.draw(projection.project,width,height);
  }

  function updateLabels() {
    roomLabels.update(view);
    redraw();
  }

  function updateScene() {
    if (renderer) {
      const parts = viewParts(model.parts, view, boundary.checked);
      renderer.setParts(parts);
      pick = RajSee.makePicker(parts.map(part => ({part})));
      clearHint();
    } else {
      const image = fallback.querySelector("img");
      image.src = view === "villa" ? "assets/existing-floor-cutaways.png" : "assets/plan-" + view + ".png";
      image.alt = view === "villa" ? "Ground and first floor cutaways" : "Original " + view + " drawing";
      image.hidden = false;
      fallback.querySelector("p").textContent = "Showing the static drawing. Interactive viewing needs WebGL.";
    }
    redraw();
  }

  function preset(name, reset = false) {
    const floorCut = view === "ground" || view === "first";
    fitAngle = name === "axon" && floorCut
      ? (canvas.clientWidth < 560 ? [0.22, 1.13] : [1.11, 0.99])
      : angles[name];
    [yaw, pitch] = fitAngle;
    angle.value = name;
    if (reset) zoom = 1;
    if (view === "villa" && name === "neighbour" && boundary.checked) {
      boundary.checked = false;
      boundary.dispatchEvent(new Event("change"));
    }
    redraw();
  }

  function selectView(next) {
    view = next;
    const whole = view === "villa";
    const { ground, first, roof } = model.levels;
    const value = model.levels[view];
    get("datum-label").textContent = whole ? "Floor levels" : "Model level";
    get("datum").textContent = whole
      ? [ground, first.toFixed(2), roof.toFixed(2)].join(" / ") + " m"
      : (value > 0 ? "+" : "") + value.toFixed(2) + " m";
    get("boundary-option").hidden = !whole;
    get("labels-option").hidden = whole;
    preset("axon", true);
    updateLabels();
    updateScene();
  }

  function updateFinish() {
    renderer?.setPalette(finishes.palette(finish.value));
    redraw();
  }

  function orbit(dx, dy) {
    yaw += dx;
    pitch = Math.min(Math.PI / 2, Math.max(0.035, pitch + dy));
    angle.value = "custom";
    redraw();
  }

  function magnify(factor) {
    zoom = Math.max(0.62, Math.min(4, zoom * factor));
    redraw();
  }

  RajSee.bindOrbit(canvas, { orbit, magnify, reset: () => preset("axon", true) });

  floors.addEventListener("change", () => selectView(RajSee.controls.view));
  get("in").onclick = () => magnify(1.2);
  get("out").onclick = () => magnify(1 / 1.2);
  get("reset").onclick = () => preset("axon", true);
  angle.onchange = () => preset(angle.value);
  finish.onchange = updateFinish;
  boundary.addEventListener("change", updateScene);
  labels.addEventListener("change", updateLabels);

  function syncRenderer() {
    canvas.hidden = !renderer;
    if (!get("planning").hidden) get("view-options").hidden = !renderer;
    fallback.hidden = Boolean(renderer);
    for (const control of webglControls) control.hidden = !renderer;
    updateFinish();
    if (!fitAngle) selectView(view);
    else {
      updateLabels();
      updateScene();
    }
  }

  function initialize() {
    try {
      renderer = createRenderer(canvas);
    } catch (error) {
      console.error(error);
      renderer = null;
    }
    syncRenderer();
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    renderer = null;
    syncRenderer();
  });
  canvas.addEventListener("webglcontextrestored", initialize);
  new ResizeObserver(redraw).observe(canvas);
  initialize();
})();
