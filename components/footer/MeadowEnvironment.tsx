/* eslint-disable react/no-unknown-property */
"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

export const ROCK_PATHS = [
  "/models/rocks/rock_boulder.glb",
  "/models/rocks/rock_coast_1.glb",
  "/models/rocks/rock_coast_2.glb",
] as const;

// Kick off GLB fetches immediately when module evaluates so floating rocks load ahead of scroll
ROCK_PATHS.forEach((p) => useGLTF.preload(p));

export type MeadowMood = "dawn" | "golden" | "night";

export interface MeadowThemePalette {
  label: string;
  zenithHex: string;
  horizonHex: string;
  fogHex: string;
  rootHex: string;
  midHex: string;
  tipHex: string;
  glowHex: string;
  groundHex: string;
  fireflyHex: string;
  sunHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  rockTintHex: string;
}

export const MEADOW_THEMES: Record<MeadowMood, MeadowThemePalette> = {
  dawn: {
    label: "Dawn",
    zenithHex: "#041533",
    horizonHex: "#154e85",
    fogHex: "#0f3d6b",
    rootHex: "#031b16",
    midHex: "#0a4f38",
    tipHex: "#238c5a",
    glowHex: "#6ee7b7",
    groundHex: "#04221b",
    fireflyHex: "#e0f2fe",
    sunHex: "#bae6fd",
    sunIntensity: 1.65,
    hemiSkyHex: "#7dd3fc",
    hemiGroundHex: "#063327",
    hemiIntensity: 1.15,
    rockTintHex: "#1e3a34",
  },
  golden: {
    label: "Light",
    zenithHex: "#dbeafe",
    horizonHex: "#93c5fd",
    fogHex: "#bae6fd",
    rootHex: "#063022",
    midHex: "#116e4b",
    tipHex: "#38b877",
    glowHex: "#bbf7d0",
    groundHex: "#073828",
    fireflyHex: "#fef08a",
    sunHex: "#fffbeb",
    sunIntensity: 2.15,
    hemiSkyHex: "#e0f2fe",
    hemiGroundHex: "#0b4632",
    hemiIntensity: 1.45,
    rockTintHex: "#295244",
  },
  night: {
    label: "Dark",
    zenithHex: "#041533",
    horizonHex: "#0c3566",
    fogHex: "#092b54",
    rootHex: "#021614",
    midHex: "#084436",
    tipHex: "#1f8258",
    glowHex: "#6ee7b7",
    groundHex: "#031d19",
    fireflyHex: "#a7f3d0",
    sunHex: "#7dd3fc",
    sunIntensity: 1.45,
    hemiSkyHex: "#38bdf8",
    hemiGroundHex: "#042622",
    hemiIntensity: 1.05,
    rockTintHex: "#172e2b",
  },
};

// air.inc-inspired forward-sloping hillside with twin rolling mounds and a center cradle valley
export function getMeadowHeight(x: number, z: number): number {
  // Steady hillside climb from bottom of screen (z = +2.6 -> y = -0.52) up to the main crest (z = -2.6 -> y = +0.36)
  const ridgeClimb = Math.exp(-Math.pow((z + 2.6) / 3.8, 2)) * 0.98 - 0.62;
  const leftHill = Math.exp(-Math.pow((x + 3.9) / 3.1, 2) - Math.pow((z + 2.2) / 3.8, 2)) * 0.56;
  const rightHill = Math.exp(-Math.pow((x - 4.1) / 3.3, 2) - Math.pow((z + 2.3) / 3.8, 2)) * 0.66;
  const gentleRoll =
    Math.sin(x * 0.42 + 0.3) * Math.cos(z * 0.32 - 0.2) * 0.05 +
    Math.cos(x * 0.25) * 0.04;
  return ridgeClimb + leftHill + rightHill + gentleRoll;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSilkyBladeGeometry(baseHalfW = 0.0115, height = 0.28): THREE.BufferGeometry {
  const segs = 3;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const v = i / segs;
    const y = v * height;
    const zCurve = v * v * 0.045;
    const halfW = baseHalfW * Math.pow(1 - v * 0.94, 0.78);

    positions.push(-halfW, y, zCurve);
    positions.push(halfW, y, zCurve);
    uvs.push(0, v);
    uvs.push(1, v);

    if (i < segs) {
      const r0 = i * 2;
      const r1 = (i + 1) * 2;
      indices.push(r0, r0 + 1, r1);
      indices.push(r0 + 1, r1 + 1, r1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 7-segment sinuous underwater ribbon-kelp / seagrass frond geometry with gently scalloped edges.
 */
function buildSeaweedRibbonGeometry(baseHalfW = 0.022, height = 0.72): THREE.BufferGeometry {
  const segs = 7;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const v = i / segs;
    const y = v * height;
    const waveMargin = 1.0 + 0.22 * Math.sin(v * Math.PI * 5.0);
    const halfW = baseHalfW * waveMargin * Math.pow(1 - v * 0.92, 0.65);
    const zCurve = Math.sin(v * Math.PI * 2.0) * 0.018;

    positions.push(-halfW, y, zCurve);
    positions.push(halfW, y, zCurve);
    uvs.push(0, v);
    uvs.push(1, v);

    if (i < segs) {
      const r0 = i * 2;
      const r1 = (i + 1) * 2;
      indices.push(r0, r0 + 1, r1);
      indices.push(r0 + 1, r1 + 1, r1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Merge 6 open saucer-shaped wildflower petals at grass-tip height (sits naturally inside the grass rather than on tall poles)
function buildFlowerCrownGeometry(): THREE.BufferGeometry {
  const petalCount = 6;
  const basePetal = new THREE.SphereGeometry(0.016, 4, 3);
  basePetal.scale(0.68, 1.25, 0.24);
  basePetal.rotateX(1.15);
  basePetal.translate(0, 0.006, 0.018);

  const posAttr = basePetal.getAttribute("position");
  const normAttr = basePetal.getAttribute("normal");
  const idxAttr = basePetal.getIndex();
  const vPerPetal = posAttr.count;
  const iPerPetal = idxAttr ? idxAttr.count : 0;

  const positions = new Float32Array(vPerPetal * petalCount * 3);
  const normals = new Float32Array(vPerPetal * petalCount * 3);
  const indices = new Uint16Array(iPerPetal * petalCount);

  const rotMat = new THREE.Matrix4();
  const normMat = new THREE.Matrix3();
  const vTmp = new THREE.Vector3();
  const nTmp = new THREE.Vector3();

  for (let k = 0; k < petalCount; k++) {
    const angle = (k * Math.PI * 2) / petalCount;
    rotMat.makeRotationY(angle);
    normMat.getNormalMatrix(rotMat);

    for (let v = 0; v < vPerPetal; v++) {
      vTmp.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v)).applyMatrix4(rotMat);
      nTmp.set(normAttr.getX(v), normAttr.getY(v), normAttr.getZ(v)).applyMatrix3(normMat).normalize();

      const outIdx = (k * vPerPetal + v) * 3;
      positions[outIdx] = vTmp.x;
      positions[outIdx + 1] = vTmp.y + 0.16;
      positions[outIdx + 2] = vTmp.z;

      normals[outIdx] = nTmp.x;
      normals[outIdx + 1] = nTmp.y;
      normals[outIdx + 2] = nTmp.z;
    }

    if (idxAttr) {
      const baseV = k * vPerPetal;
      const baseI = k * iPerPetal;
      for (let j = 0; j < iPerPetal; j++) {
        indices[baseI + j] = idxAttr.getX(j) + baseV;
      }
    }
  }

  basePetal.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

const GRASS_VERT = /* glsl */ `
  attribute vec3 aOffset;
  attribute float aScale;
  attribute float aRotY;
  attribute float aPhase;
  attribute float aLean;
  attribute float aTint;

  uniform float uTime;
  uniform vec2 uCursorXZ;
  uniform float uCursorActive;

  varying float vHeight;
  varying float vShade;
  varying float vCursorGlow;
  varying float vTint;
  varying float vViewDist;

  void main() {
    float hNorm = uv.y;
    vHeight = hNorm;
    vTint = aTint;

    vec4 baseCam = viewMatrix * vec4(aOffset, 1.0);
    float dist = -baseCam.z;
    vViewDist = dist;
    float widthBoost = 1.0 + clamp((dist - 2.0) * 0.085, 0.0, 0.85);

    float c = cos(aRotY);
    float s = sin(aRotY);
    vec3 scaledPos = vec3(position.x * widthBoost, position.y * aScale, position.z);
    vec3 local = vec3(
      scaledPos.x * c - scaledPos.z * s,
      scaledPos.y,
      scaledPos.x * s + scaledPos.z * c
    );

    vec3 worldBase = aOffset;

    float gust = sin(uTime * 1.15 + worldBase.x * 0.42 + worldBase.z * 0.34 + aPhase);
    float fineRipple = cos(uTime * 2.15 + worldBase.x * 0.95 - worldBase.z * 0.75 + aPhase * 1.4);
    float bendFactor = hNorm * hNorm;
    float windPush = (gust * 0.065 + fineRipple * 0.022 + 0.018) * bendFactor;
    float currentWave = sin(uTime * 0.95 - hNorm * 3.0 + worldBase.x * 0.48 + worldBase.z * 0.36 + aPhase) * 0.024 * bendFactor;

    local.x += windPush * 0.85 + currentWave * 0.75 + aLean * bendFactor;
    local.z += windPush * 0.28 + currentWave * 0.35;
    local.y -= abs(windPush) * 0.08;

    vec2 toBlade = worldBase.xz - uCursorXZ;
    float dCursor = length(toBlade);
    float push = (1.0 - smoothstep(0.15, 1.65, dCursor)) * uCursorActive;
    vec2 pushDir = dCursor > 0.001 ? toBlade / dCursor : vec2(1.0, 0.0);
    local.xz += pushDir * push * 0.24 * bendFactor;
    local.y -= push * 0.06 * bendFactor;
    vCursorGlow = push;

    vShade = clamp(0.68 + gust * 0.18 + hNorm * 0.22, 0.45, 1.15);

    vec4 worldPos = vec4(worldBase + local, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GRASS_FRAG = /* glsl */ `
  uniform vec3 uRootColor;
  uniform vec3 uMidColor;
  uniform vec3 uTipColor;
  uniform vec3 uGlowColor;
  uniform vec3 uFogColor;

  varying float vHeight;
  varying float vShade;
  varying float vCursorGlow;
  varying float vTint;
  varying float vViewDist;

  void main() {
    vec3 col = mix(uRootColor, uMidColor, smoothstep(0.0, 0.55, vHeight));
    col = mix(col, uTipColor, smoothstep(0.48, 1.0, vHeight));

    vec3 subtleShift = mix(vec3(0.95, 0.99, 1.03), vec3(1.03, 1.02, 0.96), vTint);
    col *= subtleShift * vShade;

    col = mix(col, uGlowColor, clamp(vCursorGlow * vHeight * 0.42, 0.0, 0.55));

    float skyHaze = smoothstep(5.8, 13.8, vViewDist) * (0.28 + vHeight * 0.48);
    col = mix(col, uFogColor, clamp(skyHaze, 0.0, 0.82));

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Slender swaying underwater ribbon-kelp / seaweed fronds anchored along the rolling hills
const SEAWEED_VERT = /* glsl */ `
  attribute vec3 aOffset;
  attribute float aScale;
  attribute float aRotY;
  attribute float aPhase;
  attribute float aTint;

  uniform float uTime;
  uniform vec2 uCursorXZ;
  uniform float uCursorActive;

  varying float vHeight;
  varying float vU;
  varying float vShade;
  varying float vCursorGlow;
  varying float vTint;
  varying float vViewDist;

  void main() {
    float hNorm = uv.y;
    vHeight = hNorm;
    vU = uv.x;
    vTint = aTint;

    vec4 baseCam = viewMatrix * vec4(aOffset, 1.0);
    float dist = -baseCam.z;
    vViewDist = dist;
    float widthBoost = 1.0 + clamp((dist - 2.4) * 0.06, 0.0, 0.65);

    float c = cos(aRotY);
    float s = sin(aRotY);
    vec3 scaledPos = vec3(position.x * widthBoost, position.y * aScale, position.z);
    vec3 local = vec3(
      scaledPos.x * c - scaledPos.z * s,
      scaledPos.y,
      scaledPos.x * s + scaledPos.z * c
    );

    vec3 worldBase = aOffset;
    float sWave = sin(uTime * 0.88 - hNorm * 4.4 + worldBase.x * 0.45 + aPhase);
    float crossWave = cos(uTime * 0.64 - hNorm * 2.8 + worldBase.z * 0.40 + aPhase * 1.3);
    float swayAmp = pow(hNorm, 1.15) * (0.095 + 0.035 * aTint);

    local.x += sWave * swayAmp;
    local.z += crossWave * swayAmp * 0.55;
    local.y -= abs(sWave) * 0.04 * hNorm;

    vec2 toFrond = worldBase.xz - uCursorXZ;
    float dCursor = length(toFrond);
    float push = (1.0 - smoothstep(0.18, 1.75, dCursor)) * uCursorActive;
    vec2 pushDir = dCursor > 0.001 ? toFrond / dCursor : vec2(1.0, 0.0);
    local.xz += pushDir * push * 0.34 * hNorm * hNorm;
    vCursorGlow = push;

    vShade = clamp(0.66 + sWave * 0.22 + hNorm * 0.26, 0.45, 1.18);

    vec4 worldPos = vec4(worldBase + local, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SEAWEED_FRAG = /* glsl */ `
  uniform vec3 uRootColor;
  uniform vec3 uMidColor;
  uniform vec3 uTipColor;
  uniform vec3 uGlowColor;
  uniform vec3 uFogColor;

  varying float vHeight;
  varying float vU;
  varying float vShade;
  varying float vCursorGlow;
  varying float vTint;
  varying float vViewDist;

  void main() {
    vec3 col = mix(uRootColor, uMidColor, smoothstep(0.0, 0.48, vHeight));
    col = mix(col, uTipColor, smoothstep(0.45, 1.0, vHeight));

    vec3 seaShift = mix(vec3(0.90, 1.02, 1.05), vec3(0.98, 1.04, 0.94), vTint);
    col *= seaShift * vShade;

    // Translucent ribbon edge highlight catching backlit water glow
    float edgeRim = pow(abs(vU - 0.5) * 2.0, 1.6) * vHeight;
    col = mix(col, uGlowColor, clamp(edgeRim * 0.34 + vCursorGlow * vHeight * 0.46, 0.0, 0.65));

    float skyHaze = smoothstep(5.4, 13.5, vViewDist) * (0.30 + vHeight * 0.52);
    col = mix(col, uFogColor, clamp(skyHaze, 0.0, 0.84));

    gl_FragColor = vec4(col, 0.95);
  }
`;

// Subtle slow-rising micro-bubbles above the seagrass hills
const BUBBLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float rise = mod(uTime * (0.22 + fract(aPhase) * 0.16) + aPhase * 3.0, 3.2);
    pos.y += rise;
    pos.x += sin(uTime * 1.15 + aPhase * 6.283 + rise * 2.2) * 0.08;
    vAlpha = smoothstep(0.0, 0.45, rise) * (1.0 - smoothstep(2.2, 3.2, rise));

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * (15.0 / max(1.4, -mvPos.z)), 2.5, 18.0);
  }
`;

const BUBBLE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float rim = smoothstep(0.52, 0.88, r) * smoothstep(1.0, 0.86, r);
    float glint = exp(-length(p - vec2(-0.32, 0.32)) * 4.5);
    vec3 col = mix(uColor, vec3(1.0), 0.45);
    float alpha = (rim * 0.65 + glint * 0.72) * vAlpha * 0.44;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// GlimmerVale-inspired Chromatic-Fringed Bokeh & Defocused Daisy Sprite Shader
const FIREFLY_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  varying float vPulse;
  varying float vSeed;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.85 + aPhase) * 0.14;
    pos.x += cos(uTime * 0.55 + aPhase * 1.3) * 0.09;
    vPulse = 0.58 + 0.42 * sin(uTime * 1.85 + aPhase * 2.1);
    vSeed = fract(aPhase * 0.3183099);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * (18.5 / max(1.2, -mvPos.z)), 5.0, 42.0);
  }
`;

const FIREFLY_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vPulse;
  varying float vSeed;

  vec3 iridescence(float t) {
    return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    vec2 p = (gl_PointCoord - vec2(0.5)) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    // 28% of sprites render as GlimmerVale defocused foreground daisy heads with lavender-white petals & warm orange-gold heart
    if (vSeed > 0.72) {
      float a = atan(p.y, p.x);
      float petals = 0.5 + 0.5 * cos(a * 11.0 + vSeed * 6.283);
      float outerR = mix(0.64, 0.94, petals);
      float petalMask = smoothstep(outerR, outerR - 0.32, r) * smoothstep(0.16, 0.30, r);
      float coreMask = smoothstep(0.32, 0.12, r);

      vec3 petalCol = mix(vec3(0.95, 0.93, 1.0), vec3(0.76, 0.72, 0.96), smoothstep(0.28, 0.92, r));
      vec3 coreCol  = mix(vec3(0.92, 0.36, 0.18), vec3(1.0, 0.78, 0.35), smoothstep(0.28, 0.0, r));
      vec3 daisyCol = petalCol * petalMask + coreCol * coreMask;
      float daisyAlpha = clamp(petalMask * 0.82 + coreMask * 0.95, 0.0, 1.0) * vPulse * 0.86;
      if (daisyAlpha < 0.01) discard;
      gl_FragColor = vec4(daisyCol, daisyAlpha);
      return;
    }

    // GlimmerVale chromatic-fringed iridescent bokeh disc (RGB disc radius offset for dreamy lens fringing)
    float dR = smoothstep(1.0, 0.58, r * 0.94);
    float dG = smoothstep(1.0, 0.58, r * 1.00);
    float dB = smoothstep(1.0, 0.58, r * 1.07);
    float rim = smoothstep(0.50, 0.84, r) * smoothstep(1.0, 0.80, r);

    vec3 iri = iridescence(vSeed * 2.3 + r * 0.45);
    vec3 baseCol = mix(uColor, iri, 0.48);
    vec3 col = baseCol * vec3(dR, dG, dB) + iri * rim * 0.65;
    float alpha = max(max(dR, dG), dB) * vPulse * 0.78;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// GlimmerVale Iridescent Hill-Crest Glitter Ribbon & 4-Point Star Glint Shader
const GLITTER_VERT = /* glsl */ `
  attribute float aCrest;
  attribute float aSeed;
  uniform float uTime;
  uniform vec2 uCursorXZ;
  uniform float uCursorActive;

  varying float vCrest;
  varying float vSeed;
  varying float vTwinkle;
  varying float vDistFade;

  void main() {
    vCrest = aCrest;
    vSeed = aSeed;

    vec3 pos = position;
    float sway = sin(uTime * 1.25 + pos.x * 0.55 + pos.z * 0.45 + aSeed * 6.283) * 0.035;
    pos.x += sway;
    pos.y += cos(uTime * 1.6 + aSeed * 12.56) * 0.018;

    vec2 toPt = pos.xz - uCursorXZ;
    float dCursor = length(toPt);
    float push = (1.0 - smoothstep(0.15, 1.65, dCursor)) * uCursorActive;
    pos.y += push * 0.08;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = -mvPos.z;
    vDistFade = smoothstep(14.5, 2.2, dist);

    float tw = 0.55 + 0.45 * sin(uTime * (1.8 + fract(aSeed * 7.13) * 2.4) + aSeed * 25.13);
    vTwinkle = pow(tw, 1.6) + push * 0.45;

    float baseSize = mix(2.2, 5.8, pow(aCrest, 1.5)) * mix(0.75, 1.35, fract(aSeed * 13.7));
    gl_PointSize = clamp(baseSize * (11.0 / max(1.2, dist)), 1.5, 18.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLITTER_FRAG = /* glsl */ `
  varying float vCrest;
  varying float vSeed;
  varying float vTwinkle;
  varying float vDistFade;

  vec3 iridescence(float t) {
    return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q) * 2.0;
    if (d > 1.0) discard;

    float core = exp(-d * d * 5.2);
    float halo = smoothstep(1.0, 0.0, d) * 0.45;

    // 4-ray star glints on brightest crest sparkles (from GlimmerVale GLITTER_FS)
    float crossGlint = 0.0;
    if (vSeed > 0.72) {
      crossGlint = (exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.0) +
                    exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.0)) * 0.62;
    }

    // Warm peach/gold along upper hill crest -> magenta/violet down the slope + 20% cool cyan/emerald dots
    float hue = mix(0.82, 0.08, vCrest) + (vSeed - 0.5) * 0.22;
    vec3 iri = iridescence(hue);
    float isCool = step(0.80, fract(vSeed * 7.3));
    iri = mix(iri, iridescence(hue + 0.45), isCool * 0.72);

    vec3 col = mix(iri, vec3(1.0, 0.96, 0.90), core * 0.58);
    float alpha = clamp((core + halo + crossGlint) * (0.32 + 0.68 * pow(vCrest, 1.35)) * vTwinkle * vDistFade, 0.0, 0.95);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface FlowerSeed {
  id: string;
  position: [number, number, number];
  normal?: [number, number, number];
  color: string;
  scale: number;
  baseOpen: number;
}

const MAX_TOTAL_FLOWERS = 100;

// Batched 3-draw-call instanced meadow wildflowers (eliminates 450+ individual React/Three meshes)
function InstancedMeadowFlowers({
  flowers,
  cursorXZRef,
  cursorActiveRef,
}: {
  flowers: FlowerSeed[];
  cursorXZRef: React.MutableRefObject<THREE.Vector2>;
  cursorActiveRef: React.MutableRefObject<number>;
}) {
  const stemRef = useRef<THREE.InstancedMesh>(null);
  const centerRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const openStatesRef = useRef<Float32Array>(new Float32Array(MAX_TOTAL_FLOWERS));
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  const geometries = useMemo(() => {
    const stem = new THREE.CylinderGeometry(0.0035, 0.0055, 0.16, 5);
    stem.translate(0, 0.08, 0);

    const center = new THREE.SphereGeometry(0.012, 7, 6);
    center.translate(0, 0.165, 0);

    const crown = buildFlowerCrownGeometry();
    return { stem, center, crown };
  }, []);

  useEffect(() => {
    return () => {
      geometries.stem.dispose();
      geometries.center.dispose();
      geometries.crown.dispose();
    };
  }, [geometries]);

  const count = Math.min(MAX_TOTAL_FLOWERS, flowers.length);

  // Sync per-instance petal colors & initial open levels whenever flower count updates
  useEffect(() => {
    const crownMesh = crownRef.current;
    if (!crownMesh) return;
    for (let i = 0; i < count; i++) {
      tmpCol.set(flowers[i].color);
      crownMesh.setColorAt(i, tmpCol);
      if (openStatesRef.current[i] === 0) {
        openStatesRef.current[i] = flowers[i].baseOpen;
      }
    }
    if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;

    if (stemRef.current) stemRef.current.count = count;
    if (centerRef.current) centerRef.current.count = count;
    crownMesh.count = count;
  }, [flowers, count, tmpCol]);

  useFrame(({ clock }, delta) => {
    const stems = stemRef.current;
    const centers = centerRef.current;
    const crowns = crownRef.current;
    if (!stems || !centers || !crowns || count === 0) return;

    const t = clock.getElapsedTime();
    const lerpK = 1 - Math.exp(-delta * 6.0);
    const cx = cursorXZRef.current.x;
    const cz = cursorXZRef.current.y;
    const active = cursorActiveRef.current > 0.1;

    for (let i = 0; i < count; i++) {
      const fl = flowers[i];
      let hoverBoost = 0;
      if (active) {
        const dCursor = Math.hypot(fl.position[0] - cx, fl.position[2] - cz);
        if (dCursor < 2.2) hoverBoost = 1 - dCursor / 2.2;
      }
      const targetOpen = Math.min(1.12, fl.baseOpen + hoverBoost * 0.85);
      const curOpen = THREE.MathUtils.lerp(openStatesRef.current[i], targetOpen, lerpK);
      openStatesRef.current[i] = curOpen;

      const sway = Math.sin(t * 1.65 + fl.position[0] * 1.2 + fl.position[2]) * 0.085;
      const s = fl.scale * (0.52 + curOpen * 0.58);

      dummy.position.set(fl.position[0], fl.position[1], fl.position[2]);
      dummy.rotation.set(0, 0, sway);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();

      stems.setMatrixAt(i, dummy.matrix);
      centers.setMatrixAt(i, dummy.matrix);
      crowns.setMatrixAt(i, dummy.matrix);
    }

    stems.instanceMatrix.needsUpdate = true;
    centers.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh
        ref={stemRef}
        args={[geometries.stem, undefined, MAX_TOTAL_FLOWERS]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#16a34a" roughness={0.82} />
      </instancedMesh>
      <instancedMesh
        ref={centerRef}
        args={[geometries.center, undefined, MAX_TOTAL_FLOWERS]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          color="#fef08a"
          emissive="#facc15"
          emissiveIntensity={0.85}
          roughness={0.42}
        />
      </instancedMesh>
      <instancedMesh
        ref={crownRef}
        args={[geometries.crown, undefined, MAX_TOTAL_FLOWERS]}
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.42} />
      </instancedMesh>
    </group>
  );
}

interface FloatingRockSpec {
  path: string;
  position: [number, number, number];
  scale: number;
  floatAmp: number;
  floatSpeed: number;
  rotSpeed: number;
  phase: number;
}

const sharedCrownGeoCache = { geo: null as THREE.BufferGeometry | null };
function getSharedCrownGeo() {
  if (!sharedCrownGeoCache.geo) sharedCrownGeoCache.geo = buildFlowerCrownGeometry();
  return sharedCrownGeoCache.geo;
}

function SingleFloatingRockInner({
  spec,
  mood,
}: {
  spec: FloatingRockSpec;
  mood: MeadowMood;
}) {
  const { scene } = useGLTF(spec.path);
  const groupRef = useRef<THREE.Group>(null);
  const tuftInstRef = useRef<THREE.InstancedMesh>(null);
  const crownInstRef = useRef<THREE.InstancedMesh>(null);
  const targetRockColor = useMemo(
    () => new THREE.Color(MEADOW_THEMES[mood].rockTintHex),
    [mood],
  );

  const rockData = useMemo(() => {
    let found: THREE.Mesh | null = null;
    scene.traverse((o) => {
      if (!found && (o as THREE.Mesh).isMesh) found = o as THREE.Mesh;
    });
    if (!found) return null;

    const m = found as THREE.Mesh;
    const rawMat = Array.isArray(m.material) ? m.material[0] : m.material;
    const mat =
      rawMat instanceof THREE.MeshStandardMaterial
        ? rawMat.clone()
        : new THREE.MeshStandardMaterial({ color: "#94a398", roughness: 0.85 });
    mat.map = null;
    mat.normalMap = null;
    mat.roughnessMap = null;
    mat.aoMap = null;
    mat.color = new THREE.Color(MEADOW_THEMES.dawn.rockTintHex);
    mat.roughness = 0.88;
    mat.metalness = 0.03;
    mat.flatShading = false;
    mat.needsUpdate = true;

    const posAttr = m.geometry.getAttribute("position");
    const normAttr = m.geometry.getAttribute("normal");
    const rand = mulberry32(Math.round(Math.abs(spec.phase * 1000)) + 29);
    const grassMatrices: THREE.Matrix4[] = [];
    const flowerMatrices: THREE.Matrix4[] = [];
    const flowerColors: string[] = [];
    const palette = ["#fde047", "#f9a8d4", "#c4b5fd", "#7dd3fc"];

    if (posAttr && normAttr) {
      const dummy = new THREE.Object3D();
      const up = new THREE.Vector3(0, 1, 0);
      const nVec = new THREE.Vector3();
      const total = posAttr.count;
      const step = Math.max(1, Math.floor(total / 340));
      for (let i = 0; i < total && grassMatrices.length < 150; i += step) {
        const ny = normAttr.getY(i);
        if (ny < 0.45) continue;
        const px = posAttr.getX(i);
        const py = posAttr.getY(i);
        const pz = posAttr.getZ(i);
        nVec.set(normAttr.getX(i), ny, normAttr.getZ(i)).normalize();

        dummy.position.set(px, py - 0.012, pz);
        dummy.quaternion.setFromUnitVectors(up, nVec);
        dummy.rotateY(rand() * Math.PI * 2);
        const s = 0.65 + rand() * 0.6;
        dummy.scale.set(s * 0.95, s * 0.68, s * 0.95);
        dummy.updateMatrix();
        grassMatrices.push(dummy.matrix.clone());

        if (flowerMatrices.length < 4 && rand() > 0.76) {
          dummy.position.set(px, py - 0.02, pz);
          dummy.quaternion.setFromUnitVectors(up, nVec);
          const fs = 0.75 + rand() * 0.35;
          dummy.scale.setScalar(fs);
          dummy.updateMatrix();
          flowerMatrices.push(dummy.matrix.clone());
          flowerColors.push(palette[flowerMatrices.length % palette.length]);
        }
      }
    }

    return {
      geometry: m.geometry,
      material: mat,
      grassMatrices,
      flowerMatrices,
      flowerColors,
    };
  }, [scene, spec.phase]);

  const bladeGeo = useMemo(() => buildSilkyBladeGeometry(0.011, 0.44), []);
  const crownGeo = useMemo(() => getSharedCrownGeo(), []);

  useEffect(() => {
    if (tuftInstRef.current && rockData) {
      rockData.grassMatrices.forEach((mat, i) => {
        tuftInstRef.current?.setMatrixAt(i, mat);
      });
      tuftInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (crownInstRef.current && rockData) {
      const col = new THREE.Color();
      rockData.flowerMatrices.forEach((mat, i) => {
        crownInstRef.current?.setMatrixAt(i, mat);
        col.set(rockData.flowerColors[i]);
        crownInstRef.current?.setColorAt(i, col);
      });
      crownInstRef.current.instanceMatrix.needsUpdate = true;
      if (crownInstRef.current.instanceColor) {
        crownInstRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [rockData]);

  useEffect(() => {
    return () => {
      rockData?.material.dispose();
      bladeGeo.dispose();
    };
  }, [rockData, bladeGeo]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y =
        spec.position[1] + Math.sin(t * spec.floatSpeed + spec.phase) * spec.floatAmp;
      groupRef.current.rotation.y = spec.phase + t * spec.rotSpeed;
      groupRef.current.rotation.z = Math.sin(t * 0.5 + spec.phase) * 0.05;
    }
    if (rockData) {
      rockData.material.color.lerp(targetRockColor, Math.min(1, delta * 4));
    }
  });

  if (!rockData) return null;

  return (
    <group ref={groupRef} position={spec.position} scale={spec.scale}>
      <mesh geometry={rockData.geometry} material={rockData.material} />
      {rockData.grassMatrices.length > 0 && (
        <instancedMesh
          ref={tuftInstRef}
          args={[bladeGeo, undefined, rockData.grassMatrices.length]}
        >
          <meshStandardMaterial
            color="#34d399"
            emissive="#064e3b"
            emissiveIntensity={0.28}
            roughness={0.72}
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      )}
      {rockData.flowerMatrices.length > 0 && (
        <instancedMesh
          ref={crownInstRef}
          args={[crownGeo, undefined, rockData.flowerMatrices.length]}
        >
          <meshStandardMaterial roughness={0.45} />
        </instancedMesh>
      )}
    </group>
  );
}

interface MeadowEnvironmentProps {
  mood: MeadowMood;
  cursorXZRef: React.MutableRefObject<THREE.Vector2>;
  cursorActiveRef: React.MutableRefObject<number>;
  scrollProgressRef: React.MutableRefObject<number>;
  extraFlowers: FlowerSeed[];
  onMeadowClick: (pt: THREE.Vector3) => void;
}

export default function MeadowEnvironment({
  mood,
  cursorXZRef,
  cursorActiveRef,
  scrollProgressRef,
  extraFlowers,
  onMeadowClick,
}: MeadowEnvironmentProps) {
  const meadowGroupRef = useRef<THREE.Group>(null);
  const grassShaderRef = useRef<THREE.ShaderMaterial>(null);
  const seaweedShaderRef = useRef<THREE.ShaderMaterial>(null);
  const bubbleShaderRef = useRef<THREE.ShaderMaterial>(null);
  const groundMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const firefliesRef = useRef<THREE.Points>(null);
  const fireflyShaderRef = useRef<THREE.ShaderMaterial>(null);
  const glitterShaderRef = useRef<THREE.ShaderMaterial>(null);
  const smoothScrollRef = useRef(1);

  const groundGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(34, 24, 68, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 2.0;
      pos.setZ(i, z);
      pos.setY(i, getMeadowHeight(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const canopyHitGeo = useMemo(() => {
    const geo = groundGeo.clone();
    geo.translate(0, 0.24, 0);
    return geo;
  }, [groundGeo]);

  const bladeGeo = useMemo(() => buildSilkyBladeGeometry(0.0115, 0.28), []);
  const seaweedRibbonGeo = useMemo(() => buildSeaweedRibbonGeometry(0.022, 0.72), []);

  // 16,000 silky grass/seagrass strands across the forward-sloping hillside
  const { grassGeo } = useMemo(() => {
    const count = 16000;
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.index = bladeGeo.index;
    instGeo.attributes.position = bladeGeo.attributes.position;
    instGeo.attributes.uv = bladeGeo.attributes.uv;

    const offsets = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const rots = new Float32Array(count);
    const phases = new Float32Array(count);
    const leans = new Float32Array(count);
    const tints = new Float32Array(count);

    const rand = mulberry32(90210);
    for (let i = 0; i < count; i++) {
      const depthT = Math.pow(rand(), 1.08);
      const gz = 2.65 - depthT * 10.2;
      const spreadX = 6.8 + depthT * 9.8;
      const gx = (rand() - 0.5) * spreadX * 2;
      const gy = getMeadowHeight(gx, gz);

      offsets[i * 3] = gx;
      offsets[i * 3 + 1] = gy - 0.015;
      offsets[i * 3 + 2] = gz;

      scales[i] = 0.72 + rand() * 0.58;
      rots[i] = (rand() - 0.5) * 0.75;
      phases[i] = rand() * Math.PI * 2;
      leans[i] = (rand() - 0.5) * 0.14;
      tints[i] = rand();
    }

    instGeo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 3));
    instGeo.setAttribute("aScale", new THREE.InstancedBufferAttribute(scales, 1));
    instGeo.setAttribute("aRotY", new THREE.InstancedBufferAttribute(rots, 1));
    instGeo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    instGeo.setAttribute("aLean", new THREE.InstancedBufferAttribute(leans, 1));
    instGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tints, 1));
    instGeo.instanceCount = count;

    return { grassGeo: instGeo };
  }, [bladeGeo]);

  // 160 tall sinuous seaweed/kelp fronds framing the outer hillside mounds while keeping the sleeping astronaut valley open
  const { seaweedGeo } = useMemo(() => {
    const count = 160;
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.index = seaweedRibbonGeo.index;
    instGeo.attributes.position = seaweedRibbonGeo.attributes.position;
    instGeo.attributes.uv = seaweedRibbonGeo.attributes.uv;

    const offsets = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const rots = new Float32Array(count);
    const phases = new Float32Array(count);
    const tints = new Float32Array(count);

    const rand = mulberry32(5150);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const depthT = Math.pow(rand(), 0.95);
      const gz = 1.3 - depthT * 7.2;
      // Frame the outer slopes and background ridge behind the center valley
      const gx = gz < -3.8
        ? (rand() - 0.5) * 14.2
        : side * (2.25 + rand() * (5.2 + depthT * 4.5));
      const gy = getMeadowHeight(gx, gz);

      offsets[i * 3] = gx;
      offsets[i * 3 + 1] = gy - 0.03;
      offsets[i * 3 + 2] = gz;

      scales[i] = 0.65 + rand() * 0.72;
      rots[i] = (rand() - 0.5) * 1.4;
      phases[i] = rand() * Math.PI * 2;
      tints[i] = rand();
    }

    instGeo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 3));
    instGeo.setAttribute("aScale", new THREE.InstancedBufferAttribute(scales, 1));
    instGeo.setAttribute("aRotY", new THREE.InstancedBufferAttribute(rots, 1));
    instGeo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    instGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tints, 1));
    instGeo.instanceCount = count;

    return { seaweedGeo: instGeo };
  }, [seaweedRibbonGeo]);

  const initialTheme = MEADOW_THEMES.dawn;
  const createFoliageUniforms = () => ({
    uTime: { value: 0 },
    uCursorXZ: { value: new THREE.Vector2(99, 99) },
    uCursorActive: { value: 0 },
    uRootColor: { value: new THREE.Color(initialTheme.rootHex) },
    uMidColor: { value: new THREE.Color(initialTheme.midHex) },
    uTipColor: { value: new THREE.Color(initialTheme.tipHex) },
    uGlowColor: { value: new THREE.Color(initialTheme.glowHex) },
    uFogColor: { value: new THREE.Color(initialTheme.fogHex) },
  });
  const grassUniforms = useMemo(createFoliageUniforms, [initialTheme]);
  const seaweedUniforms = useMemo(createFoliageUniforms, [initialTheme]);

  const fireflyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(initialTheme.fireflyHex) },
    }),
    [initialTheme],
  );
  const bubbleUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(initialTheme.fireflyHex) },
    }),
    [initialTheme],
  );

  const glitterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCursorXZ: { value: new THREE.Vector2(99, 99) },
      uCursorActive: { value: 0 },
    }),
    [],
  );

  // GlimmerVale 3,240-point Iridescent Hill-Crest Glitter Ribbons strung along the twin rolling hillside crests
  const { glitterPositions, glitterCrests, glitterSeeds } = useMemo(() => {
    const rows = 18;
    const cols = 180;
    const total = rows * cols;
    const pos = new Float32Array(total * 3);
    const crests = new Float32Array(total);
    const seeds = new Float32Array(total);
    const rand = mulberry32(424242);

    let ptr = 0;
    for (let r = 0; r < rows; r++) {
      const rowNorm = r / (rows - 1);
      // Concentrate rows near the upper backlit hillside crest (z ~ -2.8 to +0.8) using pow(rowNorm, 1.55) like GlimmerVale
      const crestWeight = 1.0 - Math.pow(rowNorm, 1.55);
      const baseZ = -3.4 + Math.pow(rowNorm, 1.45) * 4.6;

      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1);
        const x = (u - 0.5) * 16.5 + (rand() - 0.5) * 0.12;
        const z = baseZ + (rand() - 0.5) * 0.14;
        const y = getMeadowHeight(x, z);

        // Boost crest brilliance along the left & right rolling mounds and upper ridge shoulder
        const hillShoulder = Math.max(
          Math.exp(-Math.pow((x + 3.9) / 2.8, 2)),
          Math.exp(-Math.pow((x - 4.1) / 3.0, 2)),
        );
        const crest = Math.min(1.0, crestWeight * (0.58 + 0.42 * hillShoulder));

        pos[ptr * 3] = x;
        pos[ptr * 3 + 1] = y + 0.05 + crest * 0.16 + (rand() - 0.5) * 0.03;
        pos[ptr * 3 + 2] = z;
        crests[ptr] = crest;
        seeds[ptr] = rand();
        ptr++;
      }
    }

    return { glitterPositions: pos, glitterCrests: crests, glitterSeeds: seeds };
  }, []);

  const baseFlowers = useMemo<FlowerSeed[]>(() => {
    const rand = mulberry32(7712);
    // GlimmerVale lavender-tipped daisies (#F2EEFF, #D8D0F8) + warm peach/gold & iridescent pastel blooms
    const palette = ["#F2EEFF", "#D8D0F8", "#FFE29A", "#FFB4E6", "#B6E0FF", "#ffffff"];
    const list: FlowerSeed[] = [];
    for (let i = 0; i < 40; i++) {
      let x = (rand() - 0.5) * 13.5;
      const z = -0.6 - rand() * 6.4;
      if (Math.abs(x) < 1.55) {
        x = x < 0 ? -1.9 - rand() * 2.6 : 1.9 + rand() * 2.6;
      }
      list.push({
        id: `mf-${i}`,
        position: [x, getMeadowHeight(x, z), z],
        color: palette[i % palette.length],
        scale: 0.48 + rand() * 0.38,
        baseOpen: 0.55 + rand() * 0.42,
      });
    }
    return list;
  }, []);

  const allFlowers = useMemo(() => [...baseFlowers, ...extraFlowers], [baseFlowers, extraFlowers]);

  const { fireflyPositions, fireflySizes, fireflyPhases } = useMemo(() => {
    const rand = mulberry32(31415);
    const n = 64;
    const pos = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    const phases = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (rand() - 0.5) * 15.8;
      const z = 2.3 - rand() * 10.2;
      pos[i * 3] = x;
      pos[i * 3 + 1] = getMeadowHeight(x, z) + 0.16 + Math.pow(rand(), 1.45) * 2.35;
      pos[i * 3 + 2] = z;
      // Mix of delicate starlight motes, defocused foreground daisies, and rainbow-fringed bokeh orbs like GlimmerVale
      sizes[i] = rand() > 0.76 ? 1.9 + rand() * 1.85 : 0.72 + rand() * 0.92;
      phases[i] = rand() * Math.PI * 2;
    }
    return { fireflyPositions: pos, fireflySizes: sizes, fireflyPhases: phases };
  }, []);

  const { bubblePositions, bubbleSizes, bubblePhases } = useMemo(() => {
    const rand = mulberry32(8421);
    const n = 36;
    const pos = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    const phases = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (rand() - 0.5) * 14.2;
      const z = 1.8 - rand() * 8.6;
      pos[i * 3] = x;
      pos[i * 3 + 1] = getMeadowHeight(x, z) + 0.08;
      pos[i * 3 + 2] = z;
      sizes[i] = 0.75 + rand() * 0.95;
      phases[i] = rand();
    }
    return { bubblePositions: pos, bubbleSizes: sizes, bubblePhases: phases };
  }, []);

  const floatingRocks = useMemo<FloatingRockSpec[]>(
    () => [
      {
        path: ROCK_PATHS[0],
        position: [-4.5, 0.32, -3.9],
        scale: 0.58,
        floatAmp: 0.08,
        floatSpeed: 0.72,
        rotSpeed: 0.03,
        phase: 0.3,
      },
      {
        path: ROCK_PATHS[1],
        position: [4.4, 0.44, -4.5],
        scale: 0.52,
        floatAmp: 0.09,
        floatSpeed: 0.64,
        rotSpeed: -0.04,
        phase: 1.8,
      },
      {
        path: ROCK_PATHS[2],
        position: [-2.6, 0.78, -6.4],
        scale: 0.38,
        floatAmp: 0.1,
        floatSpeed: 0.82,
        rotSpeed: 0.04,
        phase: 3.1,
      },
    ],
    [],
  );

  const targetColors = useMemo(() => {
    const p = MEADOW_THEMES[mood];
    return {
      root: new THREE.Color(p.rootHex),
      mid: new THREE.Color(p.midHex),
      tip: new THREE.Color(p.tipHex),
      glow: new THREE.Color(p.glowHex),
      fog: new THREE.Color(p.fogHex),
      ground: new THREE.Color(p.groundHex),
      firefly: new THREE.Color(p.fireflyHex),
    };
  }, [mood]);

  useEffect(() => {
    return () => {
      groundGeo.dispose();
      canopyHitGeo.dispose();
      bladeGeo.dispose();
      grassGeo.dispose();
      seaweedRibbonGeo.dispose();
      seaweedGeo.dispose();
    };
  }, [groundGeo, canopyHitGeo, bladeGeo, grassGeo, seaweedRibbonGeo, seaweedGeo]);

  useFrame(({ clock, scene }, delta) => {
    const t = clock.getElapsedTime();
    const k = Math.min(1, delta * 4.5);

    for (const mat of [grassShaderRef.current, seaweedShaderRef.current]) {
      if (!mat) continue;
      const u = mat.uniforms;
      u.uTime.value = t;
      u.uCursorXZ.value.copy(cursorXZRef.current);
      u.uCursorActive.value = cursorActiveRef.current;
      u.uRootColor.value.lerp(targetColors.root, k);
      u.uMidColor.value.lerp(targetColors.mid, k);
      u.uTipColor.value.lerp(targetColors.tip, k);
      u.uGlowColor.value.lerp(targetColors.glow, k);
      u.uFogColor.value.lerp(targetColors.fog, k);
    }

    if (bubbleShaderRef.current) {
      bubbleShaderRef.current.uniforms.uTime.value = t;
      bubbleShaderRef.current.uniforms.uColor.value.lerp(targetColors.firefly, k);
    }

    if (groundMatRef.current) {
      groundMatRef.current.color.lerp(targetColors.ground, k);
    }

    if (fireflyShaderRef.current) {
      fireflyShaderRef.current.uniforms.uTime.value = t;
      fireflyShaderRef.current.uniforms.uColor.value.lerp(targetColors.firefly, k);
    }

    if (glitterShaderRef.current) {
      glitterShaderRef.current.uniforms.uTime.value = t;
      glitterShaderRef.current.uniforms.uCursorXZ.value.copy(cursorXZRef.current);
      glitterShaderRef.current.uniforms.uCursorActive.value = cursorActiveRef.current;
    }

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(targetColors.fog, k);
    }

    if (firefliesRef.current) {
      firefliesRef.current.rotation.y = Math.sin(t * 0.08) * 0.1;
      firefliesRef.current.position.y = Math.sin(t * 0.7) * 0.06;
    }

    // air.inc scroll-to-resting animation: meadow starts low at the bottom edge (air_02_prefooter)
    // and smoothly rises & tilts into its resting eye-level horizon (air_03_footer)
    const rawScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    const restT = THREE.MathUtils.smoothstep(rawScroll, 0.14, 0.88);
    smoothScrollRef.current = THREE.MathUtils.lerp(
      smoothScrollRef.current,
      restT,
      Math.min(1, delta * 8.0),
    );
    if (meadowGroupRef.current) {
      const s = smoothScrollRef.current;
      meadowGroupRef.current.position.y = THREE.MathUtils.lerp(-0.92, 0.0, s);
      meadowGroupRef.current.position.z = THREE.MathUtils.lerp(0.75, 0.0, s);
      meadowGroupRef.current.rotation.x = THREE.MathUtils.lerp(0.18, 0.0, s);
    }
  });

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    cursorXZRef.current.set(e.point.x, e.point.z);
    cursorActiveRef.current = 1;
  };

  const handlePointerOut = () => {
    cursorActiveRef.current = 0;
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const px = e.point.x;
    const pz = e.point.z;
    onMeadowClick(new THREE.Vector3(px, getMeadowHeight(px, pz), pz));
  };

  return (
    <group ref={meadowGroupRef}>
      <mesh geometry={groundGeo}>
        <meshStandardMaterial
          ref={groundMatRef}
          color={MEADOW_THEMES.dawn.groundHex}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      <mesh
        geometry={canopyHitGeo}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh geometry={grassGeo} frustumCulled={false}>
        <shaderMaterial
          ref={grassShaderRef}
          vertexShader={GRASS_VERT}
          fragmentShader={GRASS_FRAG}
          uniforms={grassUniforms}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh geometry={seaweedGeo} frustumCulled={false}>
        <shaderMaterial
          ref={seaweedShaderRef}
          vertexShader={SEAWEED_VERT}
          fragmentShader={SEAWEED_FRAG}
          uniforms={seaweedUniforms}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>

      <InstancedMeadowFlowers
        flowers={allFlowers}
        cursorXZRef={cursorXZRef}
        cursorActiveRef={cursorActiveRef}
      />

      {/* Individual Suspense boundaries per rock so the grass meadow never waits for GLB downloads */}
      {floatingRocks.map((spec, idx) => (
        <Suspense key={idx} fallback={null}>
          <SingleFloatingRockInner spec={spec} mood={mood} />
        </Suspense>
      ))}

      {/* GlimmerVale Iridescent Hill-Crest Glitter Ribbons & 4-Point Star Glints */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={glitterPositions.length / 3}
            array={glitterPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aCrest"
            count={glitterCrests.length}
            array={glitterCrests}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aSeed"
            count={glitterSeeds.length}
            array={glitterSeeds}
            itemSize={1}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={glitterShaderRef}
          vertexShader={GLITTER_VERT}
          fragmentShader={GLITTER_FRAG}
          uniforms={glitterUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points ref={firefliesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={fireflyPositions.length / 3}
            array={fireflyPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aSize"
            count={fireflySizes.length}
            array={fireflySizes}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aPhase"
            count={fireflyPhases.length}
            array={fireflyPhases}
            itemSize={1}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={fireflyShaderRef}
          vertexShader={FIREFLY_VERT}
          fragmentShader={FIREFLY_FRAG}
          uniforms={fireflyUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Delicate rising micro-bubbles echoing the underwater journey */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={bubblePositions.length / 3}
            array={bubblePositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aSize"
            count={bubbleSizes.length}
            array={bubbleSizes}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aPhase"
            count={bubblePhases.length}
            array={bubblePhases}
            itemSize={1}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={bubbleShaderRef}
          vertexShader={BUBBLE_VERT}
          fragmentShader={BUBBLE_FRAG}
          uniforms={bubbleUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
