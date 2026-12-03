// Cached sun shadow, optional floor mirror, one main scene, then bloom and display mapping.
RajSee.adv.createRenderer = (canvas, assets) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) throw Error("WebGL2 is unavailable");
  const { gpu, mesh, surfaces, shaders: s, math: m, sun, sky, scene, foliage } = RajSee.adv;
  const { keys } = surfaces;
  const parts = scene.parts(), atlas = mesh.layout(parts);
  if (atlas.checksum !== assets.layout || atlas.width !== assets.width || atlas.height !== assets.height || atlas.faces.length !== assets.interior.length) throw Error("Villa lightmap needs rebuilding");
  let model, pick, solidCount, leafCount, glassOrder, glassOffset, currentView, currentBoundary, currentLawn;
  const plants = foliage.build(keys, parts, atlas);
  let hdr = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  const resources = [];
  function own(value, release) {
    resources.push(() => release(value));
    return value;
  }
  function makeProgram(vertex, fragment) {
    return own(gpu.program(gl, vertex, fragment), p => gl.deleteProgram(p.id));
  }
  const sceneProgram = clip => makeProgram(s.meshVS, s.meshFS(keys.length, keys.indexOf("floor"),
    keys.indexOf("master-floor"), keys.indexOf("leaf"), keys.indexOf("kitchen-accent"), keys.indexOf("interior"), clip));
  let programs, empty, vao, vertices, indices, lightmap, detail, emptyColor, shadow;
  const maxShadowSize = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  let requestedShadowSize = 0;
  const maxTargetSize = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE));
  try {
    programs = {
      depth: makeProgram(s.depthVS, s.depthFS),
      scene: sceneProgram(false),
      glass: makeProgram(s.meshVS, s.glassFS(keys.length)),
      sky: makeProgram(s.fullVS, s.skyFS),
      down: hdr ? makeProgram(s.fullVS, s.downFS) : null,
      up: hdr ? makeProgram(s.fullVS, s.upFS) : null,
      post: makeProgram(s.fullVS, s.postFS),
    };
    const array = () => own(gl.createVertexArray(), a => gl.deleteVertexArray(a));
    const buffer = () => own(gl.createBuffer(), b => gl.deleteBuffer(b));
    empty = array(); vao = array();
    vertices = buffer(); indices = buffer();
    const texture = (...args) => own(gpu.texture(gl, ...args), t => gl.deleteTexture(t));
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    let offset = 0;
    [3, 3, 1, 2].forEach((width, index) => {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, width, gl.FLOAT, false, mesh.stride * 4, offset);
      offset += width * 4;
    });

    lightmap = texture(atlas.width, atlas.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, assets.light);
    detail = own(gpu.textureArray(gl, assets.images), t => gl.deleteTexture(t));
    emptyColor = texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255]));
    resources.push(() => shadow?.dispose());
  } catch (error) {
    resources.reverse().forEach(release => release());
    throw error;
  }
  const drawElements = (count, offset = 0) => gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, offset);

  // Reuse the same buffers. Floor changes are infrequent and only the visible mesh is resident.
  function setSection(view, boundary, lawn) {
    lawn = view === "villa" && lawn;
    if (view === currentView && boundary === currentBoundary && lawn === currentLawn) return;
    currentLawn = lawn;
    currentView = view;
    currentBoundary = boundary;
    model = mesh.build(parts, keys, atlas, assets, view, boundary, lawn);
    pick = RajSee.makePicker(model.displayed);
    const outdoors = view === "villa";
    const plantStart = model.vertices.length / mesh.stride;
    solidCount = model.opaque.length + (outdoors ? plants.bark.length : 0);
    leafCount = outdoors ? plants.leaves.length + (lawn ? plants.turf.length : 0) : 0;
    const opaque = new Uint32Array(solidCount + leafCount);
    opaque.set(model.opaque);
    if (outdoors) {
      opaque.set(plants.bark.map(i => i + plantStart), model.opaque.length);
      opaque.set(plants.leaves.map(i => i + plantStart), solidCount);
      if (lawn) opaque.set(plants.turf.map(i => i + plantStart), solidCount + plants.leaves.length);
    }
    glassOrder = new Uint32Array(model.panes.reduce((count, pane) => count + pane.indices.length, 0));
    glassOffset = opaque.byteLength;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, model.vertices.byteLength + (outdoors ? plants.vertices.byteLength : 0), gl.STATIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, model.vertices);
    if (outdoors) gl.bufferSubData(gl.ARRAY_BUFFER, model.vertices.byteLength, plants.vertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, glassOffset + glassOrder.byteLength, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, opaque);
    paneEye = null;
    shadowSlot = lightTime = -2;
  }

  let image, mirror, transmission, levels = [], lighting, palette, paletteRevision, shadowSlot = -1;
  let lightTime = -2, lightIndex = 0, lightBlend = 0, paneEye;

  function releaseTargets() {
    image?.dispose(); mirror?.dispose(); transmission?.dispose();
    levels.forEach(level => level.dispose());
    image = mirror = transmission = null; levels = [];
  }

  function resize(quality, wantMirror, wantBloom, wantTransmission) {
    const ultra = quality === "ultra", balanced = quality === "balanced";
    const limit = ultra ? 8_294_400 : balanced ? 850_000 : 2_200_000;
    const cssW = Math.max(canvas.clientWidth, 2), cssH = Math.max(canvas.clientHeight, 2);
    const dpr = Math.min((devicePixelRatio || 1) * (ultra ? 1.65 : 1), ultra ? 3 : balanced ? 1.05 : 1.8, Math.sqrt(limit/(cssW*cssH)), maxTargetSize/Math.max(cssW,cssH));
    function dimension(css) {
      const pixels = css * dpr;
      return pixels < 16 ? Math.max(2, Math.round(pixels)) : Math.floor(pixels / 16) * 16;
    }
    const w = dimension(cssW), h = dimension(cssH);
    if (!image || w !== image.w || h !== image.h) {
      releaseTargets();
      canvas.width = w; canvas.height = h;
    }
    try {
      image ??= gpu.target(gl, w, h, hdr, true);
      if (wantMirror && !mirror) mirror = gpu.target(gl, Math.max(2,w>>1), Math.max(2,h>>1), hdr, true);
      if (!wantMirror && mirror) { mirror.dispose(); mirror = null; }
      if (wantTransmission && !transmission) {
        transmission = gpu.target(gl, Math.max(2,w>>1), Math.max(2,h>>1), hdr);
      }
      if (!wantTransmission && transmission) { transmission.dispose(); transmission = null; }
      if (wantBloom && !levels.length) {
        for (const shift of [1,2,3]) levels.push(gpu.target(gl, Math.max(2,w>>shift), Math.max(2,h>>shift), hdr));
      }
      if (!wantBloom && levels.length) { levels.forEach(level => level.dispose()); levels = []; }
    } catch (error) {
      releaseTargets();
      if (!hdr || gl.isContextLost()) throw error;
      hdr = false;
      image = gpu.target(gl, w, h, false, true);
    }
  }

  function setShadowQuality(quality) {
    const size = Math.min(maxShadowSize, quality === "ultra" ? 4096 : 2048);
    if (size === requestedShadowSize) return;
    requestedShadowSize = size;
    if (shadow?.w === size) return;
    let next;
    try {
      next = gpu.target(gl, size, size, false, false, true);
    } catch (error) {
      if (shadow && !gl.isContextLost()) return;
      if (size <= 2048 || gl.isContextLost()) throw error;
      next = gpu.target(gl, 2048, 2048, false, false, true);
    }
    shadow?.dispose();
    shadow = next;
    shadowSlot = lightTime = -2;
  }

  function updateLight(hour) {
    if (lightTime === hour) return;
    lightTime = hour;
    const studio = hour < 0;
    const sample = RajSee.adv.daylight(studio ? sun.times[1] : hour);
    const dir = sun.direction(sample.hour);
    lightIndex = sample.index;
    lightBlend = sample.blend;
    const p = sky.params(Math.asin(dir[1]), { studio });
    const sh = new Float32Array(sky.sh9(p, dir).flat());
    const midpoint = [5.1, 3.6, 8.2];
    const view = m.lookAt(m.add(midpoint, m.mul(dir, 48)), midpoint, [0,1,0]);
    const vp = m.multiply(m.ortho(-25,25,-23,23,0.1,85), view);
    lighting = { studio, dir, p, sh, vp, lightIndex, lightBlend, energy: p.sunColor.map(c => c * p.sunIrradiance) };
    if (studio || hour === shadowSlot) return;
    shadowSlot = hour;
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
    gl.viewport(0, 0, shadow.w, shadow.h);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.25, 1.25);
    programs.depth.use().mat("uVP", vp);
    gl.bindVertexArray(vao);
    drawElements(solidCount + leafCount);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  let outputExposure = 0;
  function skyUniforms(program) {
    const { p, dir, studio } = lighting;
    return program.f("uOutputExposure",outputExposure).f("uStudio",Number(studio)).v3("uHor", p.hor).v3("uZen", p.zen).v3("uGnd", p.gnd)
      .v3("uSunDir", dir).v3("uSunCol", p.sunColor).f("uSunOn", Number(!studio));
  }

  // A single half-resolution target serves the ground floor or the main front glazing.
  // Mirror planes are axis-aligned, so both position and sky directions use the same transform.
  const floorPlane = { axis: 1, height: 0, clip: [0,1,0,-.012] };
  const glassPlane = { axis: 2, height: 1.115, clip: [0,0,-1,1.03] };
  function reflectionMatrix(plane) {
    const mat = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
    mat[plane.axis*5] = -1;
    mat[12 + plane.axis] = 2*plane.height;
    return mat;
  }
  function drawScene(target, camera, settings, plane, mirrored) {
    const { vp: sunVP, sh, energy } = lighting;
    const { w, h, fov, aspect, eye, forward, right, up, vp } = camera;
    const reflectDir = v => mirrored ? v.map((c,i) => i === plane.axis ? -c : c) : v;
    const cameraPos = reflectDir(eye);
    if (mirrored) cameraPos[plane.axis] += 2*plane.height;
    const matrix = mirrored ? m.multiply(vp, reflectionMatrix(plane)) : vp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.w, target.h);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clearColor(.76,.78,.75,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(mirrored ? gl.BACK : gl.FRONT);

    const sampleMirror = mirror && plane === floorPlane && !mirrored;
    const program = mirrored ? (programs.mirror ??= sceneProgram(true)) : programs.scene;
    skyUniforms(program.use()).mat("uVP", matrix).mat("uSunVP", sunVP)
      .v3("uCam", cameraPos).v3("uSunE", energy).v3("uSH[0]", sh)
      .v4("uMatA[0]", palette.A).v4("uMatB[0]", palette.B)
      .v4("uClip", mirrored ? plane.clip : [0,0,0,1])
      .i("uLightSlot", lighting.lightIndex).f("uLightBlend", lighting.lightBlend)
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
    if (leafCount) drawElements(leafCount, solidCount * 4);

    gl.depthMask(false);
    if (currentView === "villa") {
      const tangent = Math.tan(fov/2);
      skyUniforms(programs.sky.use()).v3("uCamFwd", reflectDir(forward))
        .v3("uCamRight", reflectDir(right)).v3("uCamUp", reflectDir(up))
        .v2("uTan", [tangent*aspect,tangent]);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    if (!mirrored && glassOrder.length) {
      // Sample the opaque scene behind privacy glass. Keep the source separate from the active draw target.
      if (transmission) {
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, transmission.fbo);
        gl.blitFramebuffer(0,0,w,h, 0,0,transmission.w,transmission.h, gl.COLOR_BUFFER_BIT,gl.LINEAR);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gpu.bind(gl,4,transmission.tex);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else gpu.bind(gl,4,emptyColor);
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
        .v4("uMatA[0]", palette.A)
        .v2("uSceneSize",[w,h]).f("uFrontMirror",Number(plane === glassPlane)).i("uReflection",3)
        .i("uTransmission",4).f("uUseTransmission",Number(Boolean(transmission)));
      gpu.bind(gl,3,plane === glassPlane ? mirror.tex : emptyColor);
      drawElements(glassOrder.length, glassOffset);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
  }
  function drawBloom(exposure) {
    let source = image;
    for (const [i, level] of levels.entries()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, level.fbo);
      gl.viewport(0,0,level.w,level.h);
      programs.down.use().i("uTex",0).v2("uPx",[1/source.w,1/source.h])
        .f("uFirst",Number(i === 0)).f("uThr",1.08/exposure).f("uKnee",.52/exposure);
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
    setSection(settings.view ?? "villa", settings.boundary ?? true, settings.lawn ?? false);
    const { eye, target, fov, inside } = settings.camera;
    const wantBloom = hdr && settings.slot >= 0 && settings.quality !== "balanced";
    let plane = null;
    if (hdr && currentView === "villa" && settings.slot >= 0) {
      if (settings.floorMirror) plane = floorPlane;
      else if (settings.quality !== "balanced" && eye[2] < -.5 && target[2] > eye[2]) plane = glassPlane;
    }
    const wantTransmission = hdr && currentView === "villa" && settings.quality !== "balanced" && settings.slot >= 0 && glassOrder.length > 0;
    resize(settings.quality, Boolean(plane), wantBloom, wantTransmission);
    if (!mirror) plane = null;
    setShadowQuality(settings.quality);
    updateLight(settings.slot);
    const exposure = lighting.studio ? 1 : (settings.camera.exposure ?? (inside ? 2.14 : .94)) * 2 ** (settings.exposureStops ?? 0);
    outputExposure = hdr ? 0 : exposure;
    if (settings.appearance !== paletteRevision) {
      paletteRevision = settings.appearance;
      palette = surfaces.pack(paletteRevision.colors, paletteRevision.overrides);
    }

    const { w, h } = image;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const forward = m.norm(m.sub(target,eye)), right = m.norm(m.cross(forward,[0,1,0])), up = m.cross(right,forward);
    // The plan stores +X on the right when looking from the street toward +Z.
    const near = inside ? .055 : .25;
    const projection = m.perspective(fov,aspect,near,290);
    projection[0] *= -1;
    const vp = m.multiply(projection,m.lookAt(eye,target));
    const camera = { w,h,fov,aspect,eye,forward,right: m.mul(right,-1),up,vp };
    if (mirror) drawScene(mirror,camera,settings,plane,true);
    drawScene(image,camera,settings,plane,false);

    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty);
    if (levels.length) drawBloom(exposure);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    programs.post.use().i("uScene",0).i("uBloom",1).f("uBloomK",levels.length ? .055 : 0)
      .v2("uPixel", [1/w, 1/h])
      .f("uStudio",Number(lighting.studio || !hdr)).f("uExposure",hdr ? exposure : 1);
    gpu.bind(gl,0,image.tex);
    gpu.bind(gl,1,levels.length ? levels[0].tex : emptyColor);
    gl.drawArrays(gl.TRIANGLES,0,3);

    const width = canvas.clientWidth, height = canvas.clientHeight, tan = Math.tan(fov/2);
    return {
      pick(x,y) {
        const u = (2*x/width-1)*aspect*tan, v = (1-2*y/height)*tan;
        return pick(eye,forward.map((n,i) => n + camera.right[i]*u + up[i]*v));
      },
      project(point) {
        const delta = m.sub(point,eye), depth = m.dot(delta,forward);
        if (depth <= near) return [NaN,NaN];
        return [width/2*(1+m.dot(delta,camera.right)/(depth*aspect*tan)), height/2*(1-m.dot(delta,up)/(depth*tan))];
      }
    };
  }

  function dispose() {
    releaseTargets();
    resources.splice(0).reverse().forEach(release => release());
  }
  return { draw, dispose };
};
