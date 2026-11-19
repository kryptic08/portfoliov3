"use client";
import React, { useEffect, useRef, useState } from "react";

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

interface SkyImageProps {
  src: string;
  alt: string;
  className?: string;
  distortion?: boolean;
  renderImage?: boolean;
  fluidPalette?: { from: string; to: string };
  onLoad?: () => void;
  onError?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
}

interface SplashConfig {
  SIM_RESOLUTION: number;
  DYE_RESOLUTION: number;
  CAPTURE_RESOLUTION: number;
  DENSITY_DISSIPATION: number;
  VELOCITY_DISSIPATION: number;
  PRESSURE: number;
  PRESSURE_ITERATIONS: number;
  CURL: number;
  SPLAT_RADIUS: number;
  SPLAT_FORCE: number;
  SHADING: boolean;
  COLOR_UPDATE_SPEED: number;
  BACK_COLOR: ColorRGB;
  TRANSPARENT: boolean;
}

interface Pointer {
  id: number;
  texcoordX: number;
  texcoordY: number;
  prevTexcoordX: number;
  prevTexcoordY: number;
  deltaX: number;
  deltaY: number;
  down: boolean;
  moved: boolean;
  color: ColorRGB;
}

function pointerPrototype(): Pointer {
  return {
    id: -1,
    texcoordX: 0,
    texcoordY: 0,
    prevTexcoordX: 0,
    prevTexcoordY: 0,
    deltaX: 0,
    deltaY: 0,
    down: false,
    moved: false,
    color: { r: 0, g: 0, b: 0 },
  };
}

function hexToRgb(hex: string): ColorRGB {
  const clean = hex.replace("#", "");
  const bigint = parseInt(clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r: r / 255, g: g / 255, b: b / 255 };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function mixColor(a: ColorRGB, b: ColorRGB, t: number): ColorRGB {
  return { r: lerp(a.r, b.r, t), g: lerp(a.g, b.g, t), b: lerp(a.b, b.b, t) };
}

// Simple noise function for cloud texture
function generateNoiseSeed() {
  return Math.random() * 1000;
}

function useFluid(
  canvas: HTMLCanvasElement | null,
  container: HTMLDivElement | null,
  enabled: boolean,
  palette: { from: string; to: string }
) {
  const paletteRef = useRef({
    from: hexToRgb(palette.from),
    to: hexToRgb(palette.to),
  });

  useEffect(() => {
    paletteRef.current = {
      from: hexToRgb(palette.from),
      to: hexToRgb(palette.to),
    };
  }, [palette.from, palette.to]);

  useEffect(() => {
    // Add SSR safety check
    if (typeof window === "undefined" || !enabled || !canvas || !container)
      return;

    const pointers: Pointer[] = [pointerPrototype()];

    const config: SplashConfig = {
      SIM_RESOLUTION: 64,
      DYE_RESOLUTION: 512,
      CAPTURE_RESOLUTION: 128,
      DENSITY_DISSIPATION: 0.98, // Slower for persistent, soft clouds
      VELOCITY_DISSIPATION: 0.92, // Controlled flow for natural spread
      PRESSURE: 0.05,
      PRESSURE_ITERATIONS: 10,
      CURL: 10.0, // distortion
      SPLAT_RADIUS: 2, // cursor
      SPLAT_FORCE: 6200, // distortion
      SHADING: true,
      COLOR_UPDATE_SPEED: 3.2,
      BACK_COLOR: { r: 76, g: 103, b: 143 },
      TRANSPARENT: true,
    };

    const params = {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    };
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null =
      (canvas.getContext("webgl2", params) as WebGL2RenderingContext | null) ||
      (canvas.getContext("webgl", params) as WebGLRenderingContext | null) ||
      (canvas.getContext(
        "experimental-webgl",
        params
      ) as WebGLRenderingContext | null);
    if (!gl) return;

    const isWebGL2 = "drawBuffers" in gl;
    let halfFloat: any = null;
    let supportLinearFiltering = false;

    if (isWebGL2) {
      (gl as WebGL2RenderingContext).getExtension("EXT_color_buffer_float");
      supportLinearFiltering = !!(gl as WebGL2RenderingContext).getExtension(
        "OES_texture_float_linear"
      );
    } else {
      halfFloat = (gl as WebGLRenderingContext).getExtension(
        "OES_texture_half_float"
      );
      supportLinearFiltering = !!(gl as WebGLRenderingContext).getExtension(
        "OES_texture_half_float_linear"
      );
    }

    const halfFloatTexType = isWebGL2
      ? (gl as WebGL2RenderingContext).HALF_FLOAT
      : (halfFloat && (halfFloat as any).HALF_FLOAT_OES) || 0;

    function getSupportedFormat(
      internalFormat: number,
      format: number,
      type: number
    ): { internalFormat: number; format: number } | null {
      const texture = gl!.createTexture();
      if (!texture) return null;
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        internalFormat,
        4,
        4,
        0,
        format,
        type,
        null
      );
      const fbo = gl!.createFramebuffer()!;
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
      gl!.framebufferTexture2D(
        gl!.FRAMEBUFFER,
        gl!.COLOR_ATTACHMENT0,
        gl!.TEXTURE_2D,
        texture,
        0
      );
      const status = gl!.checkFramebufferStatus(gl!.FRAMEBUFFER);
      return status === gl!.FRAMEBUFFER_COMPLETE
        ? { internalFormat, format }
        : null;
    }

    const fmtRGBA = isWebGL2
      ? getSupportedFormat(
        (gl as WebGL2RenderingContext).RGBA16F,
        gl.RGBA,
        halfFloatTexType
      ) || { internalFormat: gl.RGBA, format: gl.RGBA }
      : { internalFormat: gl.RGBA, format: gl.RGBA };
    const fmtRG = isWebGL2
      ? getSupportedFormat(
        (gl as WebGL2RenderingContext).RG16F,
        (gl as WebGL2RenderingContext).RG,
        halfFloatTexType
      ) || { internalFormat: gl.RGBA, format: gl.RGBA }
      : { internalFormat: gl.RGBA, format: gl.RGBA };
    const fmtR = isWebGL2
      ? getSupportedFormat(
        (gl as WebGL2RenderingContext).R16F,
        (gl as WebGL2RenderingContext).RED,
        halfFloatTexType
      ) || { internalFormat: gl.RGBA, format: gl.RGBA }
      : { internalFormat: gl.RGBA, format: gl.RGBA };

    function addKeywords(src: string, kws: string[] | null) {
      if (!kws) return src;
      return kws.map((k) => `#define ${k}\n`).join("") + src;
    }

    function compileShader(
      type: number,
      source: string,
      keywords: string[] | null = null
    ) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, addKeywords(source, keywords));
      gl!.compileShader(shader);
      return shader;
    }

    function createProgram(vs: WebGLShader, fs: WebGLShader) {
      const p = gl!.createProgram()!;
      gl!.attachShader(p, vs);
      gl!.attachShader(p, fs);
      gl!.linkProgram(p);
      return p;
    }

    function getUniforms(p: WebGLProgram) {
      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      const count = gl!.getProgramParameter(p, gl!.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const info = gl!.getActiveUniform(p, i);
        if (info) uniforms[info.name] = gl!.getUniformLocation(p, info.name);
      }
      return uniforms;
    }

    const baseVS = compileShader(
      gl!.VERTEX_SHADER,
      `
      precision highp float;
      attribute vec2 aPosition;
      varying vec2 vUv;
      varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
      uniform vec2 texelSize;
      void main(){
        vUv = aPosition*0.5+0.5;
        vL = vUv - vec2(texelSize.x,0.0);
        vR = vUv + vec2(texelSize.x,0.0);
        vT = vUv + vec2(0.0,texelSize.y);
        vB = vUv - vec2(0.0,texelSize.y);
        gl_Position = vec4(aPosition,0.0,1.0);
      }
    `
    );

    const copyFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision mediump float; precision mediump sampler2D;
      varying highp vec2 vUv; uniform sampler2D uTexture;
      void main(){ gl_FragColor = texture2D(uTexture, vUv); }
    `
    );

    const clearFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision mediump float; precision mediump sampler2D;
      varying highp vec2 vUv; uniform sampler2D uTexture; uniform float value;
      void main(){ gl_FragColor = value * texture2D(uTexture, vUv); }
    `
    );

    const displayFSsrc = `
      precision highp float; precision highp sampler2D;
      varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
      uniform sampler2D uTexture;
      uniform vec3 uTintFrom; uniform vec3 uTintTo;
      uniform vec2 texelSize;
      void main(){
        vec3 c = texture2D(uTexture, vUv).rgb;
        #ifdef SHADING
          vec3 lc = texture2D(uTexture, vL).rgb;
          vec3 rc = texture2D(uTexture, vR).rgb;
          vec3 tc = texture2D(uTexture, vT).rgb;
          vec3 bc = texture2D(uTexture, vB).rgb;
          float dx = length(rc)-length(lc);
          float dy = length(tc)-length(bc);
          vec3 n = normalize(vec3(dx, dy, length(texelSize)));
          float diffuse = clamp(dot(n, vec3(0.0,0.0,1.0)) + 0.8, 0.8, 1.2);
          c *= diffuse;
        #endif
        float intensity = max(c.r, max(c.g, c.b));
        float cloudWisp = smoothstep(0.06, 0.72, intensity);
        vec3 skyColor = mix(uTintFrom, uTintTo, cloudWisp);
        float alpha = cloudWisp * 0.28;
        gl_FragColor = vec4(skyColor * alpha, alpha);
      }
    `;

    const splatFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision highp float; precision highp sampler2D;
      varying vec2 vUv; uniform sampler2D uTarget; uniform float aspectRatio;
      uniform vec3 color; uniform vec2 point; uniform float radius;
      void main(){
        vec2 p = vUv - point.xy; p.x *= aspectRatio;
        float d = dot(p, p) / (radius * radius);
        float m = exp(-d) * (0.7 + 0.3 * sin(d * 10.0)); // Add noise-like variation for cloud texture
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + color * m, 1.0);
      }
    `
    );

    const advectionFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision highp float; precision highp sampler2D;
      varying vec2 vUv; uniform sampler2D uVelocity; uniform sampler2D uSource;
      uniform vec2 texelSize; uniform vec2 dyeTexelSize; uniform float dt; uniform float dissipation;
      vec4 bilerp(sampler2D sam, vec2 uv, vec2 tsize){
        vec2 st = uv / tsize - 0.5;
        vec2 iuv = floor(st); vec2 fuv = fract(st);
        vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
        vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
        vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
        vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
      }
      void main(){
        #ifdef MANUAL_FILTERING
          vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
          vec4 result = bilerp(uSource, coord, dyeTexelSize);
        #else
          vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
          vec4 result = texture2D(uSource, coord);
        #endif
        float decay = 1.0 + dissipation * dt;
        gl_FragColor = result / decay;
      }
    `,
      supportLinearFiltering ? null : ["MANUAL_FILTERING"]
    );

    const divergenceFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision mediump float; precision mediump sampler2D;
      varying highp vec2 vUv; varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
      uniform sampler2D uVelocity;
      void main(){
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;
        vec2 C = texture2D(uVelocity, vUv).xy;
        if (vL.x < 0.0) { L = -C.x; }
        if (vR.x > 1.0) { R = -C.x; }
        if (vT.y > 1.0) { T = -C.y; }
        if (vB.y < 0.0) { B = -C.y; }
        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
      }
    `
    );

    const curlFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision mediump float; precision mediump sampler2D;
      varying highp vec2 vUv; varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
      uniform sampler2D uVelocity;
      void main(){
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
      }
    `
    );

    const vorticityFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision highp float; precision highp sampler2D;
      varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
      uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
      void main(){
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += force * dt;
        velocity = clamp(velocity, vec2(-1000.0), vec2(1000.0));
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `
    );

    const pressureFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision mediump float; precision mediump sampler2D;
      varying highp vec2 vUv; varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
      uniform sampler2D uPressure; uniform sampler2D uDivergence;
      void main(){
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
      }
    `
    );

    const gradientSubtractFS = compileShader(
      gl!.FRAGMENT_SHADER,
      `
      precision mediump float; precision mediump sampler2D;
      varying highp vec2 vUv; varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
      uniform sampler2D uPressure; uniform sampler2D uVelocity;
      void main(){
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `
    );

    const copyP = createProgram(baseVS, copyFS);
    const clearP = createProgram(baseVS, clearFS);
    const splatP = createProgram(baseVS, splatFS);
    const advectionP = createProgram(baseVS, advectionFS);
    const divergenceP = createProgram(baseVS, divergenceFS);
    const curlP = createProgram(baseVS, curlFS);
    const vorticityP = createProgram(baseVS, vorticityFS);
    const pressureP = createProgram(baseVS, pressureFS);
    const gradientSubtractP = createProgram(baseVS, gradientSubtractFS);

    const displayKeywords: string[] = ["SHADING"];
    const displayFS = compileShader(
      gl!.FRAGMENT_SHADER,
      displayFSsrc,
      displayKeywords
    );
    const displayP = createProgram(baseVS, displayFS);

    function uni(p: WebGLProgram, name: string) {
      return gl!.getUniformLocation(p, name);
    }

    const vbuf = gl!.createBuffer()!;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, vbuf);
    gl!.bufferData(
      gl!.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl!.STATIC_DRAW
    );
    const ebuf = gl!.createBuffer()!;
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, ebuf);
    gl!.bufferData(
      gl!.ELEMENT_ARRAY_BUFFER,
      new Uint16Array([0, 1, 2, 0, 2, 3]),
      gl!.STATIC_DRAW
    );
    gl!.vertexAttribPointer(0, 2, gl!.FLOAT, false, 0, 0);
    gl!.enableVertexAttribArray(0);

    type FBO = {
      texture: WebGLTexture;
      fbo: WebGLFramebuffer;
      width: number;
      height: number;
      texelSizeX: number;
      texelSizeY: number;
      attach: (id: number) => number;
    };

    type DoubleFBO = {
      width: number;
      height: number;
      texelSizeX: number;
      texelSizeY: number;
      read: FBO;
      write: FBO;
      swap: () => void;
    };

    function createFBO(
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number
    ): FBO {
      gl!.activeTexture(gl!.TEXTURE0);
      const texture = gl!.createTexture()!;
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, param);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, param);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        internalFormat,
        w,
        h,
        0,
        format,
        halfFloatTexType,
        null
      );
      const fbo = gl!.createFramebuffer()!;
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
      gl!.framebufferTexture2D(
        gl!.FRAMEBUFFER,
        gl!.COLOR_ATTACHMENT0,
        gl!.TEXTURE_2D,
        texture,
        0
      );
      gl!.viewport(0, 0, w, h);
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);

      const texelSizeX = 1 / w;
      const texelSizeY = 1 / h;

      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX,
        texelSizeY,
        attach(id: number) {
          gl!.activeTexture(gl!.TEXTURE0 + id);
          gl!.bindTexture(gl!.TEXTURE_2D, texture);
          return id;
        },
      };
    }

    function createDoubleFBO(
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      param: number
    ): DoubleFBO {
      const fbo1 = createFBO(w, h, internalFormat, format, type, param);
      const fbo2 = createFBO(w, h, internalFormat, format, type, param);
      return {
        width: w,
        height: h,
        texelSizeX: fbo1.texelSizeX,
        texelSizeY: fbo1.texelSizeY,
        read: fbo1,
        write: fbo2,
        swap() {
          const tmp = this.read;
          this.read = this.write;
          this.write = tmp;
        },
      };
    }

    function scaleByPixelRatio(input: number) {
      const pixelRatio = window.devicePixelRatio || 1;
      return Math.floor(input * pixelRatio);
    }

    let dye: DoubleFBO;
    let velocity: DoubleFBO;
    let divergence: FBO;
    let curl: FBO;
    let pressure: DoubleFBO;

    function getResolution(resolution: number) {
      const w = gl!.drawingBufferWidth;
      const h = gl!.drawingBufferHeight;
      const aspectRatio = w / h;
      let aspect = aspectRatio < 1 ? 1 / aspectRatio : aspectRatio;
      const min = Math.round(resolution);
      const max = Math.round(resolution * aspect);
      if (w > h) return { width: max, height: min };
      return { width: min, height: max };
    }

    function initFramebuffers() {
      const simRes = getResolution(config.SIM_RESOLUTION);
      const dyeRes = getResolution(config.DYE_RESOLUTION);
      const filtering = supportLinearFiltering ? gl!.LINEAR : gl!.NEAREST;

      dye = createDoubleFBO(
        dyeRes.width,
        dyeRes.height,
        (fmtRGBA as any).internalFormat,
        (fmtRGBA as any).format,
        halfFloatTexType,
        filtering
      );
      velocity = createDoubleFBO(
        simRes.width,
        simRes.height,
        (fmtRG as any).internalFormat,
        (fmtRG as any).format,
        halfFloatTexType,
        filtering
      );
      divergence = createFBO(
        simRes.width,
        simRes.height,
        (fmtR as any).internalFormat,
        (fmtR as any).format,
        halfFloatTexType,
        gl!.NEAREST
      );
      curl = createFBO(
        simRes.width,
        simRes.height,
        (fmtR as any).internalFormat,
        (fmtR as any).format,
        halfFloatTexType,
        gl!.NEAREST
      );
      pressure = createDoubleFBO(
        simRes.width,
        simRes.height,
        (fmtR as any).internalFormat,
        (fmtR as any).format,
        halfFloatTexType,
        gl!.NEAREST
      );
    }

    function blit(target: FBO | null, clear = false) {
      if (!target) {
        gl!.viewport(0, 0, gl!.drawingBufferWidth, gl!.drawingBufferHeight);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      } else {
        gl!.viewport(0, 0, target.width, target.height);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, target.fbo);
      }
      if (clear) {
        gl!.clearColor(0, 0, 0, 0);
        gl!.clear(gl!.COLOR_BUFFER_BIT);
      }
      gl!.drawElements(gl!.TRIANGLES, 6, gl!.UNSIGNED_SHORT, 0);
    }

    const u = {
      copy_uTexture: uni(copyP, "uTexture"),
      clear_uTexture: uni(clearP, "uTexture"),
      clear_value: uni(clearP, "value"),
      splat_uTarget: uni(splatP, "uTarget"),
      splat_aspectRatio: uni(splatP, "aspectRatio"),
      splat_point: uni(splatP, "point"),
      splat_color: uni(splatP, "color"),
      splat_radius: uni(splatP, "radius"),
      adv_uVelocity: uni(advectionP, "uVelocity"),
      adv_uSource: uni(advectionP, "uSource"),
      adv_texelSize: uni(advectionP, "texelSize"),
      adv_dyeTexelSize: uni(advectionP, "dyeTexelSize"),
      adv_dt: uni(advectionP, "dt"),
      adv_dissipation: uni(advectionP, "dissipation"),
      div_uVelocity: uni(divergenceP, "uVelocity"),
      div_texelSize: uni(divergenceP, "texelSize"),
      curl_uVelocity: uni(curlP, "uVelocity"),
      curl_texelSize: uni(curlP, "texelSize"),
      vort_uVelocity: uni(vorticityP, "uVelocity"),
      vort_uCurl: uni(vorticityP, "uCurl"),
      vort_curl: uni(vorticityP, "curl"),
      vort_dt: uni(vorticityP, "dt"),
      vort_texelSize: uni(vorticityP, "texelSize"),
      pres_uPressure: uni(pressureP, "uPressure"),
      pres_uDivergence: uni(pressureP, "uDivergence"),
      pres_texelSize: uni(pressureP, "texelSize"),
      gs_uPressure: uni(gradientSubtractP, "uPressure"),
      gs_uVelocity: uni(gradientSubtractP, "uVelocity"),
      gs_texelSize: uni(gradientSubtractP, "texelSize"),
      disp_uTexture: uni(displayP, "uTexture"),
      disp_uTintFrom: uni(displayP, "uTintFrom"),
      disp_uTintTo: uni(displayP, "uTintTo"),
      disp_texelSize: uni(displayP, "texelSize"),
    };

    function resizeCanvasToContainer() {
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, scaleByPixelRatio(rect.width));
      const height = Math.max(1, scaleByPixelRatio(rect.height));
      if (!dye || canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl!.viewport(0, 0, width, height);
        initFramebuffers();
      }
    }
    resizeCanvasToContainer();

    function localPos(e: MouseEvent) {
      if (!container) return { x: 0, y: 0, w: 0, h: 0 };
      const rect = container.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      return { x, y, w: rect.width, h: rect.height };
    }

    const pointer = pointers[0];
    let hasPrevPointer = false;

    function updatePointerMoveData(
      posX: number,
      posY: number,
      color: ColorRGB
    ) {
      if (!canvas) return;
      const nx = posX / canvas.width;
      const ny = 1 - posY / canvas.height;
      if (!hasPrevPointer) {
        hasPrevPointer = true;
        pointer.prevTexcoordX = nx;
        pointer.prevTexcoordY = ny;
      } else {
        pointer.prevTexcoordX = pointer.texcoordX;
        pointer.prevTexcoordY = pointer.texcoordY;
      }
      pointer.texcoordX = nx;
      pointer.texcoordY = ny;
      pointer.deltaX = pointer.texcoordX - pointer.prevTexcoordX;
      pointer.deltaY = pointer.texcoordY - pointer.prevTexcoordY;
      pointer.moved =
        Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
      pointer.color = color;
    }

    function splat(
      x: number,
      y: number,
      dx: number,
      dy: number,
      color: ColorRGB
    ) {
      if (!canvas) return;
      gl!.useProgram(splatP);
      gl!.uniform1i(u.splat_uTarget, velocity.read.attach(0));
      gl!.uniform1f(u.splat_aspectRatio, canvas.width / canvas.height);
      gl!.uniform2f(u.splat_point, x, y);
      gl!.uniform3f(
        u.splat_color,
        dx * config.SPLAT_FORCE,
        dy * config.SPLAT_FORCE,
        0
      );
      gl!.uniform1f(u.splat_radius, config.SPLAT_RADIUS / 100);
      blit(velocity.write);
      velocity.swap();
      gl!.uniform1i(u.splat_uTarget, dye.read.attach(0));
      gl!.uniform3f(u.splat_color, color.r, color.g, color.b);
      blit(dye.write);
      dye.swap();
    }

    function applyInputs() {
      if (pointer.moved) {
        pointer.moved = false;
        const dx = pointer.deltaX;
        const dy = pointer.deltaY;
        splat(pointer.texcoordX, pointer.texcoordY, dx, dy, pointer.color);
      }
    }

    function step(dt: number) {
      gl!.disable(gl!.BLEND);
      gl!.useProgram(curlP);
      gl!.uniform2f(u.curl_texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl!.uniform1i(u.curl_uVelocity, velocity.read.attach(0));
      blit(curl);
      gl!.useProgram(vorticityP);
      gl!.uniform2f(u.vort_texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl!.uniform1i(u.vort_uVelocity, velocity.read.attach(0));
      gl!.uniform1i(u.vort_uCurl, curl.attach(1));
      gl!.uniform1f(u.vort_curl, config.CURL);
      gl!.uniform1f(u.vort_dt, dt);
      blit(velocity.write);
      velocity.swap();
      gl!.useProgram(divergenceP);
      gl!.uniform2f(u.div_texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl!.uniform1i(u.div_uVelocity, velocity.read.attach(0));
      blit(divergence);
      gl!.useProgram(clearP);
      gl!.uniform1i(u.clear_uTexture, pressure.read.attach(0));
      gl!.uniform1f(u.clear_value, config.PRESSURE);
      blit(pressure.write);
      pressure.swap();
      gl!.useProgram(pressureP);
      gl!.uniform2f(u.pres_texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl!.uniform1i(u.pres_uDivergence, divergence.attach(0));
      for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
        gl!.uniform1i(u.pres_uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }
      gl!.useProgram(gradientSubtractP);
      gl!.uniform2f(u.gs_texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl!.uniform1i(u.gs_uPressure, pressure.read.attach(0));
      gl!.uniform1i(u.gs_uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();
      gl!.useProgram(advectionP);
      gl!.uniform2f(u.adv_texelSize, velocity.texelSizeX, velocity.texelSizeY);
      if (!supportLinearFiltering) {
        gl!.uniform2f(
          u.adv_dyeTexelSize,
          velocity.texelSizeX,
          velocity.texelSizeY
        );
      }
      let id = velocity.read.attach(0);
      gl!.uniform1i(u.adv_uVelocity, id);
      gl!.uniform1i(u.adv_uSource, id);
      gl!.uniform1f(u.adv_dt, dt);
      gl!.uniform1f(u.adv_dissipation, config.VELOCITY_DISSIPATION);
      blit(velocity.write);
      velocity.swap();
      if (!supportLinearFiltering) {
        gl!.uniform2f(u.adv_dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
      }
      gl!.uniform1i(u.adv_uVelocity, velocity.read.attach(0));
      gl!.uniform1i(u.adv_uSource, dye.read.attach(1));
      gl!.uniform1f(u.adv_dissipation, config.DENSITY_DISSIPATION);
      blit(dye.write);
      dye.swap();
    }

    function render() {
      if (!dye) return;
      const { from, to } = paletteRef.current;
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
      gl!.enable(gl!.BLEND);
      gl!.useProgram(displayP);
      gl!.uniform1i(u.disp_uTexture, dye.read.attach(0));
      gl!.uniform3f(u.disp_uTintFrom, from.r, from.g, from.b);
      gl!.uniform3f(u.disp_uTintTo, to.r, to.g, to.b);
      gl!.uniform2f(
        u.disp_texelSize,
        1 / gl!.drawingBufferWidth,
        1 / gl!.drawingBufferHeight
      );
      blit(null, true);
    }

    let last = performance.now();
    let active = true;
    let isVisible = true;
    let rafId: number | null = null;
    let lastInteractionTime = 0;
    const IDLE_SLEEP_MS = 4500; // Wait until dye & velocity have completely dissipated

    function startLoop() {
      if (!active || !isVisible || rafId !== null) return;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function frame(now: number) {
      rafId = null;
      if (!active || !isVisible) return;
      if (now - lastInteractionTime > IDLE_SLEEP_MS && !pointer.moved) {
        return;
      }
      const dt = Math.min(0.016, (now - last) / 1000);
      last = now;
      applyInputs();
      step(dt);
      render();
      rafId = requestAnimationFrame(frame);
    }

    // Clear initial canvas once and sleep until pointer moves
    render();

    function onMove(e: MouseEvent) {
      if (!active || !isVisible || !container) return;
      const rect = container.getBoundingClientRect();
      if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        hasPrevPointer = false;
        return;
      }
      lastInteractionTime = performance.now();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      const { from, to } = paletteRef.current;
      const wispColor = mixColor(from, to, 0.4 + Math.random() * 0.3); // Slightly varied cloud color
      updatePointerMoveData(
        scaleByPixelRatio(x),
        scaleByPixelRatio(y),
        wispColor
      );
      startLoop();
    }

    function onEnter() { }
    function onLeave() {
      hasPrevPointer = false;
    }
    function onResize() {
      resizeCanvasToContainer();
      if (active && isVisible) {
        render();
      }
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (!isVisible) {
            hasPrevPointer = false;
            stopLoop();
          } else if (performance.now() - lastInteractionTime <= IDLE_SLEEP_MS) {
            startLoop();
          }
        },
        { threshold: 0 }
      );
      io.observe(container);
    }

    // Listen on window and bounds-check container so cursor distortion continues working
    // underneath upper hero overlays (text, DraggableStar, cursor cloud mask).
    window.addEventListener("mousemove", onMove, { passive: true });
    container.addEventListener("mouseenter", onEnter, { passive: true });
    container.addEventListener("mouseleave", onLeave, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      active = false;
      stopLoop();
      io?.disconnect();
      window.removeEventListener("mousemove", onMove);
      container.removeEventListener("mouseenter", onEnter);
      container.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, [canvas, container, enabled]);
}

const SkyImage: React.FC<SkyImageProps> = ({
  src,
  alt,
  className = "",
  distortion = true,
  renderImage = true,
  fluidPalette,
  onLoad,
  onError,
}) => {
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const [fluidMounted, setFluidMounted] = useState(false);

  // If the container disables pointer-events, mousemove should stay disabled
  // so creating a WebGL fluid simulation canvas does not waste a WebGL context.
  const effectiveDistortion =
    distortion && !className.includes("pointer-events-none");

  useEffect(() => {
    if (!effectiveDistortion || typeof window === "undefined") return;
    let activated = false;
    const activate = () => {
      if (activated) return;
      activated = true;
      setFluidMounted(true);
      window.removeEventListener("mousemove", activate);
      window.removeEventListener("pointermove", activate);
    };
    window.addEventListener("mousemove", activate, { passive: true, once: true });
    window.addEventListener("pointermove", activate, { passive: true, once: true });
    return () => {
      window.removeEventListener("mousemove", activate);
      window.removeEventListener("pointermove", activate);
    };
  }, [effectiveDistortion]);

  useFluid(
    canvasEl,
    containerEl,
    effectiveDistortion && fluidMounted,
    fluidPalette ?? {
      from: "#757e97", // Darker sky blue-grey
      to: "#b3bacf", // Lighter, almost white for cloud effect
    }
  );

  useEffect(() => {
    if (imgRef.current?.complete) {
      setIsLoaded(true);
    }
  }, []);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  return (
    <div
      ref={setContainerEl}
      className={`absolute inset-0 w-full h-full overflow-hidden ${className}`}
    >
      {renderImage && (
        <>
          {/* Blurred placeholder that shows immediately */}
          <div
            className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-out ${isLoaded ? "opacity-0" : "opacity-100"
              }`}
            style={{
              background: "linear-gradient(to bottom, #a8c0d4, #d4e0ec)",
            }}
          />
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            decoding="async"
            className="w-full h-full object-cover pointer-events-none"
            style={{ display: "block", minWidth: "100%", minHeight: "100%" }}
            onLoad={handleLoad}
            onError={onError}
          />
        </>
      )}
      {effectiveDistortion && fluidMounted && (
        <canvas
          ref={setCanvasEl}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />
      )}
    </div>
  );
};

interface SkyBackgroundProps {
  className?: string;
  distortion?: boolean;
  renderImage?: boolean;
  fluidPalette?: { from: string; to: string };
}

export const SkyBackground: React.FC<SkyBackgroundProps> = ({
  className = "",
  distortion = false,
  renderImage = true,
  fluidPalette,
}) => {
  const [loaded, setLoaded] = useState(false);

  const primarySrc = "/Sky/skyu.png";
  const fallbackSrc =
    "https://cdn.jsdelivr.net/gh/kryptic08/videoreposite@main/Public/SkyBackground.png";
  const [imageSrc, setImageSrc] = useState(primarySrc);

  return (
    <SkyImage
      src={imageSrc}
      alt="Sky background"
      className={className}
      distortion={distortion}
      renderImage={renderImage}
      fluidPalette={fluidPalette}
      onLoad={() => {
        console.log("Background image loaded");
        setLoaded(true);
      }}
      onError={(e) => {
        console.error(`Background image failed to load from ${imageSrc}`, e);
        if (imageSrc === primarySrc) {
          setImageSrc(fallbackSrc);
        }
      }}
    />
  );
};

interface SkyForegroundProps {
  className?: string;
  distortion?: boolean;
}

export const SkyForeground: React.FC<SkyForegroundProps> = ({
  className = "",
  distortion = false,
}) => {
  const [loaded, setLoaded] = useState(false);

  const primarySrc = "/Sky/SkyForegound.png";
  const fallbackSrc =
    "https://cdn.jsdelivr.net/gh/kryptic08/videoreposite@main/Public/SkyForeground.png";
  const [imageSrc, setImageSrc] = useState(primarySrc);

  return (
    <SkyImage
      src={imageSrc}
      alt="Sky foreground"
      className={`${className}`}
      distortion={distortion}
      onLoad={() => {
        console.log("Foreground image loaded");
        setLoaded(true);
      }}
      onError={(e) => {
        console.error(`Foreground image failed to load from ${imageSrc}`, e);
        if (imageSrc === primarySrc) {
          setImageSrc(fallbackSrc);
        }
      }}
    />
  );
};

interface SkyDistortionProps {
  className?: string;
  distortion?: boolean;
}

const SkyDistortion: React.FC<SkyDistortionProps> = ({
  className = "",
  distortion = true,
}) => {
  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <SkyBackground distortion={distortion} />
      <SkyForeground distortion={distortion} />
    </div>
  );
};

export default SkyDistortion;
