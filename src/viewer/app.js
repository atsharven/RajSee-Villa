(() => {
  const { model, data, finishes, createRenderer, viewParts } = RajSee;
  const get = id => document.getElementById(id);
  const canvas = get("model");
  const angle = get("angle");
  const finish = get("finish");
  const boundary = get("boundary");
  const labels = get("labels");
  const roomLayer = get("room-labels");
  const fallback = get("fallback");
  const viewButtons = [...document.querySelectorAll("[data-view]")];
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
  let frame = 0, roomLabels = [];

  function redraw() {
    if (!frame && renderer) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    const projection = renderer?.draw(yaw, pitch, zoom, fitAngle);
    if (!projection) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const sizes = roomLabels.map(({ element }) => [element.offsetWidth / 2, element.offsetHeight / 2]);
    get("scale-line").style.width = 2 * projection.scale + "px";
    const placed = [];
    for (const [i, { element, point }] of roomLabels.entries()) {
      const [x, y] = projection.project(point);
      const [w, h] = sizes[i];
      const fits = x-w >= 0 && x+w < width && y-h >= 0 && y+h < height;
      const clear = placed.every(box => Math.abs(x-box.x) > w+box.w+2 || Math.abs(y-box.y) > h+box.h+2);
      element.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
      element.style.visibility = fits && clear ? "visible" : "hidden";
      if (fits && clear) placed.push({ x, y, w, h });
    }
  }

  function updateLabels() {
    const locations = renderer && labels.checked ? (model.labels[view] ?? []) : [];
    roomLabels = locations.map(([name, x, z]) => {
      const element = document.createElement("span");
      element.className = "room";
      element.textContent = name;
      return { element, point: [x, data.labelHeights[view], z] };
    });
    roomLayer.replaceChildren(...roomLabels.map(label => label.element));
    redraw();
  }

  function updateScene() {
    if (renderer) {
      renderer.setParts(viewParts(model.parts, view, boundary.checked));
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
      updateScene();
    }
    redraw();
  }

  function selectView(next) {
    view = next;
    const whole = view === "villa";
    for (const button of viewButtons) button.setAttribute("aria-pressed", String(button.dataset.view === view));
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

  const pointers = new Map();
  function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || pointers.size === 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  canvas.addEventListener("pointermove", event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const before = pointers.size === 2 ? distance() : 0;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (before > 1) magnify(distance() / before);
    else if (pointers.size === 1) orbit((event.clientX-previous.x)*0.009, (event.clientY-previous.y)*0.007);
  });
  canvas.addEventListener("lostpointercapture", event => pointers.delete(event.pointerId));
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    magnify(Math.exp(-Math.sign(event.deltaY) * 0.1));
  }, { passive: false });
  const keys = {
    ArrowLeft: () => orbit(-0.12, 0), ArrowRight: () => orbit(0.12, 0),
    ArrowUp: () => orbit(0, 0.09), ArrowDown: () => orbit(0, -0.09),
    "+": () => magnify(1.2), "=": () => magnify(1.2), "-": () => magnify(1 / 1.2),
    Home: () => preset("axon", true)
  };
  canvas.addEventListener("keydown", event => {
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    keys[event.key]();
  });

  for (const button of viewButtons) button.onclick = () => selectView(button.dataset.view);
  get("in").onclick = () => magnify(1.2);
  get("out").onclick = () => magnify(1 / 1.2);
  get("reset").onclick = () => preset("axon", true);
  angle.onchange = () => preset(angle.value);
  finish.onchange = updateFinish;
  boundary.onchange = updateScene;
  labels.onchange = updateLabels;

  function syncRenderer() {
    canvas.hidden = !renderer;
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
