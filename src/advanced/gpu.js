// WebGL resources with checked render targets and explicit uniform types.
RajSee.adv.gpu = (() => {
  function program(gl, vertex, fragment) {
    const id = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, "#version 300 es\n" + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        gl.deleteProgram(id);
        throw Error(message);
      }
      gl.attachShader(id, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(id);
      gl.deleteProgram(id);
      throw Error(message);
    }
    const locations = new Map();
    function loc(name) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(id, name));
      return locations.get(name);
    }
    return {
      id,
      use() { gl.useProgram(id); return this; },
      f(name, v) { gl.uniform1f(loc(name), v); return this; },
      i(name, v) { gl.uniform1i(loc(name), v); return this; },
      v2(name, v) { gl.uniform2fv(loc(name), v); return this; },
      v3(name, v) { gl.uniform3fv(loc(name), v); return this; },
      v4(name, v) { gl.uniform4fv(loc(name), v); return this; },
      mat(name, v) { gl.uniformMatrix4fv(loc(name), false, v); return this; },
    };
  }

  function bind(gl, slot, tex, target = gl.TEXTURE_2D) {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(target, tex);
  }

  function texture(gl, width, height, internal, format, type, data = null) {
    const tex = gl.createTexture();
    bind(gl, 0, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, data);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const axis of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.LINEAR);
    return tex;
  }

  function target(gl, w, h, hdr, depth = false, shadow = false) {
    const tex = shadow ? texture(gl,w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT)
      : texture(gl,w,h,hdr ? gl.RGBA16F : gl.SRGB8_ALPHA8,gl.RGBA,hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE);
    const fbo = gl.createFramebuffer();
    const rb = depth ? gl.createRenderbuffer() : null;
    if (shadow) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, shadow ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (shadow) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    if (rb) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    const result = {
      tex, fbo, w, h,
      dispose() {
        gl.deleteTexture(tex);
        gl.deleteFramebuffer(fbo);
        if (rb) gl.deleteRenderbuffer(rb);
      },
    };
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      result.dispose();
      throw Error("WebGL render target unavailable");
    }
    return result;
  }

  function textureArray(gl, images) {
    const tex = gl.createTexture();
    const target = gl.TEXTURE_2D_ARRAY;
    const side = images?.[0]?.width ?? 1;
    bind(gl, 0, tex, target);
    gl.texStorage3D(target, 1 + Math.log2(side), gl.RGB8, side, side, images?.length || 2);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    for (const [i, img] of (images ?? []).entries()) {
      gl.texSubImage3D(target, 0, 0, 0, i, side, side, 1, gl.RGB, gl.UNSIGNED_BYTE, img);
    }
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(target, axis, gl.REPEAT);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(target, aniso.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.generateMipmap(target);
    return tex;
  }
  return { program, texture, target, bind, textureArray };
})();
