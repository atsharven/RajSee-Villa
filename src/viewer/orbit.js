// Shared mouse, touch and keyboard controls for both cameras.
RajSee.bindOrbit = (canvas, { orbit, magnify, reset }) => {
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
