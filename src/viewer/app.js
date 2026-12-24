(() => {
  const { model, createRenderer, viewParts, controls } = RajSee;
  const { get, boundary, labels, floors } = controls;
  const canvas = get("model"), angle = get("angle"), fallback = get("fallback");
  const roomLabels = RajSee.roomLabels(get("room-labels"));
  const compact = matchMedia("(max-width: 600px)");
  const angles = {
    axon: [0.79, 0.5],
    plan: [0, Math.PI / 2],
    front: [0, 0.1],
    court: [Math.PI / 2, 0.14],
    rear: [Math.PI, 0.14],
    neighbour: [-Math.PI / 2, 0.14]
  };
  let sceneDirty = true;
  let yaw, pitch, fitAngle, zoom, renderer;
  let projection, parts, pick, panX = 0, panY = 0;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => {
    if (!projection) return;
    pick ??= RajSee.makePicker(parts.map(part => ({ part })));
    return pick(...projection.ray(x,y));
  });
  const redraw = RajSee.bindViewport(canvas, draw);

  function draw(width, height) {
    if (!renderer) return;
    if (sceneDirty) {
      parts = viewParts(model.parts, controls.view, boundary.checked);
      renderer.setParts(parts);
      pick = null;
      sceneDirty = false;
    }
    projection = renderer.draw(yaw, pitch, zoom, fitAngle, panX, panY);
    if (!projection) return;
    get("scale-line").style.width = 2 * projection.scale + "px";
    const reserved = RajSee.drawMeasures?.(projection.project, controls.view);
    roomLabels.draw(projection.project,width,height,reserved);
  }

  function updateLabels() {
    roomLabels.update(controls.view);
    redraw();
  }

  function updateScene() {
    sceneDirty = true;
    projection = null;
    clearHint();
    if (!renderer) {
      const { view } = controls;
      const image = fallback.querySelector("img");
      image.src = view === "villa" ? "assets/existing-floor-cutaways.png" : "assets/plan-" + view + ".png";
      image.alt = view === "villa" ? "Ground and first floor cutaways" : "Original " + view + " drawing";
      image.hidden = false;
      fallback.querySelector("p").textContent = "Showing the static drawing. Interactive viewing needs WebGL.";
    }
    redraw();
  }

  function preset(name) {
    const { view } = controls;
    const floorCut = view === "ground" || view === "first";
    fitAngle = angles[name];
    if (name === "axon") {
      if (floorCut) fitAngle = compact.matches ? [0.22, 1.13] : [1.11, 0.99];
      else if (compact.matches) fitAngle = [.47, .79];
    }
    [yaw, pitch] = fitAngle;
    angle.value = name;
    zoom = 1;
    panX = panY = 0;
    clearHint();
    redraw();
  }

  function selectView() {
    preset("axon");
    updateLabels();
    updateScene();
  }

  const navigation = {
    draw,
    orbit(dx, dy) {
      yaw += dx;
      pitch = Math.min(Math.PI / 2, Math.max(0.035, pitch + dy));
      redraw();
    },
    pan(dx, dy) {
      panX += dx;
      panY += dy;
      redraw();
    },
    magnify(factor) {
      zoom = Math.max(0.62, Math.min(4, zoom * factor));
      redraw();
    },
    reset: () => preset(angle.value)
  };
  RajSee.bindOrbit(canvas, navigation);
  floors.addEventListener("change", selectView);
  angle.onchange = () => preset(angle.value);
  compact.addEventListener("change", () => {
    if (angle.value === "axon") preset("axon");
  });
  get("measure").onchange = redraw;
  boundary.addEventListener("change", updateScene);
  labels.addEventListener("change", updateLabels);

  function syncRenderer() {
    canvas.hidden = !renderer;
    fallback.hidden = Boolean(renderer);
    controls.register(canvas, renderer && navigation);
    selectView();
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
  initialize();
})();
