/**
 * Single-Context WebGL Duo-Fold Frosted Glass Engine
 *
 * Faithful GLSL port of `Atomicx7/Duo-animation` (`duo_fold.agsl` & `FoldParameters.kt`)
 * supporting both:
 * - Horizontal spine-hinged fold blur on 3D journal half-pages (`vertical = false`,
 *   `halfMode = -1` left page hinged right / `+1` right page hinged left)
 * - Vertical scroll-in entrance blur on full spreads (`vertical = true`, `halfMode = 0`)
 *
 * Uses ONE shared offscreen WebGL context and blits via GPU-accelerated `ctx2d.drawImage`
 * into lightweight per-page 2D canvases only when a page's fold tilt or theme changes
 * (0% idle GPU at rest, zero WebGL context bloat).
 */

const VERTEX_SHADER_SOURCE = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `
precision highp float;

uniform sampler2D uTex;
uniform vec2 uResolution;
uniform vec2 uTexSize;
uniform float uTiltDegrees;   // 0..45 deg optical fold tilt
uniform float uHingeSide;     // +1 = right/bottom hinge, -1 = left/top hinge
uniform float uVertical;      // 0.0 = horizontal hinge (book fold), 1.0 = vertical hinge (scroll-in)
uniform float uHalfMode;      // 0.0 = full spread, -1.0 = left half-page, +1.0 = right half-page
uniform float uLiftRatio;     // 0..0.5 optical Z-lift as fraction of active axis span
uniform float uBlurSpread;    // Blur radius gained per px of glass-to-plane gap
uniform float uDarkening;     // Fraction of light attenuated per ref-pt of blur radius
uniform float uEyeFactor;     // Eye distance multiplier relative to active axis span (4.7..6.6)
uniform float uBottomScrim;   // 1.0 = include bottom editorial gradient before blur, 0.0 = off
uniform vec3 uBgColor;        // Site themed body background (#F4F7FA light / #001427 dark)

const float GOLDEN_ANGLE = 2.39996322972865332;
const float TWO_PI = 6.28318530717958648;
const float REF_SPAN = 408.0; // 68mm reference screen span @ 6 units/mm (FoldParameters.kt)

// Precision-safe spatial hash for per-pixel Vogel-disk rotation (banding -> etched frosted grain)
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Matches CSS object-fit: cover across the full double-page spread (or full canvas when uHalfMode == 0)
vec2 spreadCoverUV(vec2 localPos, vec2 localSize, vec2 texSize, float halfMode) {
  vec2 norm = localPos / localSize;
  vec2 fullSize = localSize;
  vec2 spreadUV = norm;

  if (halfMode < -0.5) {
    fullSize.x = localSize.x * 2.0;
    spreadUV.x = norm.x * 0.5;
  } else if (halfMode > 0.5) {
    fullSize.x = localSize.x * 2.0;
    spreadUV.x = 0.5 + norm.x * 0.5;
  }

  float screenAspect = fullSize.x / max(fullSize.y, 1.0);
  float texAspect = texSize.x / max(texSize.y, 1.0);
  vec2 scale = vec2(1.0);
  if (texAspect > screenAspect) {
    scale.x = screenAspect / texAspect;
  } else {
    scale.y = texAspect / screenAspect;
  }
  return (spreadUV - 0.5) * scale + 0.5;
}

vec3 samplePageColor(vec2 localPos, vec2 size) {
  float inside =
    step(0.0, localPos.x) * step(localPos.x, size.x) *
    step(0.0, localPos.y) * step(localPos.y, size.y);

  if (inside < 0.5) {
    return uBgColor;
  }

  vec2 uv = spreadCoverUV(localPos, size, uTexSize, uHalfMode);
  vec3 col = texture2D(uTex, uv).rgb;

  // Optionally composite the bottom readability scrim before Vogel-disk scatter
  if (uBottomScrim > 0.5) {
    float vFromBottom = clamp(1.0 - (localPos.y / size.y), 0.0, 1.0);
    if (vFromBottom < 0.62) {
      float g = 1.0 - (vFromBottom / 0.62);
      float alpha = 0.92 * g * g;
      col = mix(col, vec3(0.0, 11.0 / 255.0, 22.0 / 255.0), alpha);
    }
  }

  return col;
}

void main() {
  vec2 size = uResolution;
  if (size.x <= 1.0 || size.y <= 1.0) {
    gl_FragColor = vec4(uBgColor, 1.0);
    return;
  }

  // Top-left fragCoord (matches AGSL & DOM coordinate space)
  vec2 fragCoord = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);

  float tilt = radians(clamp(abs(uTiltDegrees), 0.0, 45.0));
  float span = mix(size.x, size.y, step(0.5, uVertical));
  float liftPx = uLiftRatio * span;

  if (tilt < 1e-5 && liftPx < 0.5) {
    gl_FragColor = vec4(samplePageColor(fragCoord, size), 1.0);
    return;
  }

  float isPosEdge = step(0.0, uHingeSide); // 1 = right (horiz) or bottom (vert) hinge
  float isVert = step(0.5, uVertical);

  vec2 glass;
  float d;

  if (isVert < 0.5) {
    // Horizontal axis (exact duo_fold.agsl): hinged on right (+1) or left (-1) vertical spine
    float hingeX = mix(0.0, size.x, isPosEdge);
    float side = mix(1.0, -1.0, isPosEdge);
    d = abs(fragCoord.x - hingeX);
    glass = vec2(hingeX + side * d * cos(tilt), fragCoord.y);
  } else {
    // Vertical axis (scroll-in reveal): hinged on bottom (+1) or top (-1) horizontal edge
    float hingeY = mix(0.0, size.y, isPosEdge);
    float side = mix(1.0, -1.0, isPosEdge);
    d = abs(fragCoord.y - hingeY);
    glass = vec2(fragCoord.x, hingeY + side * d * cos(tilt));
  }

  float gap = d * sin(tilt) + liftPx;
  vec2 eye = size * 0.5;
  float eyeDistancePx = uEyeFactor * span;

  // Ray eye -> tilted glass -> fixed UI plane z = 0
  float depth = eyeDistancePx - gap;
  if (depth <= 1e-3) {
    gl_FragColor = vec4(uBgColor, 1.0);
    return;
  }
  float rayT = eyeDistancePx / depth;
  vec2 hit = eye + (glass - eye) * rayT;

  float radius = uBlurSpread * gap;

  // Whole blur kernel misses the UI plane: themed site body background
  if (
    hit.x < -radius || hit.y < -radius ||
    hit.x > size.x + radius || hit.y > size.y + radius
  ) {
    gl_FragColor = vec4(uBgColor, 1.0);
    return;
  }

  // Frosted glass attenuates toward the themed body color in proportion to scatter radius
  float darkeningPerPx = uDarkening * (REF_SPAN / max(span, 1.0));
  float atten = max(1.0 - darkeningPerPx * radius, 0.0);

  if (radius < 0.5) {
    vec3 hitCol = samplePageColor(hit, size);
    gl_FragColor = vec4(mix(uBgColor, hitCol, atten), 1.0);
    return;
  }

  // 32-tap Vogel disk with per-pixel spatial rotation (banding -> frosted-glass grain)
  float tapsF = clamp(radius * 2.0, 6.0, 32.0);
  float rotation = hash12(fragCoord) * TWO_PI;
  vec3 sum = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 32; i++) {
    float fi = float(i);
    float w = 1.0 - step(tapsF, fi);
    float r = radius * sqrt((fi + 0.5) / tapsF);
    float a = fi * GOLDEN_ANGLE + rotation;
    vec2 sp = hit + r * vec2(cos(a), sin(a));
    sum += samplePageColor(sp, size) * w;
    wsum += w;
  }
  vec3 avg = sum / max(wsum, 1.0);
  gl_FragColor = vec4(mix(uBgColor, avg, atten), 1.0);
}
`;

interface TextureEntry {
  texture: WebGLTexture;
  width: number;
  height: number;
}

interface UniformLocations {
  uTex: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uTexSize: WebGLUniformLocation | null;
  uTiltDegrees: WebGLUniformLocation | null;
  uHingeSide: WebGLUniformLocation | null;
  uVertical: WebGLUniformLocation | null;
  uHalfMode: WebGLUniformLocation | null;
  uLiftRatio: WebGLUniformLocation | null;
  uBlurSpread: WebGLUniformLocation | null;
  uDarkening: WebGLUniformLocation | null;
  uEyeFactor: WebGLUniformLocation | null;
  uBottomScrim: WebGLUniformLocation | null;
  uBgColor: WebGLUniformLocation | null;
}

export interface DuoFoldRenderParams {
  imageUrl: string;
  tiltDegrees: number;
  hingeSide: 1 | -1;
  vertical: boolean;
  halfMode: -1 | 0 | 1;
  liftRatio?: number;
  blurSpread?: number;
  darkening?: number;
  eyeFactor?: number;
  bottomScrim?: boolean;
  bgColorRgb: readonly [number, number, number];
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function isExternalHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function appendCorsCacheBust(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("_duocors", "1");
    return parsed.toString();
  } catch {
    return url + (url.includes("?") ? "&" : "?") + "_duocors=1";
  }
}

function loadHtmlImage(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = "anonymous";
    }
    img.decoding = "async";

    img.onload = () => {
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        reject(new Error("Decoded image has zero dimensions"));
        return;
      }
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => resolve(img))
          .catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };

    img.onerror = () => reject(new Error("Image load failed"));
    img.src = src;
  });
}

async function fetchBlobImage(
  fetchUrl: string,
  init: RequestInit,
): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  const response = await fetch(fetchUrl, init);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const revoke = () => URL.revokeObjectURL(objectUrl);
  try {
    const img = await loadHtmlImage(objectUrl, false);
    return { img, revoke };
  } catch (err) {
    revoke();
    throw err;
  }
}

export class DuoFoldWebGLEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private uniforms: UniformLocations | null = null;
  private textures = new Map<string, TextureEntry>();
  private loading = new Set<string>();
  private failed = new Set<string>();
  private disposed = false;
  private onTextureReady: () => void;

  constructor(onTextureReady: () => void) {
    this.onTextureReady = onTextureReady;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 2;
    this.canvas.height = 2;
    this.init();
  }

  private init() {
    const gl = this.canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPosLoc = gl.getAttribLocation(program, "aPosition");
    gl.useProgram(program);
    if (aPosLoc >= 0) {
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);
    }

    this.gl = gl;
    this.program = program;
    this.buffer = buffer;
    this.uniforms = {
      uTex: gl.getUniformLocation(program, "uTex"),
      uResolution: gl.getUniformLocation(program, "uResolution"),
      uTexSize: gl.getUniformLocation(program, "uTexSize"),
      uTiltDegrees: gl.getUniformLocation(program, "uTiltDegrees"),
      uHingeSide: gl.getUniformLocation(program, "uHingeSide"),
      uVertical: gl.getUniformLocation(program, "uVertical"),
      uHalfMode: gl.getUniformLocation(program, "uHalfMode"),
      uLiftRatio: gl.getUniformLocation(program, "uLiftRatio"),
      uBlurSpread: gl.getUniformLocation(program, "uBlurSpread"),
      uDarkening: gl.getUniformLocation(program, "uDarkening"),
      uEyeFactor: gl.getUniformLocation(program, "uEyeFactor"),
      uBottomScrim: gl.getUniformLocation(program, "uBottomScrim"),
      uBgColor: gl.getUniformLocation(program, "uBgColor"),
    };
  }

  public isAvailable(): boolean {
    return Boolean(this.gl && this.program && this.uniforms && !this.gl.isContextLost());
  }

  public hasTexture(url: string): boolean {
    return this.textures.has(url);
  }

  private uploadImageTexture(cacheKey: string, img: HTMLImageElement): boolean {
    const gl = this.gl;
    if (this.disposed || !gl || gl.isContextLost()) return false;

    const tex = gl.createTexture();
    if (!tex) return false;

    // Drain any prior WebGL error state before testing texImage2D
    while (gl.getError() !== gl.NO_ERROR) {
      // clear queue
    }

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (gl.getError() !== gl.NO_ERROR) {
        gl.deleteTexture(tex);
        return false;
      }
      this.textures.set(cacheKey, {
        texture: tex,
        width: img.naturalWidth || img.width || 1,
        height: img.naturalHeight || img.height || 1,
      });
      this.onTextureReady();
      return true;
    } catch {
      gl.deleteTexture(tex);
      return false;
    }
  }

  private async loadTextureResilient(url: string): Promise<void> {
    try {
      const external = isExternalHttpUrl(url);

      // Stage 1: Direct image load (CORS anonymous for external URLs)
      try {
        const img = await loadHtmlImage(url, external);
        if (this.disposed) return;
        if (this.uploadImageTexture(url, img)) return;
      } catch {
        // Proceed to CORS cache-bypass fallbacks below
      }

      if (this.disposed) return;

      if (external) {
        // Stage 2: Cache-bypass CORS fetch into same-origin Blob URL
        // Defeats Chrome's stale non-CORS DiskCache collision on hosts without `Vary: Origin`
        try {
          const { img, revoke } = await fetchBlobImage(url, {
            mode: "cors",
            credentials: "omit",
            cache: "reload",
          });
          try {
            if (this.disposed) return;
            if (this.uploadImageTexture(url, img)) return;
          } finally {
            revoke();
          }
        } catch {
          // Proceed to Stage 3
        }

        if (this.disposed) return;

        // Stage 3: Zero-preflight cache-busted CORS fetch into same-origin Blob URL
        try {
          const { img, revoke } = await fetchBlobImage(appendCorsCacheBust(url), {
            mode: "cors",
            credentials: "omit",
          });
          try {
            if (this.disposed) return;
            if (this.uploadImageTexture(url, img)) return;
          } finally {
            revoke();
          }
        } catch {
          // Proceed to Stage 4
        }

        if (this.disposed) return;

        // Stage 4: Same-origin allowlisted Edge proxy fallback (100% CORS-proof)
        try {
          const proxyUrl = `/api/webgl-image?url=${encodeURIComponent(url)}`;
          const { img, revoke } = await fetchBlobImage(proxyUrl, {
            credentials: "same-origin",
          });
          try {
            if (this.disposed) return;
            if (this.uploadImageTexture(url, img)) return;
          } finally {
            revoke();
          }
        } catch {
          // Exhausted all stages
        }
      }

      if (!this.disposed) {
        this.failed.add(url);
      }
    } finally {
      this.loading.delete(url);
    }
  }

  public preload(urls: string[]) {
    if (!this.isAvailable()) return;

    urls.forEach((url) => {
      if (!url || this.textures.has(url) || this.loading.has(url) || this.failed.has(url)) {
        return;
      }
      this.loading.add(url);
      void this.loadTextureResilient(url);
    });
  }

  public renderToCanvas(
    target: HTMLCanvasElement,
    width: number,
    height: number,
    params: DuoFoldRenderParams,
  ): boolean {
    const gl = this.gl;
    const program = this.program;
    const locs = this.uniforms;
    if (!gl || !program || !locs || gl.isContextLost()) return false;

    const entry = this.textures.get(params.imageUrl);
    if (!entry) return false;

    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));

    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (target.width !== w || target.height !== h) {
      target.width = w;
      target.height = h;
    }

    gl.viewport(0, 0, w, h);
    gl.useProgram(program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, entry.texture);
    gl.uniform1i(locs.uTex, 0);

    gl.uniform2f(locs.uResolution, w, h);
    gl.uniform2f(locs.uTexSize, entry.width, entry.height);
    gl.uniform1f(locs.uTiltDegrees, params.tiltDegrees);
    gl.uniform1f(locs.uHingeSide, params.hingeSide);
    gl.uniform1f(locs.uVertical, params.vertical ? 1 : 0);
    gl.uniform1f(locs.uHalfMode, params.halfMode);
    gl.uniform1f(locs.uLiftRatio, params.liftRatio ?? 0);
    gl.uniform1f(locs.uBlurSpread, params.blurSpread ?? 0.24);
    gl.uniform1f(locs.uDarkening, params.darkening ?? 0.018);
    gl.uniform1f(locs.uEyeFactor, params.eyeFactor ?? 4.7);
    gl.uniform1f(locs.uBottomScrim, params.bottomScrim ? 1 : 0);
    gl.uniform3f(
      locs.uBgColor,
      params.bgColorRgb[0],
      params.bgColorRgb[1],
      params.bgColorRgb[2],
    );

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    const ctx2d = target.getContext("2d");
    if (!ctx2d) return false;
    ctx2d.drawImage(this.canvas, 0, 0, w, h);
    return true;
  }

  public dispose() {
    this.disposed = true;
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      this.textures.forEach((entry) => gl.deleteTexture(entry.texture));
      if (this.buffer) gl.deleteBuffer(this.buffer);
      if (this.program) gl.deleteProgram(this.program);
    }
    this.textures.clear();
    this.loading.clear();
    this.failed.clear();
    this.gl = null;
    this.program = null;
    this.buffer = null;
    this.uniforms = null;
  }
}
