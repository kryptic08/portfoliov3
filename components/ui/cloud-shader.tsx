"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";

// ── GLSL Shaders ─────────────────────────────────────────────────────────────

const vertexShaderSrc = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const fragmentShaderSrc = `
  precision highp float;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uFade;
  uniform vec3 uSkyColor;
  
  varying vec2 vUv;

  // Sine-free 2D hash
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // C2-continuous Quintic Hermite 2D Value Noise
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    
    float a = hash(i + vec2(0.0, 0.0));
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Smooth C-infinity Billow Function:
  // Hyperbolic smoothing sqrt(x^2 + eps) creates soft, rounded cumulus domes
  float smoothBillow(vec2 p) {
    float n = noise(p) * 2.0 - 1.0;
    return 1.0 - sqrt(n * n + 0.04);
  }

  // 6-Octave Volumetric Cumulus FBM (Inigo Quilez style continuous density):
  // Combines rounded billow lobes at macro scale with soft fractal cotton vapor at micro scale
  float fbmClouds(vec2 p, float time) {
    float v = 0.0;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

    // Octave 1: Broad cumulus cloud masses
    v += 0.50 * mix(noise(p + vec2(time * 0.05, 0.0)), smoothBillow(p * 0.85 + vec2(time * 0.04, 0.0)), 0.45);
    p = rot * p * 2.02 + vec2(17.3, 41.7);

    // Octave 2: Cauliflower dome clusters
    v += 0.25 * mix(noise(p + vec2(-time * 0.04, time * 0.03)), smoothBillow(p * 0.90), 0.50);
    p = rot * p * 2.03 + vec2(63.1, 28.4);

    // Octave 3: Soft billowing sub-lobes
    v += 0.125 * mix(noise(p + vec2(time * 0.03, -time * 0.02)), smoothBillow(p), 0.40);
    p = rot * p * 2.04 + vec2(31.9, 84.2);

    // Octave 4: Fluffy edge curls
    v += 0.0625 * noise(p);
    p = rot * p * 2.05 + vec2(93.5, 12.6);

    // Octave 5: Fine cotton vapor wisps
    v += 0.03125 * noise(p);
    p = rot * p * 2.06 + vec2(49.2, 71.8);

    // Octave 6: Micro-vapor softness
    v += 0.016 * noise(p);

    return v;
  }

  // Evaluates a volumetric cumulus slice with IQ-style directional sun derivative:
  // Outer wispy edges (den -> 0) are ALWAYS pure white cotton (ZERO dark contour rings!),
  // while thick undersides (high den, low sun derivative) hold soft atmospheric sky-blue shading.
  vec4 sampleCloudSlice(
    vec2 p,
    float morphTime,
    float coverageThreshold,
    float densityGain,
    vec2 sunStep,
    vec3 colInteriorShadow,
    vec3 colSunlitCrown
  ) {
    float raw = fbmClouds(p, morphTime);
    // Continuous soft cloud density in [0.0, 1.0] (wide ramp prevents any contour banding!)
    float den = clamp((raw - coverageThreshold) * densityGain, 0.0, 1.0);
    // Smooth hermite shaping on density for pillowy volume
    den = den * den * (3.0 - 2.0 * den);

    if (den <= 0.001) {
      return vec4(0.0);
    }

    // Sample density toward the upper-left sun to compute directional 3D lobe lighting
    float rawSun = fbmClouds(p + sunStep, morphTime);
    float denSun = clamp((rawSun - coverageThreshold) * densityGain, 0.0, 1.0);
    denSun = denSun * denSun * (3.0 - 2.0 * denSun);

    // IQ Directional Derivative:
    // High (1.0) on upper-left sunlit domes where ray exits into open sky (den > denSun)
    // Low (0.0) on lower-right shaded bellies overhung by thick cloud above (denSun > den)
    float dif = clamp(0.55 + (den - denSun) * 2.4, 0.0, 1.0);

    // CRITICAL PHYSICAL RULE:
    // Thin outer edges of a cloud (den -> 0) scatter 100% of ambient light and are ALWAYS pure soft white!
    // Interior self-shadowing (colInteriorShadow) only develops inside thicker cloud volume (den -> 1)
    // when shaded from the sun (1.0 - dif).
    float shadowWeight = smoothstep(0.10, 0.85, den) * (1.0 - dif * 0.82);
    vec3 sliceColor = mix(colSunlitCrown, colInteriorShadow, shadowWeight);

    // Warm sunlit bounce on the brightest upper-left crests
    sliceColor = mix(sliceColor, vec3(1.0, 0.998, 0.992), smoothstep(0.60, 0.95, dif) * 0.55);

    return vec4(sliceColor, den);
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    
    // Aspect-corrected coordinates centered at (0, 0)
    // distFromCenter is 0.0 at screen center, ~0.5 at top/bottom, ~0.8 at left/right, ~0.95 at corners
    vec2 centered = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float distFromCenter = length(centered);

    // 1. Dispersal / Parting Progress (uFade moves linearly 1.0 -> 0.0 over ~1.45s)
    float tLinear = clamp(1.0 - uFade, 0.0, 1.0);
    // Smooth cinematic ease-in-out S-curve for parting progress
    float partProgress = smoothstep(0.0, 1.0, tLinear);

    // 2. Gentle Wind & Morph Time
    vec2 wind = vec2(0.06, 0.015) * uTime;
    float morphTime = uTime * 0.32;

    // 3. Serene Atmospheric Sky & Cumulus Color Palette
    float skyLuma = dot(uSkyColor, vec3(0.299, 0.587, 0.114));
    float modeBlend = smoothstep(0.05, 0.30, skyLuma);

    // Calm, smooth sky backdrop behind the fluffy cumulus banks
    vec3 skyTop    = mix(vec3(0.28, 0.44, 0.68), vec3(0.46, 0.68, 0.90), modeBlend);
    vec3 skyBottom = mix(vec3(0.54, 0.68, 0.86), vec3(0.74, 0.86, 0.97), modeBlend);
    vec3 skyColor  = mix(skyBottom, skyTop, smoothstep(0.0, 1.0, uv.y));

    // Soft periwinkle-slate interior cloud shadow & pure sunlit ivory-white cloud crown
    vec3 colInteriorShadow = mix(vec3(0.46, 0.59, 0.78), vec3(0.60, 0.74, 0.90), modeBlend);
    vec3 colSunlitCrown    = vec3(0.99, 0.996, 1.00);

    // 4. Distortion-Free 3D Perspective Camera Fly-Through (Zero whirlpool/pinch at center!)
    // As partProgress goes 0 -> 1, scaling centered by 1 / (1 + partProgress * zoom) makes the clouds
    // expand radially outward as if the camera is dropping straight through the cloud deck!
    vec2 sunDir = vec2(-0.14, 0.22);

    // Gentle organic domain warp for extra billowy softness
    vec2 baseCoord = vec2(centered.x * 1.45, centered.y * 1.95) - wind;
    vec2 softWarp = vec2(
      noise(baseCoord * 0.8 + vec2(morphTime * 0.15, 0.0)),
      noise(baseCoord * 0.8 + vec2(19.3, 41.7 - morphTime * 0.15))
    ) - 0.5;

    // Slice 1: Distant high-altitude cumulus layer (zooms slowest)
    float zoom1 = 1.0 / (1.0 + partProgress * 0.55);
    vec2 p1 = vec2(centered.x * 1.35, centered.y * 1.80) * zoom1 - wind * 0.7 + softWarp * 0.18 + vec2(11.4, 7.2);
    vec4 slice1 = sampleCloudSlice(
      p1,
      morphTime * 0.75,
      0.34,
      2.6,
      sunDir * 0.85,
      mix(colInteriorShadow, skyBottom, 0.30),
      colSunlitCrown
    );

    // Slice 2: Mid-altitude main billowing cumulus deck
    float zoom2 = 1.0 / (1.0 + partProgress * 0.95);
    vec2 p2 = vec2(centered.x * 1.75, centered.y * 2.30) * zoom2 - wind * 1.0 + softWarp * 0.24 + vec2(37.8, 23.1);
    vec4 slice2 = sampleCloudSlice(
      p2,
      morphTime * 0.95,
      0.37,
      2.8,
      sunDir * 1.0,
      colInteriorShadow,
      colSunlitCrown
    );

    // Slice 3: Near foreground plush cumulus puffs (zooms outward fastest as we drop through!)
    float zoom3 = 1.0 / (1.0 + partProgress * 1.45);
    vec2 p3 = vec2(centered.x * 2.15, centered.y * 2.80) * zoom3 - wind * 1.3 + softWarp * 0.30 + vec2(73.2, 59.4);
    vec4 slice3 = sampleCloudSlice(
      p3,
      morphTime * 1.15,
      0.40,
      2.9,
      sunDir * 1.15,
      mix(colInteriorShadow, colSunlitCrown, 0.18),
      colSunlitCrown
    );

    // Composite the 3 volumetric cloud slices over the calm atmospheric sky
    vec3 sceneColor = mix(skyColor, slice1.rgb, slice1.a * 0.88);
    sceneColor = mix(sceneColor, slice2.rgb, slice2.a * 0.92);
    sceneColor = mix(sceneColor, slice3.rgb, slice3.a * 0.95);

    // Combined cloud puff thickness [0.0, 1.0]
    float cloudThickness = clamp(slice1.a * 0.35 + slice2.a * 0.55 + slice3.a * 0.70, 0.0, 1.0);

    // 5. Center-Outward Radial Cloud Rift Dispersal (Revealing Kirby in the Center First!)
    // holeRadius expands from -0.32 (100% solid at partProgress = 0) to 1.38 (past all corners at partProgress = 1)
    float holeRadius = mix(-0.32, 1.38, partProgress);

    // Thick cumulus puffs protrude organically inward into the expanding circular opening
    float distWithPuffs = distFromCenter + cloudThickness * 0.30 * (1.0 - partProgress * 0.35);

    // Strictly valid smoothstep (holeRadius < holeRadius + 0.32):
    // - Inside holeRadius: alpha = 0.0 (clear view of Kirby falling in the Hero section!)
    // - Between holeRadius and holeRadius + 0.32: soft, feathered cumulus puffs framing the opening!
    // - Outside holeRadius + 0.32: alpha = 1.0 (outer frame stays covered until the rift reaches it!)
    float riftAlpha = smoothstep(holeRadius, holeRadius + 0.32, distWithPuffs);
    float endFade   = 1.0 - smoothstep(0.86, 1.0, partProgress);

    float alpha = clamp(riftAlpha * endFade, 0.0, 1.0);

    if (alpha <= 0.002) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // Mie Forward-Scattering Silver Lining along the parting cloud ring
    float wispEdge = smoothstep(0.05, 0.45, alpha) * (1.0 - smoothstep(0.45, 0.92, alpha));
    sceneColor = mix(sceneColor, vec3(1.0, 0.996, 0.985), wispEdge * 0.45);

    // Output premultiplied alpha for seamless compositing over the live Hero section
    gl_FragColor = vec4(sceneColor * alpha, alpha);
  }
`;

// Helper: Convert hex color (#rrggbb) to linear RGB (matching THREE.Color)
function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = srgbToLinear(((num >> 16) & 255) / 255);
  const g = srgbToLinear(((num >> 8) & 255) / 255);
  const b = srgbToLinear((num & 255) / 255);
  return [r, g, b];
}

// Steady linear progression (0.68/sec * speed -> ~1.47s full transition)
// The S-curve easing is applied inside the shader via smoothstep(0.0, 1.0, 1.0 - uFade)
function stepFade(current: number, target: number, speed: number, dt: number): number {
  if (Math.abs(current - target) < 0.0005) return target;
  const dir = target > current ? 1 : -1;
  const step = dir * 0.68 * speed * dt;
  if (dir > 0) return Math.min(target, current + step);
  return Math.max(target, current + step);
}

export interface CloudShaderOverlayProps {
  fade: number;
  className?: string;
  zIndex?: number;
  skyColor?: string;
  /** Speed of the transition. Lower = slower, softer animation. (Default = 1.0) */
  transitionSpeed?: number;
}

export function CloudShaderOverlay({
  fade,
  className = "",
  zIndex = 50,
  skyColor = "#9bbbe1",
  transitionSpeed = 1.0,
}: CloudShaderOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  const fadeTargetRef = useRef(fade);
  const currentFadeRef = useRef(fade);
  const transitionSpeedRef = useRef(transitionSpeed);
  const skyColorRgbRef = useRef<[number, number, number]>(hexToLinearRgb(skyColor));
  const wakeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    fadeTargetRef.current = fade;
    wakeLoopRef.current?.();
  }, [fade]);

  useEffect(() => {
    transitionSpeedRef.current = transitionSpeed;
  }, [transitionSpeed]);

  useEffect(() => {
    skyColorRgbRef.current = hexToLinearRgb(skyColor);
    wakeLoopRef.current?.();
  }, [skyColor]);

  const initWebGL = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const gl =
      (canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" }) as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" }) as WebGLRenderingContext | null);
    if (!gl) return null;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, vertexShaderSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSrc);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return null;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, "uTime");
    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uFade = gl.getUniformLocation(program, "uFade");
    const uSkyColor = gl.getUniformLocation(program, "uSkyColor");

    return { gl, program, buffer, vs, fs, uTime, uResolution, uFade, uSkyColor };
  }, []);

  useEffect(() => {
    const ctx = initWebGL();
    if (!ctx) return;

    const { gl, program, buffer, vs, fs, uTime, uResolution, uFade, uSkyColor } = ctx;
    const canvas = canvasRef.current!;
    let active = true;
    let rafId: number | null = null;
    const startTime = performance.now();
    let lastTime = startTime;

    const rendererInfo = String(gl.getParameter(gl.RENDERER) || "");
    const isSoftwareRenderer = /SwiftShader|llvmpipe|Software/i.test(rendererInfo);

    const updateSize = () => {
      if (!canvas) return;
      const isMobile = window.innerWidth < 768;
      const maxDpr = isSoftwareRenderer ? 0.35 : isMobile ? 0.70 : 1.0;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(1, Math.round((canvas.clientWidth || window.innerWidth) * dpr));
      const h = Math.max(1, Math.round((canvas.clientHeight || window.innerHeight) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uResolution, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
    };

    updateSize();
    setCanvasReady(true);

    let lastDrawTime = 0;
    const minFrameInterval = isSoftwareRenderer ? 48 : 16;

    const renderFrame = (now: number) => {
      rafId = null;
      if (!active) return;

      if (now - lastDrawTime < minFrameInterval) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDrawTime = now;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const target = fadeTargetRef.current;
      const nextFade = stepFade(currentFadeRef.current, target, transitionSpeedRef.current, dt);
      currentFadeRef.current = nextFade;

      if (target === 0 && nextFade < 0.001) {
        currentFadeRef.current = 0;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return; // Sleep loop when fully transparent
      }

      const [r, g, b] = skyColorRgbRef.current;
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uFade, currentFadeRef.current);
      gl.uniform3f(uSkyColor, r, g, b);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      rafId = requestAnimationFrame(renderFrame);
    };

    const wake = () => {
      if (!active || rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    wakeLoopRef.current = wake;
    wake();

    const onResize = () => {
      updateSize();
      wake();
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      active = false;
      wakeLoopRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [initWebGL]);

  const needsBlocker = fade > 0.01 && !canvasReady;

  return (
    <div
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      style={{ zIndex }}
    >
      {needsBlocker && (
        <div
          className="absolute inset-0 w-full h-full bg-[#9bbbe1] dark:bg-[#0d1117]"
          style={{ background: skyColor, zIndex: 0 }}
        />
      )}

      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          zIndex: 1,
          pointerEvents: "none",
          background: "transparent",
          display: "block",
        }}
      />
    </div>
  );
}
