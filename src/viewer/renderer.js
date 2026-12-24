// Planning draws the current section in a single call.
RajSee.createRenderer = canvas => {
  const { shapes, rotate, center } = RajSee.solids;
  const { palette, rgb } = RajSee.finishes;
  const colors = palette(), materials = Object.keys(colors);
  const materialIds = new Map(materials.map((key, i) => [key, i]));
  const stride = 5, cutFace = materials.length;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, `
      attribute vec3 position;
      attribute vec2 surface;
      uniform vec3 palette[${materials.length + 1}];
      uniform vec3 rightAxis, upAxis, eyeAxis;
      uniform vec2 origin, scale;
      varying lowp vec3 paint;
      void main() {
        vec2 plane = vec2(dot(position,rightAxis), dot(position,upAxis));
        gl_Position = vec4((plane-origin)*scale, -dot(position,eyeAxis)/80.0, 1.0);
        paint = min(vec3(1.0), palette[int(surface.x)] * surface.y);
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
  const uniforms = Object.fromEntries(["rightAxis","upAxis","eyeAxis","origin","scale","palette[0]"]
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, size, offset] of [["position", 3, 0], ["surface", 2, 12]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, stride * 4, offset);
  }

  let mesh, framing;
  const values = materials.flatMap(id => rgb(colors[id]));
  gl.uniform3fv(uniforms["palette[0]"], [...values, ...rgb("#887f6e")]);

  function setParts(parts) {
    const shapeOf = part => shapes[part.shape || "box"];
    const count = parts.reduce((sum, part) => sum + shapeOf(part).indices.length, 0);
    mesh = new Float32Array(count * stride);
    let offset = 0;
    for (const part of parts) {
      const { positions, normals, indices } = shapeOf(part);
      const mid = center(part);
      const [sx, sy, sz] = part.s;
      const yaw = part.yaw || 0, tilt = part.tilt || 0;
      const vertices = new Float32Array(positions.length / 3 * stride);
      for (let i = 0, v = 0; i < positions.length; i += 3, v += stride) {
        const [x, y, z] = rotate(sx * positions[i], sy * positions[i+1], sz * positions[i+2], yaw, tilt);
        let [nx, ny, nz] = rotate(normals[i], normals[i+1], normals[i+2], yaw, tilt);
        if (part.shape === "slope" && ny > 0) {
          const fall = RajSee.solids.drop * sy/sz;
          ny = 1/Math.hypot(1,fall);
          nz = ny*fall;
        }
        const light = Math.max(0, -0.53*nx + 0.8*ny - 0.28*nz);
        const material = part.cutFace && ny > 0.99 ? cutFace : materialIds.get(RajSee.solids.faceMaterial(part, Math.floor(i / 12)));
        vertices.set([x + mid[0], y + mid[1], z + mid[2], material, 0.72 + 0.32*light], v);
      }
      for (const index of indices) {
        const start = index * stride;
        for (let i = 0; i < stride; i++) mesh[offset++] = vertices[start + i];
      }
    }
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
      for (let i = 0; i < mesh.length; i += stride) {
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
  function draw(yaw, pitch, zoom, fitAngle, panX = 0, panY = 0) {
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
    const cx = dot(target,right) - panX / scale, cy = dot(target,up) + panY / scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniforms.rightAxis,right); gl.uniform3fv(uniforms.upAxis,up); gl.uniform3fv(uniforms.eyeAxis,eye);
    gl.uniform2f(uniforms.origin,cx,cy); gl.uniform2f(uniforms.scale, 2*scale/width, 2*scale/height);
    gl.drawArrays(gl.TRIANGLES,0,mesh.length / stride);
    return {
      scale,
      ray(x,y) {
        const u = (x-width/2-panX)/scale, v = (height/2-y+panY)/scale;
        return [target.map((t,i) => t + right[i]*u + up[i]*v + eye[i]*80), eye.map(k => -k)];
      },
      project(p) { return [width/2 + (dot(p,right)-cx)*scale, height/2 - (dot(p,up)-cy)*scale]; }
    };
  }
  return { setParts, draw };
};
