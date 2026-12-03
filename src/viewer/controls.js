// One floor selection and one set of visibility controls for both renderers.
RajSee.controls = (() => {
  const floors = document.getElementById("floor-views");
  const boundary = document.getElementById("boundary");
  const labels = document.getElementById("labels");
  let view = "villa";
  floors.addEventListener("click", e => {
    const button = e.target.closest("[data-view]");
    if (!button || view === button.dataset.view) return;
    view = button.dataset.view;
    for (const tab of floors.children) tab.setAttribute("aria-pressed", String(tab === button));
    document.getElementById("boundary-option").hidden = view !== "villa";
    document.getElementById("labels-option").hidden = view === "villa";
    floors.dispatchEvent(new Event("change"));
  });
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
  return { floors, boundary, labels, get view() { return view; } };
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
  function draw(project, width, height) {
    const placed = [];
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
