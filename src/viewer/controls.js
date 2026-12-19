// One floor selection and one set of visibility controls for both renderers.
RajSee.controls = (() => {
  const get = id => document.getElementById(id);
  const floors = get("floor-views"), boundary = get("boundary"), labels = get("labels");
  const variant = get("variant"), furnished = get("furnished"), palette = get("finish");
  let view = "villa";
  function selectView(next) {
    const button = [...floors.children].find(tab => tab.dataset.view === next);
    if (!button || next === view) return;
    view = next;
    for (const tab of floors.children) tab.setAttribute("aria-pressed", String(tab === button));
    get("boundary-option").hidden = view !== "villa";
    get("labels-option").hidden = view === "villa";
    floors.dispatchEvent(new Event("change"));
  }
  floors.addEventListener("click", event => selectView(event.target.closest("button")?.dataset.view));

  const workspace = get("workspace"), toggle = get("show-inspector"), dismiss = get("close-inspector");
  function setCollapsed(collapsed) {
    workspace.classList.toggle("inspector-collapsed", collapsed);
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.textContent = collapsed ? "Model settings" : "Hide settings";
  }
  toggle.onclick = () => setCollapsed(toggle.getAttribute("aria-expanded") === "true");
  dismiss.onclick = () => {
    setCollapsed(true);
    toggle.focus();
  };
  setCollapsed(matchMedia("(max-width: 760px)").matches);

  const configList = get("config-list"), configName = get("config-name"), configNote = get("config-status");
  const configLoad = get("config-load");
  const storageKey = "rajsee.configurations.v1";
  const fieldIds = ["measure", "variant", "furnished", "finish", "boundary", "labels", "angle",
    "real-light", "season", "real-garden", "real-brightness", "real-details", "real-compare", "real-quality"];
  const configurations = new Map();
  const realistic = {};
  get("real-quality").value = matchMedia("(min-width: 900px) and (pointer: fine)").matches ? "detail" : "balanced";
  function savedOverrides() {
    try {
      return JSON.parse(localStorage.getItem("rajsee.finish-studies.v1"))?.[palette.value] ?? {};
    } catch { return {}; }
  }
  try {
    for (const [name, config] of Object.entries(JSON.parse(localStorage.getItem(storageKey)) ?? {})) {
      if (config && typeof config === "object") configurations.set(name, config);
    }
  } catch {
    // A local file can still hold configurations in memory.
  }
  function refreshConfigs() {
    configList.replaceChildren(...[...configurations.keys()].map(name => new Option(name, name)));
    configLoad.disabled = configurations.size === 0;
  }
  refreshConfigs();
  function announce(text) {
    configNote.hidden = false;
    configNote.textContent = text;
  }
  get("config-save").onclick = () => {
    const name = configName.value.trim();
    if (!name) {
      announce("Enter a configuration name.");
      configName.focus();
      return;
    }
    const fields = {};
    for (const id of fieldIds) {
      const field = get(id);
      fields[id] = field.type === "checkbox" ? field.checked : field.value;
    }
    const camera = get("real-camera").value || realistic.camera;
    const overrides = realistic.getOverrides?.() ?? realistic.overrides?.[palette.value] ?? savedOverrides();
    configurations.set(name, { view, fields, camera, overrides });
    refreshConfigs();
    configList.value = name;
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(configurations)));
      announce("Saved “" + name + "”.");
    } catch {
      announce("Saved “" + name + "” for this session. Browser storage is unavailable.");
    }
  };
  configLoad.onclick = () => {
    const name = configList.value, config = configurations.get(name);
    selectView(config.view);
    for (const id of fieldIds) {
      const field = get(id), value = config.fields?.[id];
      if (field.type === "checkbox" && typeof value === "boolean") field.checked = value;
      else if (field.type === "range" && typeof value === "string" && Number.isFinite(Number(value))) field.value = value;
      else if ([...field.options ?? []].some(option => option.value === value && !option.hidden)) field.value = value;
      else continue;
      field.dispatchEvent(new Event(field.type === "range" ? "input" : "change"));
    }
    if (typeof config.camera === "string") {
      realistic.camera = config.camera;
      realistic.applyCamera?.();
    }
    if (config.overrides && typeof config.overrides === "object") {
      realistic.overrides = { ...realistic.overrides, [palette.value]: config.overrides };
      realistic.applyOverrides?.();
    }
    configName.value = name;
    announce("Loaded “" + name + "”.");
  };
  const expand = document.getElementById("expand-view");
  const drawing = expand.closest(".drawing");
  if (document.fullscreenEnabled && drawing.requestFullscreen) {
    expand.hidden = false;
    expand.onclick = async () => {
      try {
        if (document.fullscreenElement === drawing) await document.exitFullscreen();
        else await drawing.requestFullscreen();
      } catch {
        // Embedded previews can expose the API while denying a fullscreen request.
        expand.hidden = true;
      }
    };
    document.addEventListener("fullscreenchange", () => {
      const expanded = document.fullscreenElement === drawing;
      expand.textContent = expanded ? "Exit full screen" : "Expand view";
      expand.setAttribute("aria-pressed", String(expanded));
    });
  }
  return { floors, boundary, labels, variant, furnished, palette, realistic, selectView, get view() { return view; } };
})();

// Coalesce input and resize events. A hidden canvas has no drawable area.
RajSee.bindViewport = (canvas, draw) => {
  let pending = false;
  function redraw() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width && height) draw(width, height);
    });
  }
  if (typeof ResizeObserver === "function") new ResizeObserver(redraw).observe(canvas);
  else window.addEventListener("resize", redraw);
  return redraw;
};

RajSee.roomLabels = layer => {
  let labels = [];
  function update(view) {
    labels = (RajSee.controls.labels.checked ? RajSee.model.labels[view] ?? [] : []).map(([name,x,z]) => {
      const element = document.createElement("span");
      element.className = "room";
      element.textContent = name;
      return { element, point: [x,RajSee.data.labelHeights[view],z] };
    });
    layer.replaceChildren(...labels.map(item => item.element));
  }
  function draw(project, width, height, placed = []) {
    const sizes = labels.map(({element}) => [element.offsetWidth/2, element.offsetHeight/2]);
    for (const [i,{element,point}] of labels.entries()) {
      const [x,y] = project(point), [w,h] = sizes[i];
      const fits = x-w >= 0 && x+w < width && y-h >= 0 && y+h < height;
      const clear = placed.every(b => Math.abs(x-b.x) > w+b.w+2 || Math.abs(y-b.y) > h+b.h+2);
      element.style.visibility = fits && clear ? "visible" : "hidden";
      element.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
      if (fits && clear) placed.push({x,y,w,h});
    }
  }
  return { update, draw };
};
