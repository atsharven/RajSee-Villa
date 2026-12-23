(() => {
  const { model, finishes, createRenderer, viewParts, controls } = RajSee;
  const get = id => document.getElementById(id);
  const canvas = get("model");
  const angle = get("angle");
  const finish = get("finish");
  const { boundary, labels, floors, variant, furnished } = controls;
  const scaleLine = get("scale-line");
  const roomLabels = RajSee.roomLabels(get("room-labels"));
  const fallback = get("fallback");
  const webglControls = document.querySelectorAll("[data-webgl]");
  const paletteOptions = get("palette-options");
  for (const [id, choice] of Object.entries(finishes.choices)) {
    finish.add(new Option(choice.name, id));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-option";
    button.dataset.palette = id;
    const label = document.createElement("span");
    label.textContent = choice.name;
    const colors = document.createElement("span");
    colors.className = "palette-colors";
    colors.setAttribute("aria-hidden", "true");
    const palette = finishes.palette(id);
    for (const key of ["wall", "cream", "metal", "front-door"]) {
      const swatch = document.createElement("i");
      swatch.style.backgroundColor = palette[key];
      colors.append(swatch);
    }
    button.append(label, colors);
    button.onclick = () => {
      finish.value = id;
      finish.dispatchEvent(new Event("change"));
    };
    paletteOptions.append(button);
  }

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
  let projection, pick;
  const clearHint = RajSee.bindInspect(canvas, (x,y) => projection && pick?.(...projection.ray(x,y)));
  const redraw = RajSee.bindViewport(canvas, draw);

  function draw(width, height) {
    if (!renderer) return;
    if (sceneDirty) {
      const study = RajSee.studies.parts(model.parts, variant.value).filter(part => !part.hiddenStudy);
      if (furnished.checked) study.push(...RajSee.studies.furniture());
      const parts = viewParts(study, controls.view, boundary.checked);
      renderer.setParts(parts);
      pick = RajSee.makePicker(parts.map(part => ({ part })));
      sceneDirty = false;
    }
    projection = renderer.draw(yaw, pitch, zoom, fitAngle);
    if (!projection) return;
    scaleLine.style.width = 2 * projection.scale + "px";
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

  function preset(name, reset = false) {
    const { view } = controls;
    const floorCut = view === "ground" || view === "first";
    const portraitLayout = matchMedia("(max-width: 600px)").matches;
    fitAngle = angles[name];
    if (name === "axon") {
      if (floorCut) fitAngle = portraitLayout ? [0.22, 1.13] : [1.11, 0.99];
      else if (portraitLayout) fitAngle = [.47, .79];
    }
    [yaw, pitch] = fitAngle;
    angle.value = name;
    if (reset) zoom = 1;
    if (view === "villa" && name === "neighbour" && boundary.checked) {
      boundary.checked = false;
      boundary.dispatchEvent(new Event("change"));
    }
    redraw();
  }

  function selectView() {
    const { view } = controls;
    const whole = view === "villa";
    const { ground, first, roof } = model.levels;
    const value = model.levels[view];
    get("datum-label").textContent = whole ? "Floor levels" : "Model level";
    get("datum").textContent = whole
      ? [ground, first.toFixed(2), roof.toFixed(2)].join(" / ") + " m"
      : (value > 0 ? "+" : "") + value.toFixed(2) + " m";
    preset("axon", true);
    updateLabels();
    updateScene();
  }

  function updateFinish() {
    for (const option of paletteOptions.children) option.setAttribute("aria-pressed", String(option.dataset.palette === finish.value));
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

  floors.addEventListener("change", selectView);
  get("in").onclick = () => magnify(1.2);
  get("out").onclick = () => magnify(1 / 1.2);
  get("reset").onclick = () => preset("axon", true);
  angle.onchange = () => preset(angle.value);
  get("measure").onchange = redraw;
  finish.onchange = updateFinish;
  for (const field of [boundary, variant, furnished]) field.addEventListener("change", updateScene);
  labels.addEventListener("change", updateLabels);

  function syncRenderer() {
    canvas.hidden = !renderer;
    if (!get("planning").hidden) get("view-options").hidden = !renderer;
    fallback.hidden = Boolean(renderer);
    for (const control of webglControls) control.hidden = !renderer || get("planning").hidden;
    updateFinish();
    if (!fitAngle) selectView();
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

  RajSee.capturePlan = () => {
    if (!renderer || canvas.hidden || !canvas.clientWidth) return;
    draw(canvas.clientWidth, canvas.clientHeight);
    if (projection) return canvas.toDataURL("image/png");
  };
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    renderer = null;
    syncRenderer();
  });
  canvas.addEventListener("webglcontextrestored", initialize);
  initialize();
})();
