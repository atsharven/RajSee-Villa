// Shared mouse, touch and keyboard controls for both cameras.
RajSee.bindOrbit = (canvas, { orbit, magnify, pan, reset }) => {
  const pointers = new Map();
  canvas.addEventListener("contextmenu", event => event.preventDefault());
  function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.addEventListener("pointerdown", event => {
    if (![0,2].includes(event.button) || pointers.size === 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  canvas.addEventListener("pointermove", event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const before = pointers.size === 2 ? distance() : 0;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
    if (pointers.size === 2) {
      if (before > 1 && distance() > 1) magnify(distance() / before);
      pan(dx / 2, dy / 2);
    } else if (event.buttons === 2 || event.shiftKey) pan(dx, dy);
    else orbit(dx * .007, dy * .006);
  });
  canvas.addEventListener("lostpointercapture", event => pointers.delete(event.pointerId));
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    const delta = event.deltaY * unit * (event.ctrlKey ? .01 : .0015);
    magnify(Math.exp(Math.max(-.3, Math.min(.3, -delta))));
  }, { passive: false });
  const keys = {
    ArrowLeft: () => orbit(-0.12, 0), ArrowRight: () => orbit(0.12, 0),
    ArrowUp: () => orbit(0, -0.09), ArrowDown: () => orbit(0, 0.09),
    "+": () => magnify(1.2), "=": () => magnify(1.2), "-": () => magnify(1 / 1.2),
    Home: reset
  };
  canvas.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || !Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    keys[event.key]();
  });
};
