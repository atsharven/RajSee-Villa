// Cached sun shadow, optional floor mirror, one main scene, then bloom and display mapping.
RajSee.adv.createRenderer = (canvas, assets) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) throw Error("WebGL2 is unavailable");
  const { gpu, mesh, surfaces, shaders: s, math: m, sun, sky, scene, foliage } = RajSee.adv;
  const { keys } = surfaces;
  const parts = scene.parts(), atlas = mesh.layout(parts);
  if (atlas.checksum !== assets.layout || atlas.width !== assets.width || atlas.height !== assets.height || atlas.faces.length !== assets.interior.length) throw Error("Villa lightmap needs rebuilding");
  let model, pick, solidCount, glassOrder, glassOffset, currentView, currentBoundary, currentLawn;
  let plants, plantVAO, barkCount, cardCount, turfCount, glassPlane;
  let currentVariant, currentFurnished;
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
      glass: makeProgram(s.meshVS, s.glassFS(keys.length, keys.indexOf("mesh-screen"))),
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
    attributes();

    lightmap = texture(atlas.width, atlas.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, assets.light);
    detail = own(gpu.textureArray(gl, assets.images), t => gl.deleteTexture(t));
    emptyColor = texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255]));
    resources.push(() => shadow?.dispose());
  } catch (error) {
    resources.reverse().forEach(release => release());
    throw error;
  }
  const drawElements = (count, offset = 0) => gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, offset);

  function attributes() {
    let offset = 0;
    [3, 3, 1, 2].forEach((width, index) => {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, width, gl.FLOAT, false, mesh.stride * 4, offset);
      offset += width * 4;
    });
  }
  function preparePlants() {
    if (plantVAO) return;
    plants = foliage.build(keys, parts, atlas);
    plantVAO = own(gl.createVertexArray(), a => gl.deleteVertexArray(a));
    gl.bindVertexArray(plantVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER, own(gl.createBuffer(), b => gl.deleteBuffer(b)));
    gl.bufferData(gl.ARRAY_BUFFER, plants.vertices, gl.STATIC_DRAW);
    attributes();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, own(gl.createBuffer(), b => gl.deleteBuffer(b)));
    barkCount = plants.bark.length;
    cardCount = plants.leaves.length;
    turfCount = plants.turf.length;
    const elements = new Uint32Array(barkCount + cardCount + turfCount);
    elements.set(plants.bark);
    elements.set(plants.leaves, barkCount);
    elements.set(plants.turf, barkCount + cardCount);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, elements, gl.STATIC_DRAW);
    plants = null;
  }
  function drawPlants(bark = true, leaves = true) {
    if (currentView !== "villa") return;
    gl.bindVertexArray(plantVAO);
    if (bark) drawElements(barkCount);
    if (leaves) drawElements(cardCount + (currentLawn ? turfCount : 0), barkCount * 4);
  }
  function frontGlass(panes) {
    // Use the largest pane of the entrance assembly. The clip keeps context
    // on the street side of the pane and avoids reflecting the interior.
    const entrance = panes.filter(({ part, mid }) => mid[2] >= -.4 && mid[2] < 1.6
      && mid[1] < 3.2 && RajSee.finishes.isGlass(part.material) && part.s[2] < .15 && part.s[1] > .35 && !part.yaw);
    const pane = entrance.reduce((largest, next) => !largest ||
      next.part.s[0] * next.part.s[1] > largest.part.s[0] * largest.part.s[1] ? next : largest, null);
    if (!pane) return null;
    const height = pane.part.p[2];
    return { axis: 2, height, clip: [0,0,-1,height-.02] };
  }
  function setSection(view, boundary, lawn, variant = "original", furnished = false) {
    lawn = view === "villa" && lawn;
    if (view === currentView && boundary === currentBoundary && lawn === currentLawn
      && variant === currentVariant && furnished === currentFurnished) return;
    currentLawn = lawn;
    currentView = view;
    currentBoundary = boundary;
    currentVariant = variant;
    currentFurnished = furnished;
    const study = RajSee.studies?.parts?.(parts, variant) ?? parts;
    const active = furnished ? [...study, ...(RajSee.studies?.furniture?.() ?? []).map(part => ({ ...part, studyFurniture: true }))] : study;
    model = mesh.build(active, keys, atlas, assets, view, boundary, lawn);
    glassPlane = frontGlass(model.panes);
    if (view === "villa") preparePlants();
    pick = RajSee.makePicker(model.displayed);
    const opaque = model.opaque;
    solidCount = opaque.length;
    glassOrder = new Uint32Array(model.panes.reduce((count, pane) => count + pane.indices.length, 0));
    glassOffset = opaque.byteLength;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, model.vertices, gl.STATIC_DRAW);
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
    const ultra = quality === "ultra";
    const limit = ultra ? 8_294_400 : 2_200_000;
    const cssW = Math.max(canvas.clientWidth, 2), cssH = Math.max(canvas.clientHeight, 2);
    const dpr = Math.min((devicePixelRatio || 1) * (ultra ? 1.65 : 1.15), ultra ? 3 : 1.8, Math.sqrt(limit/(cssW*cssH)), maxTargetSize/Math.max(cssW,cssH));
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
    const size = Math.min(maxShadowSize, quality === "ultra" ? 4096 : 3072);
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

  function updateLight(hour, dayOfYear) {
    const sampleKey = dayOfYear * 100 + hour;
    if (lightTime === sampleKey) return;
    lightTime = sampleKey;
    const studio = hour < 0;
    const sample = RajSee.adv.daylight(studio ? sun.times[1] : hour);
    const dir = sun.direction(sample.hour, dayOfYear);
    lightIndex = sample.index;
    lightBlend = sample.blend;
    const p = sky.params(Math.asin(dir[1]), { studio });
    const sh = new Float32Array(sky.sh9(p, dir).flat());
    const midpoint = [5.1, 3.6, 8.2];
    const view = m.lookAt(m.add(midpoint, m.mul(dir, 48)), midpoint, [0,1,0]);
    const vp = m.multiply(m.ortho(-25,25,-23,23,0.1,85), view);
    lighting = { studio, dir, p, sh, vp, lightIndex, lightBlend, energy: p.sunColor.map(c => c * p.sunIrradiance) };
    if (studio || sampleKey === shadowSlot) return;
    shadowSlot = sampleKey;
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
    gl.viewport(0, 0, shadow.w, shadow.h);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    programs.depth.use().mat("uVP", vp);
    gl.bindVertexArray(vao);
    drawElements(solidCount);
    drawPlants();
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
  const floorPlanes = ["ground", "first"].map(level => {
    const height = RajSee.data.levels[level];
    return { axis: 1, height, clip: [0,1,0,-height-.012] };
  });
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

    const sampleMirror = mirror && plane.axis === 1 && !mirrored;
    const program = mirrored ? (programs.mirror ??= sceneProgram(true)) : programs.scene;
    skyUniforms(program.use()).mat("uVP", matrix).mat("uSunVP", sunVP)
      .v3("uCam", cameraPos).v3("uSunE", energy).v3("uSH[0]", sh)
      .v4("uMatA[0]", palette.A).v4("uMatB[0]", palette.B)
      .v4("uClip", mirrored ? plane.clip : [0,0,0,1])
      .i("uLightSlot", lighting.lightIndex).f("uLightBlend", lighting.lightBlend)
      .f("uDetails", Number(Boolean(settings.details && assets.images))).f("uShadowTexel", 1/shadow.w)
      .v2("uSceneSize", [w, h]).v2("uReflectionPixel", sampleMirror ? [1/mirror.w, 1/mirror.h] : [0,0])
      .f("uReflectionHeight", sampleMirror ? plane.height : 0)
      .i("uShadow",0).i("uLight",1).i("uDetailsMap",2).i("uReflection",3);
    gpu.bind(gl, 0, shadow.tex);
    gpu.bind(gl, 1, lightmap);
    gpu.bind(gl, 2, detail, gl.TEXTURE_2D_ARRAY);
    gpu.bind(gl, 3, sampleMirror ? mirror.tex : emptyColor);
    gl.bindVertexArray(vao);
    drawElements(solidCount);
    drawPlants(true, false);
    gl.disable(gl.CULL_FACE);
    drawPlants(false, true);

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
        .f("uRoomGlass",Number(Boolean(settings.camera.roomGlass ?? settings.floorMirror)))
        .v2("uSceneSize",[w,h]).f("uFrontMirror",Number(plane && plane === glassPlane)).f("uReflectionZ",glassPlane?.height ?? 0).i("uReflection",3)
        .i("uTransmission",4).f("uUseTransmission",Number(Boolean(transmission)));
      gpu.bind(gl,3,plane && plane === glassPlane ? mirror.tex : emptyColor);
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
    setSection(settings.view ?? "villa", settings.boundary ?? true, settings.lawn ?? false, settings.variant, settings.furnished);
    const { eye, target, fov, inside } = settings.camera;
    const quality = settings.quality ?? "detail";
    const daylight = settings.slot >= 0;
    const wantBloom = hdr && daylight;
    let plane = null;
    if (hdr && currentView === "villa" && daylight) {
      if (settings.floorMirror) plane = eye[1] > floorPlanes[1].height ? floorPlanes[1] : floorPlanes[0];
      else if (eye[2] < -.5 && target[2] > eye[2]) plane = glassPlane;
    }
    const wantTransmission = hdr && currentView === "villa" && daylight && model.panes.some(({ part }) => part.material === "frosted");
    resize(quality, Boolean(plane), wantBloom, wantTransmission);
    if (!mirror) plane = null;
    setShadowQuality(quality);
    updateLight(settings.slot, settings.dayOfYear ?? 314);
    const exposure = lighting.studio ? 1 : settings.camera.exposure ?? (inside ? 2.14 : .94);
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
    if (mirror) {
      drawScene(mirror,camera,settings,plane,true);
      if (plane === floorPlanes[1]) {
        gpu.bind(gl,3,mirror.tex);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
    }
    drawScene(image,camera,settings,plane,false);

    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty);
    if (levels.length) drawBloom(exposure);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    programs.post.use().i("uScene",0).i("uBloom",1).f("uBloomK",levels.length ? .037 : 0)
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
  return { draw, dispose, setSection };
};
