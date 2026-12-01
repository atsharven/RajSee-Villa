// Cached sun shadow, optional floor mirror, one main scene, then bloom and display mapping.
RajSee.adv.createRenderer = (canvas, assets) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) throw Error("WebGL2 is unavailable");
  const { gpu, mesh, surfaces, shaders: s, math: m, sun, sky, scene, foliage } = RajSee.adv;
  const { keys } = surfaces;
  const parts = scene.parts(), atlas = mesh.layout(parts);
  if (atlas.size !== assets.size || atlas.faces.length !== assets.interior.length) throw Error("Villa lightmap needs rebuilding");
  const model = mesh.build(parts, keys, atlas, assets.interior);
  const plants = foliage.build(keys);
  const hdr = Boolean(gl.getExtension("EXT_color_buffer_float"));
  const programs = {
    depth: gpu.program(gl, s.depthVS, s.depthFS),
    scene: gpu.program(gl, s.meshVS, s.meshFS(keys.length, keys.indexOf("floor"), keys.indexOf("leaf"), keys.indexOf("kitchen-accent"), keys.indexOf("interior"), 1)),
    glass: gpu.program(gl, s.meshVS, s.glassFS(keys.length)),
    sky: gpu.program(gl, s.fullVS, s.skyFS),
    down: hdr ? gpu.program(gl, s.fullVS, s.downFS) : null,
    up: hdr ? gpu.program(gl, s.fullVS, s.upFS) : null,
    post: gpu.program(gl, s.fullVS, s.postFS),
  };
  const empty = gl.createVertexArray();
  const vao = gl.createVertexArray();
  const vertices = gl.createBuffer(), indices = gl.createBuffer();
  const plantStart = model.vertices.length / mesh.stride;
  const opaque = new Uint32Array(model.opaque.length + plants.bark.length + plants.leaves.length);
  opaque.set(model.opaque);
  opaque.set(plants.bark.map(i => i + plantStart), model.opaque.length);
  opaque.set(plants.leaves.map(i => i + plantStart), model.opaque.length + plants.bark.length);
  const solidCount = model.opaque.length + plants.bark.length;
  const glassCount = model.panes.reduce((count, pane) => count + pane.indices.length, 0);
  const glassOrder = new Uint32Array(glassCount);
  const glassOffset = opaque.byteLength;
  const drawElements = (count, offset = 0) => gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, offset);

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, model.vertices.byteLength + plants.vertices.byteLength, gl.STATIC_DRAW);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, model.vertices);
  gl.bufferSubData(gl.ARRAY_BUFFER, model.vertices.byteLength, plants.vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, opaque.byteLength + glassOrder.byteLength, gl.DYNAMIC_DRAW);
  gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, opaque);
  let offset = 0;
  [3, 3, 1, 2].forEach((width, index) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, width, gl.FLOAT, false, mesh.stride * 4, offset);
    offset += width * 4;
  });

  const lightmap = gpu.texture(gl, atlas.size, atlas.size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, assets.light);
  const detail = gpu.textureArray(gl, assets.images);
  const renderbufferMax = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  const emptyColor = gpu.texture(gl, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255]));
  const shadowSize = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const shadow = gpu.target(gl, shadowSize, shadowSize, false, false, true);
  let image, mirror, levels = [], lighting, palette, paletteRevision, shadowSlot = -1;
  let lightSlot = -1, paneEye;

  function resize(quality, wantMirror, wantBloom) {
    const limit = quality === "detail" ? 2_200_000 : 850_000;
    const cssW = Math.max(canvas.clientWidth, 2), cssH = Math.max(canvas.clientHeight, 2);
    const dpr = Math.min(devicePixelRatio || 1, quality === "detail" ? 1.8 : 1.05, Math.sqrt(limit/(cssW*cssH)), renderbufferMax/Math.max(cssW,cssH));
    const w = Math.max(2, Math.round(cssW*dpr)), h = Math.max(2, Math.round(cssH*dpr));
    if (!image || w !== image.w || h !== image.h) {
      image?.dispose();
      mirror?.dispose();
      levels.forEach(level => level.dispose());
      mirror = null; levels = [];
      canvas.width = w; canvas.height = h;
      image = gpu.target(gl, w, h, hdr, true);
    }
    if (wantMirror && !mirror) mirror = gpu.target(gl, Math.max(2,w>>1), Math.max(2,h>>1), hdr, true);
    if (!wantMirror && mirror) { mirror.dispose(); mirror = null; }
    if (wantBloom && !levels.length) {
      levels = [1, 2, 3].map(shift => gpu.target(gl, Math.max(2,w>>shift), Math.max(2,h>>shift), hdr));
    }
    if (!wantBloom && levels.length) { levels.forEach(level => level.dispose()); levels = []; }
  }

  function updateLight(slot) {
    if (lightSlot === slot) return;
    lightSlot = slot;
    const studio = slot < 0, dir = sun.direction(sun.times[studio ? 1 : slot]);
    const p = sky.params(Math.asin(dir[1]), { studio });
    const sh = new Float32Array(sky.sh9(p, dir).flat());
    const midpoint = [5.1, 3.6, 8.2];
    const view = m.lookAt(m.add(midpoint, m.mul(dir, 48)), midpoint, [0,1,0]);
    const vp = m.multiply(m.ortho(-25,25,-23,23,0.1,85), view);
    lighting = { studio, dir, p, sh, vp, energy: p.sunColor.map(c => c * p.sunIrradiance) };
    if (studio || slot === shadowSlot) return;
    shadowSlot = slot;
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
    gl.viewport(0, 0, shadow.w, shadow.h);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.25, 1.25);
    programs.depth.use().mat("uVP", vp);
    gl.bindVertexArray(vao);
    drawElements(opaque.length);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  function skyUniforms(program) {
    const { p, dir, studio } = lighting;
    return program.v3("uHor", p.hor).v3("uZen", p.zen).v3("uGnd", p.gnd)
      .v3("uSunDir", dir).v3("uSunCol", p.sunColor).f("uSunOn", Number(!studio));
  }

  const reflect = new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1]);
  const reflectPoint = ([x,y,z]) => [x,-y,z];
  function drawScene(target, camera, settings, mirrored) {
    const { studio, vp: sunVP, sh, energy } = lighting;
    const { w, h, fov, aspect, eye, forward, right, up, vp } = camera;
    const cameraPos = mirrored ? reflectPoint(eye) : eye;
    const matrix = mirrored ? m.multiply(vp, reflect) : vp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.w, target.h);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(mirrored ? gl.BACK : gl.FRONT);

    const sampleMirror = mirror && !mirrored;
    skyUniforms(programs.scene.use()).mat("uVP", matrix).mat("uSunVP", sunVP)
      .v3("uCam", cameraPos).v3("uSunE", energy).v3("uSH[0]", sh)
      .v4("uMatA[0]", palette.A).v4("uMatB[0]", palette.B)
      .f("uStudio", Number(studio)).f("uClipFloor", Number(mirrored)).i("uLightSlot", Math.max(lightSlot, 0))
      .f("uDetails", Number(Boolean(settings.details && assets.images))).f("uShadowTexel", 1/shadow.w)
      .v2("uSceneSize", [w, h]).v2("uReflectionPixel", sampleMirror ? [1/mirror.w, 1/mirror.h] : [0,0])
      .i("uShadow",0).i("uLight",1).i("uDetailsMap",2).i("uReflection",3);
    gpu.bind(gl, 0, shadow.tex);
    gpu.bind(gl, 1, lightmap);
    gpu.bind(gl, 2, detail, gl.TEXTURE_2D_ARRAY);
    gpu.bind(gl, 3, sampleMirror ? mirror.tex : emptyColor);
    gl.bindVertexArray(vao);
    drawElements(solidCount);
    gl.disable(gl.CULL_FACE);
    drawElements(plants.leaves.length, solidCount * 4);

    gl.depthMask(false);
    const tangent = Math.tan(fov/2);
    skyUniforms(programs.sky.use()).v3("uCamFwd", mirrored ? reflectPoint(forward) : forward)
      .v3("uCamRight", mirrored ? reflectPoint(right) : right).v3("uCamUp", mirrored ? reflectPoint(up) : up)
      .v2("uTan", [tangent*aspect,tangent]).f("uTime", .76);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!mirrored && glassCount) {
      gl.bindVertexArray(vao);
      if (!paneEye || eye.some((value, i) => value !== paneEye[i])) {
        const dist = pane => pane.mid.reduce((total,v,i) => total + (v-eye[i])**2, 0);
        const sorted = [...model.panes].sort((a,b) => dist(b)-dist(a));
        let position = 0;
        for (const pane of sorted) { glassOrder.set(pane.indices, position); position += pane.indices.length; }
        gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, glassOffset, glassOrder);
        paneEye = eye;
      }
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      skyUniforms(programs.glass.use()).mat("uVP", vp).v3("uCam", eye)
        .v4("uMatA[0]", palette.A).f("uStudio", Number(studio));
      drawElements(glassCount, glassOffset);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
  }
  function drawBloom() {
    let source = image;
    for (const [i, level] of levels.entries()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, level.fbo);
      gl.viewport(0,0,level.w,level.h);
      programs.down.use().i("uTex",0).v2("uPx",[1/source.w,1/source.h])
        .f("uFirst",Number(i === 0)).f("uThr",1.08).f("uKnee",.52);
      gpu.bind(gl,0,source.tex);
      gl.drawArrays(gl.TRIANGLES,0,3);
      source = level;
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    for (let i = levels.length-1; i > 0; i--) {
      const from = levels[i], to = levels[i-1];
      gl.bindFramebuffer(gl.FRAMEBUFFER,to.fbo);
      gl.viewport(0,0,to.w,to.h);
      programs.up.use().i("uTex",0).v2("uPx",[1/from.w,1/from.h]).f("uRadius",1.05);
      gpu.bind(gl,0,from.tex);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.disable(gl.BLEND);
  }

  function draw(settings) {
    if (!canvas.clientWidth || !canvas.clientHeight || gl.isContextLost()) return;
    const { eye, target, fov, inside } = settings.camera;
    const wantBloom = hdr && settings.slot >= 0 && settings.quality === "detail";
    const showFloorMirror = inside && eye[1] < RajSee.data.levels.first && settings.slot >= 0;
    resize(settings.quality, showFloorMirror, wantBloom);
    updateLight(settings.slot);
    if (settings.appearance !== paletteRevision) {
      paletteRevision = settings.appearance;
      palette = surfaces.pack(paletteRevision.colors, paletteRevision.overrides);
    }

    const { w, h } = image;
    const aspect = w/h;
    const forward = m.norm(m.sub(target,eye)), right = m.norm(m.cross(forward,[0,1,0])), up = m.cross(right,forward);
    // The plan stores +X on the right when looking from the street toward +Z.
    const projection = m.perspective(fov,aspect,.055,290);
    projection[0] *= -1;
    const vp = m.multiply(projection,m.lookAt(eye,target));
    const camera = { w,h,fov,aspect,eye,forward,right: m.mul(right,-1),up,vp };
    if (mirror) drawScene(mirror,camera,settings,true);
    drawScene(image,camera,settings,false);

    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty);
    if (wantBloom) drawBloom();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    programs.post.use().i("uScene",0).i("uBloom",1).f("uBloomK",wantBloom ? .09 : 0)
      .v2("uPixel", settings.quality === "detail" ? [1/w, 1/h] : [0,0])
      .f("uStudio",Number(lighting.studio)).f("uExposure",lighting.studio ? 1 : (settings.camera.exposure ?? (inside ? 2.14 : .94)));
    gpu.bind(gl,0,image.tex);
    gpu.bind(gl,1,wantBloom ? levels[0].tex : emptyColor);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  return { draw };
};
