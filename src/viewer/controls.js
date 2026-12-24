// The active canvas owns navigation. Floor and display preferences are shared.
RajSee.controls = (() => {
  const get = id => document.getElementById(id);
  const floors = get("floor-views"), boundary = get("boundary"), labels = get("labels");
  const angle = get("angle"), camera = get("real-camera");
  const modes = {};
  let view = "villa", real = false;
  const active = () => real ? modes.realistic : modes.planning;

  function updateCaption() {
    const select = real ? camera : angle;
    get("camera-name").textContent = select.selectedOptions[0]?.textContent;
  }
  function sync() {
    updateCaption();
    const whole = view === "villa";
    get("light").classList.toggle("compact", !whole);
    get("boundary-option").hidden = !whole;
    get("labels-option").hidden = whole;
    get("garden-option").hidden = !whole;
    get("planning-settings").hidden = real;
    get("lighting").hidden = get("light").hidden = !real;
    get("compare-photo").hidden = !real || !whole;
    get("planning").hidden = angle.hidden = real;
    get("realistic").hidden = camera.hidden = !real;
    get("planning-mode").setAttribute("aria-pressed", String(!real));
    get("view-mode").setAttribute("aria-pressed", String(real));
    const ready = Boolean(active());
    get("scale").hidden = get("hint").hidden = real || !ready;
    document.querySelector(".dock").hidden = !ready;
    for (const el of document.querySelectorAll("#light, #compare-photo, #settings label, #save")) {
      el.inert = !ready;
    }
  }
  function register(canvas, navigation) {
    modes[canvas.parentElement.id] = navigation;
    sync();
  }
  floors.onclick = event => {
    const button = event.target.closest("button");
    if (!button || view === button.dataset.view) return;
    view = button.dataset.view;
    for (const tab of floors.children) tab.setAttribute("aria-pressed", String(tab === button));
    floors.dispatchEvent(new Event("change"));
    sync();
  };
  get("planning-mode").onclick = () => { real = false; sync(); };
  get("view-mode").onclick = () => { real = true; sync(); RajSee.openRealistic(); };

  for (const select of [camera, angle]) select.addEventListener("change", updateCaption);
  function step(delta) {
    const select = real ? camera : angle;
    select.selectedIndex = (select.selectedIndex + delta + select.length) % select.length;
    select.dispatchEvent(new Event("change"));
  }
  get("prev").onclick = () => step(-1);
  get("next").onclick = () => step(1);
  get("out").onclick = () => active().magnify(1 / 1.2);
  get("in").onclick = () => active().magnify(1.2);
  get("reset").onclick = () => active().reset();
  get("save").onclick = () => {
    // Read the WebGL buffer immediately after drawing, then encode off the UI thread.
    const canvas = get(real ? "real-canvas" : "model");
    active().draw(canvas.clientWidth, canvas.clientHeight);
    if (!active()) return;
    const name = real ? camera.value + "-" + get("real-light").value : angle.value;
    const filename = ["RajSee", view, name].join("-") + ".png";
    canvas.toBlob(blob => {
      if (!blob) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
    get("settings").hidePopover();
  };

  const expand = get("expand-view");
  if (document.fullscreenEnabled) {
    expand.hidden = false;
    expand.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { expand.hidden = true; }
    };
    document.addEventListener("fullscreenchange", () => {
      expand.title = document.fullscreenElement ? "Exit full screen" : "Full screen";
      expand.setAttribute("aria-label", expand.title);
    });
  }
  return { get, floors, labels, boundary, register, get view() { return view; } };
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
