// One opaque, depth-tested mesh per view. Orbiting changes only the camera uniforms.
globalThis.createVillaRenderer = (canvas, model) => {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, `
      attribute vec3 position, color;
      uniform vec3 rightAxis, upAxis, eyeAxis;
      uniform vec2 origin, scale;
      varying lowp vec3 paint;
      void main() {
        vec2 plane = vec2(dot(position,rightAxis), dot(position,upAxis));
        gl_Position = vec4((plane-origin)*scale, -dot(position,eyeAxis)/80.0, 1.0);
        paint = color;
      }`],
    [gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying lowp vec3 paint;
      void main() { gl_FragColor = vec4(paint, 1.0); }`]
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  // In plan, +Z points up the page and +X right. This projection reverses winding.
  gl.frontFace(gl.CW);
  const uniforms = Object.fromEntries(["rightAxis","upAxis","eyeAxis","origin","scale"]
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, offset] of [["position",0],["color",12]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 24, offset);
  }

  const { shapes, rotate, center, viewParts } = VillaGeometry;
  const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2), 16) / 255);
  const cutColor = rgb("#887f6e");
  let mesh, framing;
  function setView(view, showBoundary, colors) {
    const data = [];
    const palette = Object.fromEntries(Object.entries(colors).map(([id,color]) => [id,rgb(color)]));
    for (const part of viewParts(model.parts, view, showBoundary)) {
      const shape = shapes[part.shape || "box"], mid = center(part);
      const yaw = part.yaw || 0, tilt = part.tilt || 0;
      const vertices = [];
      for (let i = 0; i < shape.positions.length; i += 3) {
        const rotated = rotate(...part.s.map((size,k) => size * shape.positions[i+k]), yaw, tilt);
        const point = rotated.map((v,k) => v + mid[k]);
        const n = rotate(...shape.normals.slice(i,i+3), yaw, tilt);
        const light = Math.max(0, -0.53*n[0] + 0.8*n[1] - 0.28*n[2]);
        const shade = 0.72 + 0.32*light;
        const color = part.cutFace && n[1] > 0.99 ? cutColor : palette[part.material];
        vertices.push([...point, ...color.map(v => Math.min(1,v*shade))]);
      }
      for (const index of shape.indices) data.push(...vertices[index]);
    }
    mesh = new Float32Array(data);
    framing = null;
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  }

  const dot = (v, axis) => v[0]*axis[0] + v[1]*axis[1] + v[2]*axis[2];
  function axes(yaw, pitch) {
    const c = Math.cos(yaw), s = Math.sin(yaw), h = Math.cos(pitch), v = Math.sin(pitch);
    return [[c,0,-s], [s*v,h,c*v], [-s*h,v,-c*h]];
  }
  // Measure the visible geometry once for each preset. Free orbit retains its centre and scale.
  function frameFor(angle) {
    if (framing?.angle === angle) return framing;
    const span = [], target = [0,0,0];
    for (const axis of axes(...angle)) {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < mesh.length; i += 6) {
        const value = mesh[i]*axis[0] + mesh[i+1]*axis[1] + mesh[i+2]*axis[2];
        low = Math.min(low,value);
        high = Math.max(high,value);
      }
      span.push(high-low);
      for (let i = 0; i < 3; i++) target[i] += axis[i] * (high+low)/2;
    }
    framing = { angle, span, target };
    return framing;
  }
  function draw(yaw, pitch, zoom, fitAngle) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width*dpr), pixelHeight = Math.round(height*dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const [right, up, eye] = axes(yaw, pitch);
    const { span, target } = frameFor(fitAngle);
    const scale = Math.min((width-32)/span[0], (height-34)/span[1]) * 0.91 * zoom;
    const cx = dot(target,right), cy = dot(target,up);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniforms.rightAxis,right); gl.uniform3fv(uniforms.upAxis,up); gl.uniform3fv(uniforms.eyeAxis,eye);
    gl.uniform2f(uniforms.origin,cx,cy); gl.uniform2f(uniforms.scale, 2*scale/width, 2*scale/height);
    gl.drawArrays(gl.TRIANGLES,0,mesh.length / 6);
    return {
      scale,
      project(p) { return [width/2 + (dot(p,right)-cx)*scale, height/2 - (dot(p,up)-cy)*scale]; }
    };
  }
  return { setView, draw };
};
