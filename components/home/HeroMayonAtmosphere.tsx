/* eslint-disable react/no-unknown-property */
"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Cloud, Clouds, useGLTF, useTexture } from "@react-three/drei";
import { AnimatePresence, motion, MotionValue } from "framer-motion";
import * as THREE from "three";
import { useTheme } from "@/context/ThemeProvider";

const MAYON_GLB_PATH = "/models/mayon.glb";
const CLOUD_TEXTURE_PATH = "/textures/cloud.png";
const ASTRONAUT_TEX_PATH = "/mefall.webp";

// Preload Mt. Mayon GLB, SkyClinics cumulus sprite, & 3D depth-occluded Astronaut immediately
useGLTF.preload(MAYON_GLB_PATH);
useTexture.preload(CLOUD_TEXTURE_PATH);
useTexture.preload(ASTRONAUT_TEX_PATH);

const CloudBasicMaterial = THREE.MeshBasicMaterial as unknown as typeof THREE.Material;

const SKY_BG_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const SKY_BG_FRAG = /* glsl */ `
  uniform float uThemeDark;
  uniform float uTime;
  uniform float uClickPulse;
  uniform vec2 uResolution;
  uniform vec2 uCelestialUv;
  uniform float uOrbitYaw;
  uniform float uOrbitOcean;
  uniform float uSunsetMix;
  uniform float uBusTravel;
  uniform float uBusExit;
  uniform vec2 uOceanSunUv;
  varying vec2 vUv;

  float hash21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float sunsetNoise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float sunsetFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * sunsetNoise2(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  // Crisp sub-pixel starfield layer with optional 4-point celestial cross-glints
  vec3 evalStarLayer(vec2 uv, float aspect, float scale, float densityThresh, float time, float seed, bool hasSpikes) {
    vec2 p = vec2(uv.x * aspect, uv.y) * scale + vec2(seed * 17.3, seed * 31.7);
    vec2 cell = floor(p);
    vec2 local = fract(p) - 0.5;

    float rnd = hash21(cell);
    if (rnd < densityThresh) return vec3(0.0);

    vec2 jitter = (hash22(cell + 7.1) - 0.5) * 0.68;
    vec2 dVec = local - jitter;
    float d = length(dVec);

    float twinkle = 0.62 + 0.38 * sin(time * (1.2 + fract(rnd * 13.7) * 2.8) + rnd * 62.8);
    float coreRadius = mix(0.028, 0.068, fract(rnd * 43.1));
    float core = smoothstep(coreRadius, coreRadius * 0.15, d);
    float halo = exp(-d * d * 85.0) * 0.42;

    float spikes = 0.0;
    if (hasSpikes && rnd > densityThresh + (1.0 - densityThresh) * 0.55) {
      float sx = exp(-abs(dVec.y) * 58.0) * exp(-abs(dVec.x) * 8.5);
      float sy = exp(-abs(dVec.x) * 58.0) * exp(-abs(dVec.y) * 8.5);
      spikes = (sx + sy) * 0.65 * twinkle;
    }

    vec3 warmStar = vec3(1.0, 0.93, 0.80);
    vec3 coolStar = vec3(0.82, 0.91, 1.0);
    vec3 pureStar = vec3(0.97, 0.99, 1.0);
    float tempSel = fract(rnd * 9.3);
    vec3 starCol = tempSel < 0.35 ? warmStar : (tempSel < 0.72 ? coolStar : pureStar);

    return starCol * (core + halo + spikes) * twinkle;
  }

  // Procedural shooting star (meteor) streaking diagonally across the upper sky
  vec3 evalShootingStar(vec2 uv, float aspect, float time, float period, float phaseOffset, vec2 startPos, vec2 dir, float speed, float tailLen) {
    float cycle = mod(time + phaseOffset, period);
    float activeDur = 1.35;
    if (cycle > activeDur) return vec3(0.0);

    float prog = cycle / activeDur;
    float env = smoothstep(0.0, 0.15, prog) * smoothstep(1.0, 0.55, prog);

    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 sPos = vec2(startPos.x * aspect, startPos.y);
    vec2 nDir = normalize(vec2(dir.x * aspect, dir.y));

    vec2 head = sPos + nDir * (prog * speed);
    vec2 toFrag = p - head;

    float along = dot(toFrag, -nDir);
    float perp = length(toFrag + nDir * along);

    float validTail = step(0.0, along) * step(along, tailLen);
    float tailT = 1.0 - clamp(along / tailLen, 0.0, 1.0);
    float width = mix(0.0008, 0.0028, tailT * tailT);
    float streak = smoothstep(width, width * 0.12, perp) * pow(tailT, 1.65) * validTail;
    float streakGlow = exp(-perp * 180.0) * pow(tailT, 2.2) * validTail * 0.45;
    float headGlow = exp(-length(toFrag) * 140.0) * 1.15;

    vec3 meteorCol = mix(vec3(0.55, 0.85, 1.0), vec3(1.0, 0.99, 1.0), tailT);
    return meteorCol * (streak + streakGlow + headGlow) * env;
  }

  void main() {
    float aspect = uResolution.x / max(1.0, uResolution.y);

    // Clean crisp blue sky (Light) -> ultra-deep #001427 midnight blue (Dark)
    vec3 lightBottom  = vec3(0.957, 0.969, 0.980);
    vec3 lightHorizon = vec3(0.765, 0.835, 0.902);
    vec3 lightMid     = vec3(0.365, 0.533, 0.706);
    vec3 lightTop     = vec3(0.145, 0.310, 0.495);

    vec3 darkBottom   = vec3(0.000, 0.098, 0.188);
    vec3 darkHorizon  = vec3(0.000, 0.078, 0.153);
    vec3 darkMid      = vec3(0.000, 0.051, 0.106);
    vec3 darkTop      = vec3(0.000, 0.027, 0.063);

    vec3 lightCol = vUv.y < 0.36
      ? mix(lightBottom, lightHorizon, smoothstep(0.04, 0.36, vUv.y))
      : (vUv.y < 0.68
          ? mix(lightHorizon, lightMid, smoothstep(0.36, 0.68, vUv.y))
          : mix(lightMid, lightTop, smoothstep(0.68, 0.98, vUv.y)));

    vec3 darkCol = vUv.y < 0.36
      ? mix(darkBottom, darkHorizon, smoothstep(0.04, 0.36, vUv.y))
      : (vUv.y < 0.68
          ? mix(darkHorizon, darkMid, smoothstep(0.36, 0.68, vUv.y))
          : mix(darkMid, darkTop, smoothstep(0.68, 0.98, vUv.y)));

    vec3 skyCol = mix(lightCol, darkCol, uThemeDark);

    // Subtle cool twilight wave during Light <-> Dark theme transition (zero orange)
    float transitionWave = 4.0 * uThemeDark * (1.0 - uThemeDark);
    float horizonGlowMask = exp(-pow((vUv.y - 0.44) * 3.2, 2.0));
    vec3 twilightWaveCol = mix(vec3(0.42, 0.58, 0.78), vec3(0.10, 0.24, 0.44), smoothstep(0.28, 0.72, vUv.y));
    skyCol = mix(skyCol, twilightWaveCol, transitionWave * horizonGlowMask * 0.35);

    float skyMask = smoothstep(0.48, 0.78, vUv.y);
    float zenithMask = smoothstep(0.62, 0.94, vUv.y);

    // Subtle atmospheric crepuscular rays behind Mt. Mayon (clean cool white / pale blue, no radial orange orb)
    vec2 sunOrigin = uCelestialUv;
    vec2 toSun = (vUv - sunOrigin) * vec2(aspect, 1.0);
    float sunDist = length(toSun);
    float sunAngle = atan(toSun.y, toSun.x);
    float rayPattern =
      sin(sunAngle * 10.0 + uTime * 0.08) * 0.45 +
      cos(sunAngle * 6.0 + 1.2) * 0.55;
    float radialCoreSoft = smoothstep(0.04, 0.20, sunDist);
    float godRays = smoothstep(-0.10, 0.88, rayPattern) * exp(-sunDist * mix(2.35, 2.0, uOrbitOcean)) * smoothstep(0.18, 0.52, vUv.y) * radialCoreSoft;
    vec3 lightGodRayCol = mix(vec3(0.95, 0.97, 1.0), vec3(0.86, 0.92, 0.98), smoothstep(0.35, 0.75, vUv.y)) * mix(0.14, 0.18, uOrbitOcean);
    vec3 darkGodRayCol  = mix(vec3(0.42, 0.64, 0.88), vec3(0.16, 0.38, 0.66), smoothstep(0.35, 0.75, vUv.y)) * mix(0.14, 0.18, uOrbitOcean);
    skyCol += mix(lightGodRayCol, darkGodRayCol, uThemeDark) * godRays;

    // Celestial Sun/Moon click atmospheric burst ripple behind Mt. Mayon
    if (uClickPulse > 0.001) {
      float pulseWave = 1.0 - uClickPulse;
      float pulseRing = exp(-pow((sunDist - (0.06 + pulseWave * 0.56)) / 0.085, 2.0)) * uClickPulse * 0.34;
      float pulseCore = exp(-sunDist * 3.8) * uClickPulse * 0.24;
      skyCol += mix(vec3(1.0, 0.85, 0.52), vec3(0.45, 0.78, 1.0), uThemeDark) * (pulseRing + pulseCore);
    }

    // Minimal, refined high-zenith stars panning horizontally across orbital yaw
    vec2 starUv = vec2(fract(vUv.x + uOrbitYaw * 0.36), vUv.y);
    vec3 starsSubtle = evalStarLayer(starUv, aspect, 48.0, 0.968, uTime, 2.7, false);
    vec3 starsAccent = evalStarLayer(starUv, aspect, 22.0, 0.982, uTime, 5.4, true);

    float starVis = mix(zenithMask * 0.12, skyMask * 0.82, uThemeDark);
    skyCol += (starsSubtle * 0.65 + starsAccent * 0.95) * starVis;

    // Single rare, delicate shooting star in the upper night sky
    vec3 m1 = evalShootingStar(starUv, aspect, uTime, 14.5, 2.5, vec2(0.78, 0.92), vec2(-0.82, -0.38), 0.38, 0.12);
    skyCol += m1 * zenithMask * uThemeDark * 0.78;

    // Warm fiery Bicol sunset at tail of Mayon Orbit -> Bus Ride -> dusk fade into AboutCosmicStage
    if (uSunsetMix > 0.002) {
      float skyY = clamp((vUv.y - 0.415) / 0.54, 0.0, 1.0);
      vec3 dayZenith = vec3(0.54, 0.135, 0.055);
      vec3 dayMid    = vec3(0.95, 0.40, 0.095);
      vec3 dayHoriz  = vec3(1.00, 0.85, 0.46);
      vec3 daySunset = skyY < 0.38
        ? mix(dayHoriz, dayMid, smoothstep(0.0, 0.38, skyY))
        : mix(dayMid, dayZenith, smoothstep(0.38, 1.0, skyY));

      vec3 nightZenith = vec3(0.115, 0.062, 0.165);
      vec3 nightMid    = vec3(0.68, 0.22, 0.105);
      vec3 nightHoriz  = vec3(0.98, 0.58, 0.22);
      vec3 nightSunset = skyY < 0.38
        ? mix(nightHoriz, nightMid, smoothstep(0.0, 0.38, skyY))
        : mix(nightMid, nightZenith, smoothstep(0.38, 1.0, skyY));

      vec3 sunsetCol = mix(daySunset, nightSunset, uThemeDark);

      // Blinding golden horizon sun behind valley & right-of-Mayon clouds
      vec2 sunUv = vec2(0.56 + uBusExit * 0.03, 0.478);
      vec2 dSun = (vUv - sunUv) * vec2(aspect, 1.0);
      float sunDist = length(dSun);
      float sunDisc = smoothstep(0.048, 0.028, sunDist);
      float sunInner = exp(-sunDist * 9.2) * 1.05;
      float sunWide = exp(-sunDist * 2.8) * 0.65;
      float horizFlare = exp(-abs(dSun.y) * 24.0) * exp(-abs(dSun.x) * 2.1) * 0.58;
      vec3 sunCore = mix(vec3(1.0, 0.99, 0.90), vec3(1.0, 0.92, 0.68), uThemeDark);
      vec3 sunHalo = mix(vec3(1.0, 0.72, 0.26), vec3(0.98, 0.52, 0.20), uThemeDark);
      sunsetCol += sunHalo * (sunWide + horizFlare);
      sunsetCol = mix(sunsetCol, sunCore, clamp(sunDisc + sunInner * 0.78, 0.0, 1.0));

      // Rich layered dramatic sunset clouds streaming left-to-right across the fiery sky
      vec2 cloudUv = vec2((vUv.x * aspect - uBusTravel * 0.14) * 0.78, (vUv.y - 0.50) * 5.2);
      float warp = sunsetFbm(cloudUv * 0.65 + vec2(3.1, 1.4));
      float cMain = sunsetFbm(cloudUv + vec2(warp * 0.55 - uTime * 0.012, warp * 0.3));
      float cFine = sunsetFbm(cloudUv * 2.6 + vec2(4.2, 8.7));
      float cloudBand = smoothstep(0.36, 0.76, cMain * 0.68 + cFine * 0.32)
        * smoothstep(0.42, 0.54, vUv.y)
        * (1.0 - smoothstep(0.84, 0.97, vUv.y));
      vec3 cloudDarkTop = mix(vec3(0.56, 0.14, 0.09), vec3(0.22, 0.085, 0.145), uThemeDark);
      vec3 cloudGoldRim = mix(vec3(1.0, 0.80, 0.36), vec3(1.0, 0.62, 0.24), uThemeDark);
      float sunProx = exp(-length((vUv - sunUv) * vec2(aspect * 0.52, 1.15)) * 1.9);
      float underLit = clamp(1.0 - skyY * 1.15 + sunProx * 0.82, 0.0, 1.0);
      vec3 cloudCol = mix(cloudDarkTop, cloudGoldRim, underLit * 0.88);
      sunsetCol = mix(sunsetCol, cloudCol, cloudBand * 0.78);

      // 100% solid site-body theme color fade (#F4F7FA light / #001427 dark) before bus exterior appears
      if (uBusExit > 0.002) {
        vec3 exitCol = mix(vec3(0.95686, 0.96863, 0.98039), vec3(0.00000, 0.07843, 0.15294), uThemeDark);
        sunsetCol = mix(sunsetCol, exitCol, uBusExit);
      }

      skyCol = mix(skyCol, sunsetCol, uSunsetMix);
    }

    gl_FragColor = vec4(skyCol, 1.0);
  }
`;

// 3D Celestial Sun & Moon Plane positioned directly behind the 3D Mt. Mayon model (z = -505)
const CELESTIAL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CELESTIAL_FRAG = /* glsl */ `
  uniform float uThemeDark;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uClickPulse;
  varying vec2 vUv;

  float hash21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float lunarSurface(vec2 p) {
    float n = 0.0;
    n += 0.55 * noise2(p * 3.2 + vec2(1.7, 4.3));
    n += 0.28 * noise2(p * 7.5 + vec2(8.2, 2.9));
    n += 0.17 * noise2(p * 16.0);
    return n;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;

    float tDark = clamp(uThemeDark, 0.0, 1.0);
    float tLight = 1.0 - tDark;
    float transitionWave = 4.0 * tDark * tLight;

    vec2 sunCenter = vec2(-0.34 * pow(tDark, 1.35), 0.05 - 0.38 * pow(tDark, 1.55));
    vec2 moonCenter = vec2(0.34 * pow(tLight, 1.35), 0.05 - 0.38 * pow(tLight, 1.55));

    // --- 1. RADIANT SUN ---
    vec2 dSunVec = p - sunCenter;
    float dSun = length(dSunVec);
    float sunRadius = 0.25;
    float sunDisc = smoothstep(sunRadius + 0.008, sunRadius - 0.012, dSun);
    float sunLimb = clamp(1.0 - (dSun / sunRadius) * (dSun / sunRadius), 0.0, 1.0);
    float sunInnerGlow = exp(-max(0.0, dSun - sunRadius * 0.7) * 6.5);
    float sunOuterHalo = exp(-dSun * 3.6) * 0.28;

    float sunAngle = atan(dSunVec.y, dSunVec.x);
    float coronaRays = pow(0.5 + 0.5 * cos(sunAngle * 12.0 + uTime * 0.25), 2.0) * 0.5 +
                       pow(0.5 + 0.5 * sin(sunAngle * 20.0 - uTime * 0.18), 3.0) * 0.5;
    float sunRayGlow = exp(-dSun * 4.5) * coronaRays * 0.18;

    vec3 sunCoreCol = mix(vec3(1.0, 0.99, 0.97), vec3(0.92, 0.95, 1.0), tDark * 0.85);
    vec3 sunHaloCol = mix(vec3(0.94, 0.96, 1.0), vec3(0.58, 0.74, 0.92), tDark * 0.85);
    vec3 sunCol = mix(sunHaloCol, sunCoreCol, clamp(sunDisc + sqrt(sunLimb) * 0.6, 0.0, 1.0));
    float sunAlpha = clamp(sunDisc * 0.98 + sunInnerGlow * 0.34 + sunOuterHalo * 0.24 + sunRayGlow, 0.0, 1.0) * smoothstep(0.95, 0.10, tDark);

    // --- 2. LUMINOUS MOON ---
    vec2 dMoonVec = p - moonCenter;
    float dMoon = length(dMoonVec);
    float moonRadius = 0.23;
    float moonDisc = smoothstep(moonRadius + 0.006, moonRadius - 0.008, dMoon);

    vec2 moonLocal = dMoonVec / max(0.001, moonRadius);
    float zSphere = sqrt(max(0.0, 1.0 - dot(moonLocal, moonLocal)));
    float mare = lunarSurface(moonLocal * 1.45);
    float mareMask = smoothstep(0.38, 0.68, mare);

    vec3 moonHighland = vec3(0.94, 0.97, 1.0);
    vec3 moonMareCol  = vec3(0.68, 0.78, 0.90);
    vec3 moonSurface  = mix(moonHighland, moonMareCol, mareMask * 0.42);
    float moonRim = pow(1.0 - zSphere, 2.2) * moonDisc;
    moonSurface += vec3(0.85, 0.94, 1.0) * moonRim * 0.45;

    float moonInnerCorona = exp(-max(0.0, dMoon - moonRadius * 0.8) * 7.2);
    float moonOuterHalo   = exp(-dMoon * 3.8) * 0.26;
    float lunarRing       = exp(-pow((dMoon - moonRadius * 1.65) / 0.055, 2.0)) * 0.12;

    vec3 moonHaloCol = mix(vec3(0.46, 0.68, 0.94), vec3(0.86, 0.94, 1.0), moonInnerCorona);
    vec3 moonCol = mix(moonHaloCol, moonSurface, moonDisc);
    float moonAlpha = clamp(moonDisc * 0.98 + moonInnerCorona * 0.32 + moonOuterHalo * 0.22 + lunarRing, 0.0, 1.0) * smoothstep(0.05, 0.90, tDark);

    // --- 3. ECLIPSE / TWILIGHT CORONA PULSE & CLICK SHOCKWAVE ---
    float centerDist = length(p - vec2(0.0, 0.04));
    float eclipseRing = exp(-pow((centerDist - (0.24 + transitionWave * 0.14)) / 0.08, 2.0)) * transitionWave * 0.40;
    vec3 eclipseCol = mix(vec3(0.82, 0.88, 0.96), vec3(0.68, 0.84, 1.0), tDark);

    float pulseDist = length(p - vec2(0.0, 0.05));
    float pulseWave = 1.0 - uClickPulse;
    float clickRing = exp(-pow((pulseDist - (0.21 + pulseWave * 0.68)) / 0.075, 2.0)) * uClickPulse * 0.55;
    float clickBloom = exp(-pulseDist * 4.5) * uClickPulse * 0.28;
    vec3 clickCol = mix(vec3(0.92, 0.96, 1.0), vec3(0.68, 0.88, 1.0), tDark);

    vec3 finalCol = sunCol * sunAlpha + moonCol * moonAlpha + eclipseCol * eclipseRing + clickCol * (clickRing + clickBloom);
    float finalAlpha = clamp(max(max(max(sunAlpha, moonAlpha), eclipseRing), clickRing), 0.0, 1.0);

    float edgeFade = 1.0 - smoothstep(0.68, 0.98, length(p));
    finalAlpha *= edgeFade * uOpacity;

    if (finalAlpha < 0.003) discard;
    gl_FragColor = vec4(finalCol / max(0.001, max(sunAlpha + moonAlpha + eclipseRing, 1.0)), finalAlpha);
  }
`;

const DOT_MIST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const DOT_MIST_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uThemeDark;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453);
  }

  void main() {
    if (uOpacity <= 0.01) discard;

    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 gridUv = vec2(vUv.x * aspect, vUv.y) * 34.0;
    vec2 cell = floor(gridUv);
    vec2 local = fract(gridUv) - 0.5;

    float rnd = hash2(cell);
    float keep = step(0.58, rnd);
    vec2 jitter = vec2(hash2(cell + 13.1), hash2(cell + 29.7)) - 0.5;
    float d = length(local - jitter * 0.55);

    float size = mix(0.045, 0.075, hash2(cell + 71.3));
    float dotMask = (1.0 - smoothstep(size * 0.65, size * 1.15, d)) * keep;

    float vFade = smoothstep(0.05, 0.28, vUv.y) * smoothstep(0.95, 0.65, vUv.y);
    float twinkle = 0.72 + 0.28 * sin(uTime * 1.7 + rnd * 18.0);

    vec3 lightDots = mix(vec3(0.58, 0.76, 0.86), vec3(0.78, 0.90, 0.97), hash2(cell + 4.2));
    vec3 darkDots  = mix(vec3(0.24, 0.56, 0.64), vec3(0.55, 0.78, 0.92), hash2(cell + 4.2));
    vec3 dotCol = mix(lightDots, darkDots, uThemeDark);

    float alpha = dotMask * vFade * uOpacity * twinkle * mix(0.22, 0.38, uThemeDark);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(dotCol, alpha);
  }
`;

/**
 * Deterministic PRNG + circular ring distribute callback for Drei `<Cloud>`.
 * Carves an open circular skylight aperture in the center (`r < minNormR`) while arranging
 * billowing puffs in a ring around Mt. Mayon (`r in [minNormR, maxNormR]`).
 */
function makeCircularRingDistribute(
  seed: number,
  segments: number,
  minNormR: number,
  maxNormR: number,
  minVolScale = 0.82,
  maxVolScale = 1.38,
  ySquish = 1.0,
) {
  return (_cloud: unknown, index: number) => {
    let s = seed + index * 37.13;
    const rand = () => {
      s = (s * 16807 + 12345) % 2147483647;
      return (s & 0xfffffff) / 0xfffffff;
    };
    const baseAngle = (index / Math.max(1, segments)) * Math.PI * 2;
    // Cluster puffs slightly into natural scalloped cumulus heads around the ring
    const clusterOffset = Math.sin(baseAngle * 6.0 + seed * 0.17) * 0.08 + (rand() - 0.5) * 0.24;
    const theta = baseAngle + clusterOffset;
    const scallopWave =
      Math.sin(theta * 5.0 + seed * 0.31) * 0.055 + Math.cos(theta * 3.0 - seed * 0.19) * 0.04;
    const r = minNormR + scallopWave + Math.pow(rand(), 0.85) * (maxNormR - minNormR);
    const zJitter = (rand() - 0.5) * 2.0;
    return {
      point: new THREE.Vector3(Math.cos(theta) * r, Math.sin(theta) * r * ySquish, zJitter),
      volume: minVolScale + rand() * (maxVolScale - minVolScale),
    };
  };
}

const cloudMaterialsCache = new WeakMap<THREE.Group, THREE.MeshBasicMaterial[]>();

/**
 * Smoothly updates every Drei InstancedMesh inside a cloud group for 60fps
 * zero-React-rerender theme color/opacity interpolation & zero-traversal updates.
 */
function syncCloudGroupAppearance(
  group: THREE.Group | null,
  targetColor: THREE.Color,
  targetOpacity: number,
) {
  if (!group) return;
  group.visible = targetOpacity > 0.01;
  if (!group.visible) return;

  let mats = cloudMaterialsCache.get(group);
  if (!mats || mats.length === 0) {
    mats = [];
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.transparent = true;
        mat.depthWrite = false;
        mats!.push(mat);
      }
    });
    if (mats.length > 0) cloudMaterialsCache.set(group, mats);
  }

  for (let i = 0; i < mats.length; i++) {
    const mat = mats[i];
    mat.color.copy(targetColor);
    mat.opacity = targetOpacity;
  }
}

function getFrustumSizeAtDistance(fovDeg: number, aspect: number, distance: number) {
  const fovRad = THREE.MathUtils.degToRad(fovDeg);
  const height = 2 * Math.tan(fovRad / 2) * distance;
  return { width: height * aspect, height };
}

function createTerrainMaterial(
  baseMat: THREE.Material | THREE.Material[],
  gl: THREE.WebGLRenderer,
  mistLiftUniform: { value: number },
  themeDarkUniform: { value: number },
  orbitOceanUniform: { value: number },
  sunsetMixUniform: { value: number },
) {
  const rawMat = Array.isArray(baseMat) ? baseMat[0] : baseMat;
  const mat =
    rawMat instanceof THREE.MeshStandardMaterial
      ? rawMat.clone()
      : new THREE.MeshStandardMaterial();
  if (mat.map) {
    mat.map.anisotropy = gl.capabilities.getMaxAnisotropy();
    mat.map.minFilter = THREE.LinearMipmapLinearFilter;
    mat.map.magFilter = THREE.LinearFilter;
    mat.map.wrapS = THREE.ClampToEdgeWrapping;
    mat.map.wrapT = THREE.ClampToEdgeWrapping;
    mat.map.needsUpdate = true;
  }
  mat.vertexColors = false;
  mat.roughness = 0.82;
  mat.metalness = 0.04;
  mat.color = new THREE.Color("#ffffff");
  mat.transparent = true;
  mat.opacity = 1;
  mat.fog = true;
  mat.depthWrite = true;
  mat.customProgramCacheKey = () => "mayon-skyclinics-drei-v7";

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMistLift = mistLiftUniform;
    shader.uniforms.uThemeDark = themeDarkUniform;
    shader.uniforms.uOrbitOcean = orbitOceanUniform;
    shader.uniforms.uSunsetMix = sunsetMixUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vMayonXZ;\nvarying float vMayonY;\nvarying vec3 vMayonNormal;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vMayonXZ = position.xz;
        vMayonY = position.y;
        vMayonNormal = normalize(normal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uMistLift;
        uniform float uThemeDark;
        uniform float uOrbitOcean;
        uniform float uSunsetMix;
        varying vec2 vMayonXZ;
        varying float vMayonY;
        varying vec3 vMayonNormal;

        float hashMayon(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float noiseMayon(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hashMayon(i), hashMayon(i + vec2(1.0, 0.0)), u.x),
            mix(hashMayon(i + vec2(0.0, 1.0)), hashMayon(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float ridgedVolcanicDetail(vec2 xz, float elev) {
          float angle = atan(xz.y, xz.x);
          float chutes = abs(sin(angle * 22.0 + noiseMayon(xz * 4.5) * 1.6));
          chutes = 1.0 - pow(chutes, 0.65);

          float fineChutes = abs(sin(angle * 54.0 + noiseMayon(xz * 11.0) * 2.1));
          fineChutes = 1.0 - pow(fineChutes, 0.75);

          float crags = 0.0;
          vec2 p = xz * 6.5;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            float n = 1.0 - abs(noiseMayon(p) * 2.0 - 1.0);
            crags += n * n * amp;
            p = p * 2.15 + vec2(19.1, 37.4);
            amp *= 0.48;
          }

          float slopeMask = smoothstep(0.65, 2.05, elev);
          return (chutes * 0.48 + fineChutes * 0.26 + crags * 0.42) * slopeMask;
        }`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        // skyclinics.al distant mountain aerial haze & slope-hugging horizon mist
        vec3 lightHorizonMist = vec3(0.955, 0.968, 0.982);
        vec3 lightSlopeVeil   = vec3(0.985, 0.992, 1.0);
        vec3 lightAerialHaze  = vec3(0.76, 0.84, 0.91);

        vec3 darkHorizonMist  = vec3(0.32, 0.44, 0.62);
        vec3 darkSlopeVeil    = vec3(0.56, 0.68, 0.84);
        vec3 darkAerialHaze   = vec3(0.14, 0.24, 0.40);

        vec3 horizonMist  = mix(lightHorizonMist, darkHorizonMist, uThemeDark);
        vec3 slopeVeilCol = mix(lightSlopeVeil, darkSlopeVeil, uThemeDark);
        vec3 aerialHaze   = mix(lightAerialHaze, darkAerialHaze, uThemeDark);

        float mayonR = length(vMayonXZ) / 4.35;
        float outerFade = 1.0 - smoothstep(mix(0.62, 0.72, uOrbitOcean), mix(0.92, 0.96, uOrbitOcean), mayonR);
        float elev = vMayonY;

        float texLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        float dLx = dFdx(texLuma);
        float dLy = dFdy(texLuma);
        float microEdge = clamp((dLx - dLy) * 14.0, -0.28, 0.28);

        float ridgeDetail = ridgedVolcanicDetail(vMayonXZ, elev);
        float rx = dFdx(ridgeDetail);
        float ry = dFdy(ridgeDetail);
        float ridgeShade = clamp((rx * -18.0 + ry * 14.0), -0.35, 0.38);

        vec3 sunDir = normalize(mix(mix(vec3(-0.68, 0.58, 0.45), vec3(0.42, 0.55, -0.72), uOrbitOcean), vec3(0.76, 0.24, -0.58), uSunsetMix));
        float macroSun = clamp(dot(normalize(vMayonNormal), sunDir), 0.0, 1.0);

        vec3 basaltDark = mix(vec3(0.16, 0.21, 0.26), vec3(0.08, 0.13, 0.22), uThemeDark);
        vec3 coolRidgeCol = mix(vec3(0.88, 0.89, 0.87), vec3(0.64, 0.75, 0.88), uThemeDark);
        vec3 sunsetRidgeCol = mix(vec3(1.00, 0.72, 0.42), vec3(0.96, 0.60, 0.34), uThemeDark);
        vec3 sunRidgeCol = mix(coolRidgeCol, sunsetRidgeCol, uSunsetMix);
        vec3 baseTex = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.12)) * mix(1.15, 0.96, uThemeDark);

        float sunlitCrest = smoothstep(0.46, 0.88, ridgeDetail) * (0.45 + 0.55 * macroSun) * smoothstep(1.15, 2.15, elev);
        float gullyShadow = smoothstep(0.45, 0.12, ridgeDetail) * 0.42;

        vec3 hdRock = mix(baseTex, basaltDark, gullyShadow);
        hdRock = mix(hdRock, sunRidgeCol, sunlitCrest * mix(0.62, 0.76, uSunsetMix));
        hdRock *= (1.0 + microEdge + ridgeShade * 0.85);

        vec3 naturalRock = mix(hdRock, aerialHaze, mix(0.22, 0.26, uThemeDark));

        float billow =
          sin(vMayonXZ.x * 1.65 + vMayonXZ.y * 1.30) * 0.14 +
          cos(vMayonXZ.x * 3.25 - vMayonXZ.y * 2.55) * 0.08 +
          sin(vMayonXZ.x * 6.10 + vMayonXZ.y * 4.50) * 0.04;

        float mistHeight = mix(1.10 + uMistLift * 0.52 + billow * 0.85, 0.26 + billow * 0.22, uOrbitOcean);
        float baseCloudBlanket = 1.0 - smoothstep(mistHeight - 0.55, mistHeight + 0.14, elev);
        float gullyWisp = (1.0 - smoothstep(1.08, 2.15, elev)) * clamp(0.32 + billow * 1.65 + (1.0 - ridgeDetail) * 0.28, 0.0, 0.76) * mix(1.0, 0.52, uOrbitOcean);
        float radialMist = smoothstep(mix(0.48, 0.58, uOrbitOcean), 0.88, mayonR) * mix(0.72, 0.50, uOrbitOcean);

        float totalMist = clamp(max(baseCloudBlanket * 0.92, gullyWisp * 0.58) + radialMist * 0.46 + uMistLift * 0.16, 0.0, 0.96);
        vec3 warmSunsetMist = mix(vec3(0.98, 0.64, 0.46), vec3(0.66, 0.36, 0.34), uThemeDark);
        vec3 activeHorizonMist = mix(horizonMist, warmSunsetMist, uSunsetMix * 0.72);
        vec3 activeSlopeVeil = mix(slopeVeilCol, mix(vec3(0.92, 0.58, 0.48), vec3(0.54, 0.34, 0.42), uThemeDark), uSunsetMix * 0.65);

        vec3 mistedRock = mix(naturalRock, activeSlopeVeil, gullyWisp * 0.45);
        gl_FragColor.rgb = mix(mistedRock, activeHorizonMist, totalMist);

        // Pure golden-hour light grading preserving 100% of volcanic ridges, basalt ravines, and crater detail
        if (uSunsetMix > 0.002) {
          float sunSlope = clamp(0.18 + macroSun * 0.65 + sunlitCrest * 0.42, 0.0, 1.0);
          vec3 shadowGrade = mix(vec3(0.84, 0.74, 0.84), vec3(0.76, 0.68, 0.82), uThemeDark);
          vec3 sunGrade    = mix(vec3(1.36, 0.94, 0.68), vec3(1.32, 0.88, 0.62), uThemeDark);
          vec3 litRock = gl_FragColor.rgb * mix(shadowGrade, sunGrade, sunSlope);
          vec3 rimGlow = mix(vec3(1.0, 0.66, 0.32), vec3(0.98, 0.56, 0.26), uThemeDark);
          float rimMask = smoothstep(0.44, 0.94, ridgeDetail) * macroSun * smoothstep(0.45, 1.85, elev);
          litRock += rimGlow * rimMask * 0.22;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, litRock, uSunsetMix);
        }

        float baseAlpha = smoothstep(
          mix(0.32, 0.04, uOrbitOcean) + billow * mix(0.14, 0.03, uOrbitOcean),
          mix(0.96, 0.24, uOrbitOcean) + billow * mix(0.18, 0.06, uOrbitOcean) + uMistLift * 0.25,
          elev
        );
        gl_FragColor.a *= outerFade * baseAlpha;

        if (gl_FragColor.a < 0.008) discard;`,
      );
  };
  mat.needsUpdate = true;
  return mat;
}

interface CloudZoneSharedProps {
  themeDarkRef: { value: number };
  fadeOutRef: React.MutableRefObject<number>;
  scrollProgressRef: React.MutableRefObject<number>;
  horizonClearRef?: React.MutableRefObject<number>;
  smoothPtrRef: React.MutableRefObject<{ x: number; y: number }>;
  isMobile: boolean;
}

const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uOrbitOcean;
  uniform vec2 uCenterXZ;
  varying vec3 vWorldPos;
  varying float vWaveCrest;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec2 p = worldPos.xz;
    float shoreDist = length(p - uCenterXZ);
    float shoreAtten = smoothstep(55.0, 155.0, shoreDist);
    float farAtten = 1.0 - smoothstep(420.0, 950.0, shoreDist);

    float w1 = sin(p.x * 0.048 + p.y * 0.032 + uTime * 1.15) * 0.36;
    float w2 = cos(p.x * 0.086 - p.y * 0.064 - uTime * 1.55) * 0.22;
    float w3 = sin(p.x * 0.145 + p.y * 0.118 + uTime * 2.15) * 0.12;
    float totalH = (w1 + w2 + w3) * shoreAtten * farAtten * uOrbitOcean;

    worldPos.y += totalH;
    vWorldPos = worldPos.xyz;
    vWaveCrest = (w1 + w2) * shoreAtten;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uThemeDark;
  uniform float uOpacity;
  uniform vec2 uCenterXZ;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  varying vec3 vWorldPos;
  varying float vWaveCrest;

  float hashWater(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noiseWater(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hashWater(i), hashWater(i + vec2(1.0, 0.0)), u.x),
      mix(hashWater(i + vec2(0.0, 1.0)), hashWater(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    if (uOpacity <= 0.008) discard;

    vec3 toCam = cameraPosition - vWorldPos;
    float viewDist = length(toCam);
    vec3 V = toCam / max(0.001, viewDist);

    // Distance-bandlimited analytical multi-wave normal (4x faster than finite-difference heightfields)
    float detailAtten = 1.0 / (1.0 + viewDist * 0.0075);
    vec2 p = vWorldPos.xz;

    vec2 k1 = vec2(0.055, 0.038);
    float w1 = dot(k1, p) + uTime * 1.15;
    float c1 = cos(w1) * 0.52;

    vec2 k2 = vec2(-0.088, 0.062);
    float w2 = dot(k2, p) - uTime * 1.48 + sin(w1) * 0.22;
    float c2 = cos(w2) * 0.34;

    vec2 k3 = vec2(0.165, 0.125);
    float w3 = dot(k3, p) + uTime * 2.05;
    float c3 = cos(w3) * 0.16 * detailAtten;

    vec2 k4 = vec2(-0.28, 0.21);
    float w4 = dot(k4, p) - uTime * 2.65;
    float c4 = cos(w4) * 0.085 * detailAtten * detailAtten;

    float dhdx = c1 * k1.x + c2 * k2.x + c3 * k3.x + c4 * k4.x;
    float dhdz = c1 * k1.y + c2 * k2.y + c3 * k3.y + c4 * k4.y;

    float foamNoise = noiseWater(p * 0.20 + vec2(uTime * 0.35, -uTime * 0.25));
    dhdx += (foamNoise - 0.5) * 0.09 * detailAtten;
    dhdz += (0.5 - foamNoise) * 0.08 * detailAtten;

    vec3 N = normalize(vec3(-dhdx, 1.0, -dhdz));
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    float ndv = max(dot(N, V), 0.001);
    float fresnel = clamp(0.03 + 0.97 * pow(1.0 - ndv, 4.2), 0.0, 1.0);

    // Deep abyssal + subsurface scattering body colors
    vec3 dayDeep = vec3(0.028, 0.145, 0.265);
    vec3 dayShallow = vec3(0.085, 0.385, 0.465);
    vec3 nightDeep = vec3(0.012, 0.045, 0.105);
    vec3 nightShallow = vec3(0.042, 0.155, 0.265);

    vec3 deepCol = mix(dayDeep, nightDeep, uThemeDark);
    vec3 shallowCol = mix(dayShallow, nightShallow, uThemeDark);
    float crestLift = smoothstep(-0.22, 0.42, vWaveCrest) * detailAtten;
    vec3 waterBody = mix(deepCol, shallowCol, crestLift * 0.72 + (1.0 - ndv) * 0.22);

    // Sky Fresnel reflection gradient matching hero-ocean twilight
    vec3 daySkyHorizon = vec3(0.74, 0.85, 0.93);
    vec3 daySkyZenith = vec3(0.32, 0.56, 0.76);
    vec3 nightSkyHorizon = vec3(0.11, 0.22, 0.39);
    vec3 nightSkyZenith = vec3(0.03, 0.08, 0.19);
    vec3 skyRefl = mix(
      mix(daySkyHorizon, daySkyZenith, clamp(ndv * 1.4, 0.0, 1.0)),
      mix(nightSkyHorizon, nightSkyZenith, clamp(ndv * 1.4, 0.0, 1.0)),
      uThemeDark
    );

    vec3 col = mix(waterBody, skyRefl, fresnel * 0.88);

    // Sparkling solar / lunar specular glitter path
    float ndh = max(dot(N, H), 0.0);
    float specSharp = pow(ndh, 240.0) * 1.85;
    float specSheen = pow(ndh, 24.0) * 0.24;
    vec3 specCol = mix(vec3(1.0, 0.94, 0.80), vec3(0.66, 0.84, 1.0), uThemeDark);
    col += specCol * (specSharp + specSheen);

    // Subtle breaking crest foam & volcanic coastal shoreline mist ring
    float shoreDist = length(vWorldPos.xz - uCenterXZ);
    float coastalFoamBand = exp(-pow((shoreDist - 102.0) / 14.0, 2.0));
    float waveFoam = smoothstep(0.68, 0.94, crestLift + foamNoise * 0.42) * 0.26 * detailAtten;
    float shoreFoam = coastalFoamBand * smoothstep(0.38, 0.78, foamNoise) * 0.45;
    vec3 foamCol = mix(vec3(0.95, 0.98, 1.0), vec3(0.55, 0.72, 0.90), uThemeDark);
    col = mix(col, foamCol, clamp(waveFoam + shoreFoam, 0.0, 0.65));

    // Seamless atmospheric distance haze melting water horizon into uFogColor
    float horizonFog = smoothstep(260.0, 960.0, viewDist);
    col = mix(col, uFogColor, horizonFog * 0.88);

    float outerEdgeAlpha = 1.0 - smoothstep(680.0, 1080.0, shoreDist);
    float finalAlpha = outerEdgeAlpha * uOpacity;
    if (finalAlpha < 0.008) discard;

    gl_FragColor = vec4(col, finalAlpha);
  }
`;

function OceanSurface({
  themeDarkRef,
  oceanOpacityRef,
  oceanCenterRef,
  oceanSunDirRef,
  fogColorRef,
}: {
  themeDarkRef: { value: number };
  oceanOpacityRef: React.MutableRefObject<number>;
  oceanCenterRef: React.MutableRefObject<{ x: number; y: number; z: number }>;
  oceanSunDirRef: React.MutableRefObject<THREE.Vector3>;
  fogColorRef: React.MutableRefObject<THREE.Color>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeDark: { value: 0 },
      uOpacity: { value: 0 },
      uOrbitOcean: { value: 0 },
      uCenterXZ: { value: new THREE.Vector2(0, -480) },
      uSunDir: { value: new THREE.Vector3(0.0, 0.24, 0.97) },
      uFogColor: { value: new THREE.Color("#dbe8f4") },
    }),
    [],
  );

  useFrame(({ clock }) => {
    const op = oceanOpacityRef.current;
    if (meshRef.current) {
      meshRef.current.visible = op > 0.01;
      if (op > 0.01) {
        meshRef.current.position.set(
          oceanCenterRef.current.x,
          oceanCenterRef.current.y,
          oceanCenterRef.current.z,
        );
      }
    }
    if (matRef.current && op > 0.01) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
      matRef.current.uniforms.uThemeDark.value = themeDarkRef.value;
      matRef.current.uniforms.uOpacity.value = op;
      matRef.current.uniforms.uOrbitOcean.value = op;
      matRef.current.uniforms.uCenterXZ.value.set(
        oceanCenterRef.current.x,
        oceanCenterRef.current.z,
      );
      matRef.current.uniforms.uSunDir.value.copy(oceanSunDirRef.current);
      matRef.current.uniforms.uFogColor.value.copy(fogColorRef.current);
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, 20, -480]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
      visible={false}
      frustumCulled={false}
    >
      <planeGeometry args={[2200, 2200, 36, 36]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={OCEAN_VERT}
        fragmentShader={OCEAN_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite
      />
    </mesh>
  );
}

function OrbitPerimeterClouds({
  themeDarkRef,
  sunsetMixRef,
  orbitCloudOpacityRef,
  orbitMoveRef,
  anchorRef,
  isMobile,
}: {
  themeDarkRef: { value: number };
  sunsetMixRef: React.MutableRefObject<number>;
  orbitCloudOpacityRef: React.MutableRefObject<number>;
  orbitMoveRef: React.MutableRefObject<number>;
  anchorRef: React.MutableRefObject<{ x: number; y: number; z: number }>;
  isMobile: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const tintColor = useMemo(() => new THREE.Color(), []);
  const sunsetTint = useMemo(() => new THREE.Color(), []);
  const dayTint = useMemo(() => new THREE.Color("#ffffff"), []);
  const nightTint = useMemo(() => new THREE.Color("#a8c2e0"), []);
  const daySunsetTint = useMemo(() => new THREE.Color("#ffd4ad"), []);
  const nightSunsetTint = useMemo(() => new THREE.Color("#c2776e"), []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const dark = themeDarkRef.value;
    const sunset = sunsetMixRef.current;
    const targetOp = THREE.MathUtils.lerp(0.90, 0.62, dark) * orbitCloudOpacityRef.current;
    if (targetOp <= 0.01) {
      groupRef.current.visible = false;
      return;
    }
    const t = clock.getElapsedTime();
    groupRef.current.position.set(
      anchorRef.current.x,
      anchorRef.current.y,
      anchorRef.current.z,
    );
    // Smooth monotonic angular drift layered gently onto orbital progress (zero sinusoidal reversal wobble)
    groupRef.current.rotation.y = orbitMoveRef.current * 0.22 + t * 0.014;
    tintColor.copy(dayTint).lerp(nightTint, dark);
    sunsetTint.copy(daySunsetTint).lerp(nightSunsetTint, dark);
    tintColor.lerp(sunsetTint, sunset);
    syncCloudGroupAppearance(groupRef.current, tintColor, targetOp);
  });

  const seg = isMobile ? 5 : 7;
  return (
    <group ref={groupRef} renderOrder={5} visible={false}>
      <Clouds
        texture={CLOUD_TEXTURE_PATH}
        material={CloudBasicMaterial}
        limit={48}
        range={48}
        frustumCulled={false}
      >
        <Cloud
          seed={701}
          position={[215, 36, 65]}
          bounds={[78, 16, 56]}
          segments={seg}
          volume={52}
          smallestVolume={0.65}
          opacity={0.88}
          speed={0.08}
          growth={3.2}
          fade={0}
          color="#f4f8fc"
        />
        <Cloud
          seed={702}
          position={[-215, 34, -25]}
          bounds={[82, 16, 58]}
          segments={seg}
          volume={54}
          smallestVolume={0.65}
          opacity={0.86}
          speed={0.08}
          growth={3.4}
          fade={0}
          color="#ffffff"
        />
        <Cloud
          seed={703}
          position={[148, 42, -195]}
          bounds={[74, 15, 52]}
          segments={seg}
          volume={46}
          smallestVolume={0.62}
          opacity={0.78}
          speed={0.09}
          growth={3.1}
          fade={0}
          color="#eef4f8"
        />
        <Cloud
          seed={704}
          position={[-152, 44, 185]}
          bounds={[76, 15, 54]}
          segments={seg}
          volume={48}
          smallestVolume={0.62}
          opacity={0.80}
          speed={0.08}
          growth={3.1}
          fade={0}
          color="#fffdf5"
        />
        <Cloud
          seed={705}
          position={[35, 48, -245]}
          bounds={[72, 14, 48]}
          segments={seg - 1}
          volume={42}
          smallestVolume={0.62}
          opacity={0.72}
          speed={0.07}
          growth={3.0}
          fade={0}
          color="#eef4f8"
        />
        <Cloud
          seed={706}
          position={[-48, 46, 238]}
          bounds={[72, 14, 48]}
          segments={seg - 1}
          volume={44}
          smallestVolume={0.62}
          opacity={0.74}
          speed={0.07}
          growth={3.0}
          fade={0}
          color="#ffffff"
        />
      </Clouds>
    </group>
  );
}

/**
 * SkyClinics `Bu` Background Cloud Architecture:
 * - Camera-locked at p = 545 (behind Sun/Moon & Mt. Mayon)
 * - `renderOrder={-100}` + `depthWrite={false}` -> always draws BEFORE Mt. Mayon so zero ridge Z-clipping occurs
 * - Desktop pointer parallax + Rear Circular Cloud-Punch Ring behind Mt. Mayon
 */
function BackgroundSkyClouds({
  themeDarkRef,
  fadeOutRef,
  smoothPtrRef,
  isMobile,
}: CloudZoneSharedProps) {
  const { camera, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Group>(null);
  const pointerParallaxRef = useRef({ x: 0, y: 0 });
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(), []);
  const tintColor = useMemo(() => new THREE.Color(), []);
  const dayTint = useMemo(() => new THREE.Color("#ffffff"), []);
  const nightTint = useMemo(() => new THREE.Color("#6e8cb5"), []);

  const camDist = 545;
  const perspFov = (camera as THREE.PerspectiveCamera).fov || 16;
  const aspect = Math.max(0.38, size.width / Math.max(1, size.height));
  const frustum = useMemo(
    () => getFrustumSizeAtDistance(perspFov, aspect, camDist),
    [perspFov, aspect],
  );

  const segments = isMobile ? 5 : 10;
  const ringInnerSegments = isMobile ? 8 : 12;
  const ringOuterSegments = isMobile ? 9 : 14;

  const layers = useMemo(() => {
    const { width: w, height: h } = frustum;
    const narrowT = THREE.MathUtils.clamp((1.15 - aspect) / (1.15 - 0.45), 0, 1);
    const ringRadius = Math.min(h * 0.48, w * 0.42);
    const ringX = w * THREE.MathUtils.lerp(0.145, 0.085, narrowT);
    const ringY = -h * THREE.MathUtils.lerp(0.01, 0.04, narrowT);
    return {
      L1Pos: [-w * 0.34, -h * 0.14, 0] as [number, number, number],
      L1Bounds: [w * 0.56, h * 0.44, 24] as [number, number, number],
      L1Vol: Math.max(18, w * 0.26),

      L2Pos: [-w * 0.22, h * 0.46, 12] as [number, number, number],
      L2Bounds: [w * 0.64, h * 0.18, 16] as [number, number, number],
      L2Vol: Math.max(16, w * 0.22),

      L3Pos: [-w * 0.46, h * 0.22, 18] as [number, number, number],
      L3Bounds: [w * 0.28, h * 0.28, 14] as [number, number, number],
      L3Vol: Math.max(16, w * 0.22),

      L4Pos: [w * 0.48, h * 0.24, 20] as [number, number, number],
      L4Bounds: [w * 0.24, h * 0.26, 14] as [number, number, number],
      L4Vol: Math.max(15, w * 0.20),

      // Dual-layer Rear Circular Cloud-Punch Wreath centered behind Mt. Mayon & Sun/Moon
      RingPos: [ringX, ringY, 16] as [number, number, number],
      RingInnerBounds: [ringRadius, ringRadius, 12] as [number, number, number],
      RingInnerVol: Math.max(12, Math.min(h * 0.21, w * 0.24)),
      RingInnerDistribute: makeCircularRingDistribute(
        55,
        ringInnerSegments,
        0.84,
        1.06,
        0.82,
        1.26,
        1.0,
      ),

      RingOuterBounds: [ringRadius * 1.16, ringRadius * 1.16, 16] as [number, number, number],
      RingOuterVol: Math.max(15, Math.min(h * 0.26, w * 0.29)),
      RingOuterDistribute: makeCircularRingDistribute(
        155,
        ringOuterSegments,
        0.96,
        1.22,
        0.88,
        1.34,
        1.0,
      ),
    };
  }, [frustum, aspect, ringInnerSegments, ringOuterSegments]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const dark = themeDarkRef.value;
    // Mirror SkyClinics /aesthetics: recede background clouds softly at night so stars & Moon shine cleanly
    const targetOp = THREE.MathUtils.lerp(1.0, 0.48, dark) * fadeOutRef.current;
    if (targetOp <= 0.01) {
      groupRef.current.visible = false;
      return;
    }

    const t = clock.getElapsedTime();
    const ptrX = isMobile ? 0 : (smoothPtrRef.current.x - 0.5) * 2;
    const ptrY = isMobile ? 0 : (smoothPtrRef.current.y - 0.5) * 2;
    pointerParallaxRef.current.x = THREE.MathUtils.lerp(pointerParallaxRef.current.x, ptrX, 0.05);
    pointerParallaxRef.current.y = THREE.MathUtils.lerp(pointerParallaxRef.current.y, ptrY, 0.05);

    forwardVec.set(0, 0, -1).applyQuaternion(camera.quaternion);
    rightVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
    upVec.set(0, 1, 0).applyQuaternion(camera.quaternion);

    groupRef.current.position
      .copy(camera.position)
      .addScaledVector(forwardVec, camDist)
      .addScaledVector(rightVec, -pointerParallaxRef.current.x * 3.2)
      .addScaledVector(upVec, pointerParallaxRef.current.y * 1.6);
    groupRef.current.quaternion.copy(camera.quaternion);

    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = t * 0.036;
      const breathe = 1 + Math.sin(t * 0.55) * 0.032;
      innerRingRef.current.scale.set(breathe, breathe, 1);
      innerRingRef.current.position.set(
        layers.RingPos[0] + Math.cos(t * 0.42) * 1.4,
        layers.RingPos[1] + Math.sin(t * 0.52) * 1.1,
        layers.RingPos[2],
      );
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = -t * 0.024;
      const breatheOuter = 1 + Math.cos(t * 0.45) * 0.036;
      outerRingRef.current.scale.set(breatheOuter, breatheOuter, 1);
      outerRingRef.current.position.set(
        layers.RingPos[0] - Math.sin(t * 0.36) * 1.6,
        layers.RingPos[1] + Math.cos(t * 0.44) * 1.2,
        layers.RingPos[2] - 4,
      );
    }

    tintColor.copy(dayTint).lerp(nightTint, dark);
    syncCloudGroupAppearance(groupRef.current, tintColor, targetOp);
  });

  return (
    <group ref={groupRef} renderOrder={-100}>
      <Clouds
        texture={CLOUD_TEXTURE_PATH}
        material={CloudBasicMaterial}
        limit={160}
        range={160}
        frustumCulled={false}
      >
        <Cloud
          seed={11}
          position={layers.L1Pos}
          bounds={layers.L1Bounds}
          segments={segments}
          volume={layers.L1Vol}
          smallestVolume={0.65}
          opacity={0.95}
          speed={0.18}
          growth={4.6}
          fade={0}
          color="#eef4f8"
        />
        <Cloud
          seed={22}
          position={layers.L2Pos}
          bounds={layers.L2Bounds}
          segments={segments}
          volume={layers.L2Vol}
          smallestVolume={0.65}
          opacity={0.82}
          speed={0.20}
          growth={4.0}
          fade={0}
          color="#eef4f8"
        />
        <Cloud
          seed={33}
          position={layers.L3Pos}
          bounds={layers.L3Bounds}
          segments={Math.round(segments * 0.85)}
          volume={layers.L3Vol}
          smallestVolume={0.65}
          opacity={0.88}
          speed={0.22}
          growth={3.8}
          fade={0}
          color="#fffdf5"
        />
        <Cloud
          seed={44}
          position={layers.L4Pos}
          bounds={layers.L4Bounds}
          segments={Math.round(segments * 0.8)}
          volume={layers.L4Vol}
          smallestVolume={0.65}
          opacity={0.86}
          speed={0.22}
          growth={3.8}
          fade={0}
          color="#fffdf5"
        />
        <Cloud
          ref={innerRingRef}
          seed={55}
          position={layers.RingPos}
          bounds={layers.RingInnerBounds}
          segments={ringInnerSegments}
          volume={layers.RingInnerVol}
          smallestVolume={0.76}
          distribute={layers.RingInnerDistribute}
          opacity={0.92}
          speed={0.24}
          growth={3.4}
          fade={0}
          color="#ffffff"
        />
        <Cloud
          ref={outerRingRef}
          seed={155}
          position={layers.RingPos}
          bounds={layers.RingOuterBounds}
          segments={ringOuterSegments}
          volume={layers.RingOuterVol}
          smallestVolume={0.74}
          distribute={layers.RingOuterDistribute}
          opacity={0.82}
          speed={0.20}
          growth={4.0}
          fade={0}
          color="#eef4f8"
        />
      </Clouds>
    </group>
  );
}

/**
 * Midground Alpine Cloud Sea (`T = 240`, `renderOrder={4}`, `fade={0}`):
 * Wraps the bottom skirts of distant Mt. Mayon in a thick rolling cloud blanket
 * and breathes translucent slope wisps across lower foothills while gliding at ~2x Mayon parallax speed.
 */
function MidHorizonCloudSea({
  themeDarkRef,
  fadeOutRef,
  scrollProgressRef,
  horizonClearRef,
  smoothPtrRef,
  isMobile,
}: CloudZoneSharedProps) {
  const { camera, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(), []);
  const tintColor = useMemo(() => new THREE.Color(), []);
  const dayTint = useMemo(() => new THREE.Color("#ffffff"), []);
  const nightTint = useMemo(() => new THREE.Color("#9db7d9"), []);

  const camDist = 240;
  const perspFov = (camera as THREE.PerspectiveCamera).fov || 16;
  const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
  const frustum = useMemo(
    () => getFrustumSizeAtDistance(perspFov, aspect, camDist),
    [perspFov, aspect],
  );

  const segments = isMobile ? 6 : 12;

  const layers = useMemo(() => {
    const { width: w, height: h } = frustum;
    const horizonAnchorY = -h * 0.36;
    return {
      M1Pos: [-w * 0.22, horizonAnchorY + h * 0.02, 0] as [number, number, number],
      M1Bounds: [w * 0.68, h * 0.24, 16] as [number, number, number],
      M1Vol: Math.max(16, w * 0.34),

      M2Pos: [w * 0.24, horizonAnchorY - h * 0.02, 6] as [number, number, number],
      M2Bounds: [w * 0.56, h * 0.20, 14] as [number, number, number],
      M2Vol: Math.max(15, w * 0.30),

      // Translucent lower-slope wisp right across Mayon's base foothills
      M3Pos: [w * 0.15, horizonAnchorY + h * 0.09, 12] as [number, number, number],
      M3Bounds: [w * 0.34, h * 0.14, 8] as [number, number, number],
      M3Vol: Math.max(11, w * 0.21),
    };
  }, [frustum]);

  useFrame(() => {
    if (!groupRef.current) return;
    const dark = themeDarkRef.value;
    const horizonMult = horizonClearRef ? horizonClearRef.current : 1;
    const targetOp = THREE.MathUtils.lerp(0.95, 0.72, dark) * fadeOutRef.current * horizonMult;
    if (targetOp <= 0.01) {
      groupRef.current.visible = false;
      return;
    }

    const fall = scrollProgressRef.current;
    const ptrX = isMobile ? 0 : (smoothPtrRef.current.x - 0.5) * 2;
    const ptrY = isMobile ? 0 : (smoothPtrRef.current.y - 0.5) * 2;

    forwardVec.set(0, 0, -1).applyQuaternion(camera.quaternion);
    rightVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
    upVec.set(0, 1, 0).applyQuaternion(camera.quaternion);

    // Mid-speed scroll ascent & horizontal shift as camera plunges Hero -> Drop
    const yScrollLift = fall * frustum.height * 0.32;
    groupRef.current.position
      .copy(camera.position)
      .addScaledVector(forwardVec, camDist)
      .addScaledVector(rightVec, -ptrX * 1.4)
      .addScaledVector(upVec, ptrY * 0.7 + yScrollLift);
    groupRef.current.quaternion.copy(camera.quaternion);

    tintColor.copy(dayTint).lerp(nightTint, dark);
    syncCloudGroupAppearance(groupRef.current, tintColor, targetOp);
  });

  return (
    <group ref={groupRef} renderOrder={4}>
      <Clouds
        texture={CLOUD_TEXTURE_PATH}
        material={CloudBasicMaterial}
        limit={140}
        range={140}
        frustumCulled={false}
      >
        <Cloud
          seed={81}
          position={layers.M1Pos}
          bounds={layers.M1Bounds}
          segments={segments}
          volume={layers.M1Vol}
          smallestVolume={0.65}
          opacity={0.94}
          speed={0.12}
          growth={2.8}
          fade={0}
          color="#eef4f8"
        />
        <Cloud
          seed={82}
          position={layers.M2Pos}
          bounds={layers.M2Bounds}
          segments={segments}
          volume={layers.M2Vol}
          smallestVolume={0.65}
          opacity={0.90}
          speed={0.14}
          growth={2.6}
          fade={0}
          color="#ffffff"
        />
        <Cloud
          seed={83}
          position={layers.M3Pos}
          bounds={layers.M3Bounds}
          segments={Math.round(segments * 0.7)}
          volume={layers.M3Vol}
          smallestVolume={0.62}
          opacity={0.60}
          speed={0.22}
          growth={2.8}
          fade={0}
          color="#ffffff"
        />
      </Clouds>
    </group>
  );
}

/**
 * SkyClinics `zu` Foreground Cloud Architecture (`T = 48`, `fade={0}`, `frustumCulled={false}`):
 * - Lens-locked just 48 units ahead of camera (~11x foreground speed vs Mayon)
 * - `L1` seals the bottom horizon cutoff edge; `L2` builds left-side billowing clouds;
 * - `L3` breathes translucent wisps across lower slopes; `L4` forms the Foreground Circular Cloud-Punch Ring
 *   so Mt. Mayon stays clearly framed through the open portal while foreground clouds rush upward during Drop!
 */
function ForegroundLensClouds({
  themeDarkRef,
  fadeOutRef,
  scrollProgressRef,
  horizonClearRef,
  smoothPtrRef,
  isMobile,
}: CloudZoneSharedProps) {
  const { camera, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const foreInnerRingRef = useRef<THREE.Group>(null);
  const foreOuterRingRef = useRef<THREE.Group>(null);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(), []);
  const tintColor = useMemo(() => new THREE.Color(), []);
  const dayTint = useMemo(() => new THREE.Color("#ffffff"), []);
  const nightTint = useMemo(() => new THREE.Color("#c6dcf4"), []);

  const camDist = 48;
  const perspFov = (camera as THREE.PerspectiveCamera).fov || 16;
  const aspect = Math.max(0.38, size.width / Math.max(1, size.height));
  const frustum = useMemo(
    () => getFrustumSizeAtDistance(perspFov, aspect, camDist),
    [perspFov, aspect],
  );

  const segments = isMobile ? 6 : 12;
  const foreRingInnerSegments = isMobile ? 9 : 16;
  const foreRingOuterSegments = isMobile ? 10 : 18;

  const layers = useMemo(() => {
    const { width: w, height: h } = frustum;
    const narrowT = THREE.MathUtils.clamp((1.25 - aspect) / (1.25 - 0.42), 0, 1);
    const bottomEdge = -h / 2;
    const bandHeight = h * THREE.MathUtils.lerp(0.14, 0.21, narrowT);
    const floorY = bottomEdge - THREE.MathUtils.lerp(1.35, 2.0, narrowT);
    const foreRingRadius = Math.min(h * 0.54, w * 0.46);
    const ringX = w * THREE.MathUtils.lerp(0.135, 0.08, narrowT);
    const ringY = -h * THREE.MathUtils.lerp(0.015, 0.04, narrowT);

    return {
      // L1: Dense bottom horizon carpet erasing mountain floor cutoff (fade = 0!)
      L1Pos: [0, floorY, 0] as [number, number, number],
      L1Bounds: [w * 1.45, bandHeight * 1.8, 3] as [number, number, number],
      L1Vol: Math.max(2.2, w * 0.42),

      // L2: Left-wing foreground cumulus bank climbing organically on the left
      L2Pos: [-w * 0.38, floorY + h * 0.10, 1.5] as [number, number, number],
      L2Bounds: [w * 0.42, bandHeight * 1.2, 1.5] as [number, number, number],
      L2Vol: Math.max(1.8, w * 0.28),

      // L3: Right-lower slope mist veil breathing slowly (SkyClinics L3)
      L3Pos: [w * 0.30, floorY + h * 0.06, 2.0] as [number, number, number],
      L3Bounds: [w * 0.38, bandHeight * 1.05, 1.5] as [number, number, number],
      L3Vol: Math.max(1.6, w * 0.24),

      // L4: Dual-layer Foreground Circular Cloud-Punch Ring framing open skylight portal over Mt. Mayon
      RingPos: [ringX, ringY, 4.0] as [number, number, number],
      RingInnerBounds: [foreRingRadius, foreRingRadius, 2.2] as [number, number, number],
      RingInnerVol: Math.max(1.3, Math.min(h * 0.22, w * 0.25)),
      RingInnerDistribute: makeCircularRingDistribute(
        450,
        foreRingInnerSegments,
        0.86,
        1.08,
        0.82,
        1.26,
        1.0,
      ),

      RingOuterBounds: [foreRingRadius * 1.15, foreRingRadius * 1.15, 2.8] as [number, number, number],
      RingOuterVol: Math.max(1.6, Math.min(h * 0.27, w * 0.30)),
      RingOuterDistribute: makeCircularRingDistribute(
        550,
        foreRingOuterSegments,
        0.98,
        1.24,
        0.88,
        1.34,
        1.0,
      ),
    };
  }, [frustum, aspect, foreRingInnerSegments, foreRingOuterSegments]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const dark = themeDarkRef.value;
    const horizonMult = horizonClearRef ? horizonClearRef.current : 1;
    const targetOp = THREE.MathUtils.lerp(1.0, 0.78, dark) * fadeOutRef.current * horizonMult;
    if (targetOp <= 0.01) {
      groupRef.current.visible = false;
      return;
    }

    const t = clock.getElapsedTime();
    const fall = scrollProgressRef.current;
    const ptrX = isMobile ? 0 : (smoothPtrRef.current.x - 0.5) * 2;
    const ptrY = isMobile ? 0 : (smoothPtrRef.current.y - 0.5) * 2;

    forwardVec.set(0, 0, -1).applyQuaternion(camera.quaternion);
    rightVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
    upVec.set(0, 1, 0).applyQuaternion(camera.quaternion);

    // Fast lens-relative upward plunge as the user scrolls Hero -> Drop (~11x foreground parallax)
    const yScrollRush = fall * frustum.height * 0.78;
    groupRef.current.position
      .copy(camera.position)
      .addScaledVector(forwardVec, camDist)
      .addScaledVector(rightVec, -ptrX * 0.55)
      .addScaledVector(upVec, ptrY * 0.30 + yScrollRush);
    groupRef.current.quaternion.copy(camera.quaternion);

    if (foreInnerRingRef.current) {
      foreInnerRingRef.current.rotation.z = -t * 0.052 + Math.sin(t * 0.48) * 0.04;
      const breathe = 1 + Math.sin(t * 0.74 + 0.8) * 0.045;
      foreInnerRingRef.current.scale.set(breathe, breathe, 1);
      foreInnerRingRef.current.position.set(
        layers.RingPos[0] + Math.sin(t * 0.56) * 0.18,
        layers.RingPos[1] + Math.cos(t * 0.62) * 0.14,
        layers.RingPos[2],
      );
    }
    if (foreOuterRingRef.current) {
      foreOuterRingRef.current.rotation.z = t * 0.036 + Math.cos(t * 0.38) * 0.032;
      const breatheOuter = 1 + Math.cos(t * 0.58 + 0.4) * 0.05;
      foreOuterRingRef.current.scale.set(breatheOuter, breatheOuter, 1);
      foreOuterRingRef.current.position.set(
        layers.RingPos[0] - Math.cos(t * 0.46) * 0.22,
        layers.RingPos[1] + Math.sin(t * 0.52) * 0.16,
        layers.RingPos[2] - 0.6,
      );
    }

    tintColor.copy(dayTint).lerp(nightTint, dark);
    syncCloudGroupAppearance(groupRef.current, tintColor, targetOp);
  });

  return (
    <group ref={groupRef} renderOrder={10}>
      <Clouds
        texture={CLOUD_TEXTURE_PATH}
        material={CloudBasicMaterial}
        limit={240}
        range={240}
        frustumCulled={false}
      >
        <Cloud
          seed={150}
          position={layers.L1Pos}
          bounds={layers.L1Bounds}
          segments={Math.round(segments * 1.25)}
          volume={layers.L1Vol}
          smallestVolume={0.68}
          opacity={1.0}
          fade={0}
          speed={0.14}
          growth={3.2}
          color="#ebebeb"
        />
        <Cloud
          seed={200}
              position={layers.L2Pos}
              bounds={layers.L2Bounds}
              segments={segments}
              volume={layers.L2Vol}
              smallestVolume={0.65}
              opacity={0.92}
              fade={0}
              speed={0.22}
              growth={3.2}
              color="#ffffff"
            />
            <Cloud
              seed={300}
              position={layers.L3Pos}
              bounds={layers.L3Bounds}
              segments={Math.round(segments * 0.85)}
              volume={layers.L3Vol}
              smallestVolume={0.62}
              opacity={0.72}
              fade={0}
              growth={3.4}
              speed={0.34}
              color="#ffffff"
            />
        <Cloud
          ref={foreInnerRingRef}
          seed={450}
          position={layers.RingPos}
          bounds={layers.RingInnerBounds}
          segments={foreRingInnerSegments}
          volume={layers.RingInnerVol}
          smallestVolume={0.78}
          distribute={layers.RingInnerDistribute}
          opacity={0.86}
          fade={0}
          growth={2.6}
          speed={0.46}
          color="#ffffff"
        />
        <Cloud
          ref={foreOuterRingRef}
          seed={550}
          position={layers.RingPos}
          bounds={layers.RingOuterBounds}
          segments={foreRingOuterSegments}
          volume={layers.RingOuterVol}
          smallestVolume={0.74}
          distribute={layers.RingOuterDistribute}
          opacity={0.76}
          fade={0}
          growth={3.1}
          speed={0.34}
          color="#f4f8fc"
        />
      </Clouds>
    </group>
  );
}

const BUS_PARALLAX_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Midground 2: Textured volcanic foothills, dramatic sunset clouds & leafy horizon treeline moving left-to-right
const BUS_FOOTHILLS_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uTravel;
  uniform float uAlpha;
  uniform float uRise;
  uniform float uSpeed;
  uniform float uThemeDark;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float h21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float n2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
      mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm4(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * n2(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  // Evaluate forested tree-crown silhouette at sample coordinate x
  float sampleTreeCrownH(float x) {
    float c1Idx = floor(x * 13.0);
    float c1F = fract(x * 13.0) - 0.5;
    float c1Seed = h21(vec2(c1Idx, 3.7));
    float dome1 = sqrt(max(0.0, 1.0 - min(1.0, (c1F * c1F) / 0.34))) * (0.012 + c1Seed * 0.022);

    float c2Idx = floor(x * 29.0 + 0.37);
    float c2F = fract(x * 29.0 + 0.37) - 0.5;
    float c2Seed = h21(vec2(c2Idx, 9.1));
    float dome2 = sqrt(max(0.0, 1.0 - min(1.0, (c2F * c2F) / 0.36))) * (0.008 + c2Seed * 0.015);

    float foliageBreak = n2(vec2(x * 85.0, 2.4)) * 0.009 + n2(vec2(x * 165.0, 6.2)) * 0.0045;
    return 0.440 + dome1 + dome2 * 0.72 + foliageBreak;
  }

  void main() {
    if (uAlpha <= 0.004) discard;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    float dark = clamp(uThemeDark, 0.0, 1.0);
    float sunX = 0.56;
    float sunProximity = exp(-abs(vUv.x - sunX) * 2.8);
    // Smooth coastal rise along Albay highway so treeline lifts naturally in front of the bay
    float sy = vUv.y + (1.0 - clamp(uRise, 0.0, 1.0)) * 0.16;

    // 1. Far textured foothills ridge flanking the valley horizon (0.36x parallax speed)
    float farX = vUv.x * aspect - uTravel * 0.36;
    float farBase = 0.464
      + sin(farX * 1.15 + 0.7) * 0.016
      + fbm4(vec2(farX * 1.9, 1.4)) * 0.030;
    float farMask = smoothstep(farBase + 0.004, farBase - 0.004, sy)
      * smoothstep(0.30, 0.39, sy);
    float ridgeTex = fbm4(vec2(farX * 8.5, sy * 28.0));
    vec3 farShadow = mix(vec3(0.28, 0.14, 0.13), vec3(0.14, 0.095, 0.16), dark);
    vec3 farSunlit = mix(vec3(0.86, 0.44, 0.18), vec3(0.72, 0.34, 0.18), dark);
    vec3 farCol = mix(farShadow, farSunlit, clamp(ridgeTex * 0.65 + sunProximity * 0.45, 0.0, 1.0));
    float crestRim = smoothstep(farBase - 0.014, farBase, sy) * farMask;
    farCol += mix(vec3(1.0, 0.68, 0.28), vec3(0.95, 0.54, 0.22), dark) * crestRim * (0.28 + sunProximity * 0.35);

    // 2. Dramatic low sunset mist & fiery cumulus ribbons drifting along valley & Mayon shoulders (0.48x)
    float lcX = vUv.x * aspect - uTravel * 0.48 - uTime * 0.014;
    float lcWarp = fbm4(vec2(lcX * 1.2, sy * 5.5));
    float lcBody = fbm4(vec2(lcX * 2.1 + lcWarp * 0.5, (sy - 0.50) * 8.5));
    float lowCloudAlpha = smoothstep(0.42, 0.76, lcBody)
      * smoothstep(0.435, 0.495, sy)
      * (1.0 - smoothstep(0.555, 0.66, sy)) * 0.54;
    vec3 cloudShadowCol = mix(vec3(0.52, 0.20, 0.16), vec3(0.22, 0.12, 0.20), dark);
    vec3 cloudGoldCol   = mix(vec3(1.0, 0.78, 0.38), vec3(0.96, 0.58, 0.26), dark);
    vec3 lowCloudCol = mix(cloudShadowCol, cloudGoldCol, clamp(sunProximity * 0.72 + (1.0 - (sy - 0.44) * 5.0) * 0.45, 0.0, 1.0));

    // Warm valley golden haze right behind the treeline around the setting sun
    float valleyHaze = exp(-abs(sy - 0.468) * 32.0) * (0.26 + sunProximity * 0.46);
    vec3 hazeCol = mix(vec3(1.0, 0.72, 0.30), vec3(0.96, 0.54, 0.22), dark);

    // 3. Textured tropical horizon treeline canopy with 3-tap micro-motion blur (0.72x parallax speed)
    float treeXBase = vUv.x * aspect - uTravel * 0.72;
    float treeBlur = 0.0055 + uSpeed * 0.006;
    float treeMask = 0.0;
    float crownTopH = 0.445;
    for (int i = -1; i <= 1; i++) {
      float sx = treeXBase + float(i) * treeBlur;
      float th = sampleTreeCrownH(sx);
      crownTopH = max(crownTopH, th);
      treeMask += smoothstep(th + 0.0025, th - 0.0025, sy);
    }
    treeMask = (treeMask / 3.0) * smoothstep(0.30, 0.38, sy);

    float leafCluster = fbm4(vec2(treeXBase * 34.0, sy * 110.0));
    float fineLeaf = n2(vec2(treeXBase * 92.0, sy * 220.0));
    vec3 treeDeepCol   = mix(vec3(0.115, 0.052, 0.042), vec3(0.068, 0.036, 0.048), dark);
    vec3 treeRussetCol = mix(vec3(0.48, 0.20, 0.095), vec3(0.36, 0.145, 0.095), dark);
    vec3 treeCol = mix(treeDeepCol, treeRussetCol, clamp(leafCluster * 0.78 + fineLeaf * 0.28, 0.0, 1.0));

    // Warm sunset backlight rim glowing along treetop leaves nearest the horizon sun
    float treeTopRim = smoothstep(crownTopH - 0.015, crownTopH - 0.001, sy) * treeMask;
    treeCol += mix(vec3(1.0, 0.58, 0.18), vec3(0.96, 0.48, 0.18), dark) * treeTopRim * (0.45 + sunProximity * 0.65);

    vec3 col = hazeCol * valleyHaze;
    float a = valleyHaze * 0.72;

    col = mix(col, farCol, farMask);
    a = max(a, farMask * 0.94);

    col = mix(col, lowCloudCol, lowCloudAlpha);
    a = max(a, lowCloudAlpha);

    col = mix(col, treeCol, treeMask);
    a = max(a, treeMask);

    gl_FragColor = vec4(col, a * uAlpha);
  }
`;

// Midground 1: Perspective-foreshortened sunset meadow ground bed + 3-depth cogongrass layers with 5-tap speed blur
const BUS_GRASS_FRAG = /* glsl */ `
  uniform float uTravel;
  uniform float uAlpha;
  uniform float uRise;
  uniform float uSpeed;
  uniform float uThemeDark;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float h21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float n2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
      mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Evaluate organic jittered grass stalk column at horizontal coordinate sx (with wind lean, seed plume, & clumping)
  vec2 evalStalkSample(float sx, float yNorm, float colScale, float layerSeed) {
    float cell = floor(sx * colScale);
    float lx = fract(sx * colScale) - 0.5;
    float lxJitter = (h21(vec2(cell + 7.3, layerSeed + 11.7)) - 0.5) * 0.72;
    float clumpMod = mix(0.45, 1.18, n2(vec2(sx * 7.5 + layerSeed * 1.3, layerSeed * 2.1)));
    float rndH = h21(vec2(cell, layerSeed)) * clumpMod;
    float rndTilt = (h21(vec2(cell + 19.3, layerSeed + 5.1)) - 0.5) * 1.15;

    float stalkH = clamp(mix(0.36, 0.98, rndH), 0.18, 1.04);
    float tY = yNorm / stalkH;
    if (tY > 1.06 || yNorm < 0.0) return vec2(0.0);

    float bendX = rndTilt * (tY * tY) * 0.52;
    float seedPlume = smoothstep(0.70, 0.86, tY) * (1.0 - smoothstep(0.88, 1.04, tY)) * step(0.52, h21(vec2(cell + 3.1, layerSeed)));
    float halfW = mix(0.34, 0.035, pow(clamp(tY, 0.0, 1.0), 0.68)) + seedPlume * 0.15;

    float d = abs((lx - lxJitter) - bendX);
    float cov = (1.0 - smoothstep(halfW - 0.11, halfW + 0.11, d)) * smoothstep(0.0, 0.10, yNorm);
    float lightTone = clamp(tY * 0.80 + seedPlume * 0.36 + h21(vec2(cell, layerSeed + 2.7)) * 0.24, 0.0, 1.0);
    return vec2(cov, lightTone);
  }

  vec4 renderBlurredGrassLayer(
    float xBase,
    float y,
    float baseY,
    float topY,
    float colScale,
    float layerSeed,
    float blurSpan,
    vec3 stemShadowCol,
    vec3 bladeSunCol,
    vec3 plumeTipCol
  ) {
    float yNorm = (y - baseY) / max(0.01, topY - baseY);
    if (yNorm < -0.02 || yNorm > 1.04) return vec4(0.0);

    float covSum = 0.0;
    float toneSum = 0.0;
    bool mobileGrass = uResolution.x < 768.0;
    // Directional shutter blur + dual prime-frequency stalk overlay (5-tap on mobile, 9-tap on desktop)
    for (int i = -4; i <= 4; i++) {
      if (mobileGrass && (i < -2 || i > 2)) continue;
      float dx = (float(i) / (mobileGrass ? 2.0 : 4.0)) * blurSpan;
      vec2 s1 = evalStalkSample(xBase + dx, clamp(yNorm, 0.0, 1.05), colScale, layerSeed);
      vec2 s2 = evalStalkSample(xBase + dx + 0.37, clamp(yNorm, 0.0, 1.05), colScale * 0.73, layerSeed + 17.0);
      float combCov = max(s1.x, s2.x * 0.88);
      float combTone = s1.x >= s2.x * 0.88 ? s1.y : s2.y;
      covSum += combCov;
      toneSum += combCov * combTone;
    }
    float cov = clamp(covSum / (mobileGrass ? 4.2 : 7.5), 0.0, 1.0);
    float tone = covSum > 0.001 ? clamp(toneSum / covSum, 0.0, 1.0) : 0.0;

    vec3 col = mix(stemShadowCol, bladeSunCol, smoothstep(0.15, 0.78, tone));
    col = mix(col, plumeTipCol, smoothstep(0.75, 0.98, tone));
    return vec4(col, cov);
  }

  void main() {
    if (uAlpha <= 0.004) discard;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    float dark = clamp(uThemeDark, 0.0, 1.0);
    float sunX = 0.56;
    float sunGlowMask = exp(-abs(vUv.x - sunX) * 3.1);

    // Coastal meadow rises smoothly up out of bottom edge as bus approaches highway height
    float sy = vUv.y + (1.0 - clamp(uRise, 0.0, 1.0)) * 0.18;
    if (sy > 0.48) discard;

    // 0. True 3D perspective-projected meadow turf ground plane with 5-tap speed blur (eliminates vertical streaking near sill)
    float bedH = 0.432 + sin((vUv.x * aspect - uTravel * 1.15) * 1.4) * 0.004;
    float bedAlpha = 1.0 - smoothstep(bedH - 0.010, bedH + 0.004, sy);
    float bedDepth = clamp((sy - 0.08) / max(0.01, bedH - 0.08), 0.0, 1.0);

    float depthDist = 0.12 / max(0.014, 0.448 - sy);
    float perspX = (vUv.x - 0.5) * depthDist * aspect - uTravel * 1.45;
    float perspBlur = (0.065 + uSpeed * 0.11) * clamp(depthDist * 0.42, 0.35, 3.2);
    float turfAcc = 0.0;
    for (int i = -2; i <= 2; i++) {
      float dx = (float(i) / 2.0) * perspBlur;
      float nFine = n2(vec2((perspX + dx) * 3.2, depthDist * 2.8));
      float nPatch = n2(vec2((perspX + dx) * 0.85, depthDist * 0.95));
      turfAcc += nFine * 0.62 + nPatch * 0.38;
    }
    turfAcc /= 5.0;

    vec3 deepEarth   = mix(vec3(0.11, 0.092, 0.038), vec3(0.068, 0.056, 0.030), dark);
    vec3 midField    = mix(vec3(0.42, 0.335, 0.125), vec3(0.32, 0.25, 0.098), dark);
    vec3 sunlitTurf  = mix(vec3(0.76, 0.58, 0.22), vec3(0.64, 0.46, 0.18), dark);
    vec3 col = mix(deepEarth, midField, smoothstep(0.04, 0.72, bedDepth));
    col = mix(col, sunlitTurf, smoothstep(0.38, 0.84, turfAcc) * (0.45 + 0.55 * bedDepth));
    float alpha = bedAlpha;

    // Layer 1: Far dense golden field blades & feathery seed plumes (1.28x speed, silky blur)
    vec4 gFar = renderBlurredGrassLayer(
      vUv.x * aspect - uTravel * 1.28,
      sy,
      0.345,
      0.448,
      142.0,
      11.0,
      0.018 + uSpeed * 0.022,
      mix(vec3(0.24, 0.21, 0.08), vec3(0.17, 0.15, 0.065), dark),
      mix(vec3(0.68, 0.54, 0.21), vec3(0.58, 0.44, 0.18), dark),
      mix(vec3(1.00, 0.78, 0.34), vec3(0.95, 0.66, 0.26), dark)
    );
    col = mix(col, gFar.rgb, gFar.a);
    alpha = max(alpha, gFar.a);

    // Layer 2: Mid tall countryside stalks & waving olive blades (2.10x speed, medium motion blur)
    vec4 gMid = renderBlurredGrassLayer(
      vUv.x * aspect - uTravel * 2.10,
      sy,
      0.275,
      0.428,
      78.0,
      27.0,
      0.030 + uSpeed * 0.036,
      mix(vec3(0.13, 0.12, 0.045), vec3(0.095, 0.085, 0.038), dark),
      mix(vec3(0.54, 0.44, 0.16), vec3(0.45, 0.36, 0.13), dark),
      mix(vec3(0.96, 0.74, 0.30), vec3(0.88, 0.62, 0.24), dark)
    );
    col = mix(col, gMid.rgb, gMid.a * 0.90);
    alpha = max(alpha, gMid.a * 0.90);

    // Layer 3: Near roadside fast-whipping tall grass stalks & backlit silhouettes (3.45x speed, wide streak blur)
    vec4 gNear = renderBlurredGrassLayer(
      vUv.x * aspect - uTravel * 3.45,
      sy,
      0.21,
      0.392,
      36.0,
      43.0,
      0.052 + uSpeed * 0.065,
      mix(vec3(0.075, 0.065, 0.030), vec3(0.055, 0.048, 0.028), dark),
      mix(vec3(0.36, 0.28, 0.105), vec3(0.28, 0.22, 0.090), dark),
      mix(vec3(0.84, 0.56, 0.20), vec3(0.76, 0.48, 0.18), dark)
    );
    col = mix(col, gNear.rgb, gNear.a * 0.84);
    alpha = max(alpha, gNear.a * 0.84);

    // Golden sunset rim bloom kissing top grass tips right beneath the valley sun
    float grassCrest = smoothstep(0.39, 0.448, sy) * (1.0 - smoothstep(0.446, 0.468, sy));
    col += mix(vec3(1.0, 0.78, 0.34), vec3(0.96, 0.62, 0.24), dark) * grassCrest * (0.16 + sunGlowMask * 0.32) * alpha;

    // Extend solid turf earth cleanly down to vUv.y = 0 so no bright underlying bay gleam peeks at the bottom edge
    gl_FragColor = vec4(col, alpha * uAlpha);
  }
`;

function BusWindowParallaxLayers({
  themeDarkRef,
  busTravelRef,
  busMountainsAlphaRef,
  busMountainsRiseRef,
  busGrassAlphaRef,
  busGrassRiseRef,
  busSpeedRef,
}: {
  themeDarkRef: { value: number };
  busTravelRef: React.MutableRefObject<number>;
  busMountainsAlphaRef: React.MutableRefObject<number>;
  busMountainsRiseRef: React.MutableRefObject<number>;
  busGrassAlphaRef: React.MutableRefObject<number>;
  busGrassRiseRef: React.MutableRefObject<number>;
  busSpeedRef: React.MutableRefObject<number>;
}) {
  const { size } = useThree();
  const foothillsMatRef = useRef<THREE.ShaderMaterial>(null);
  const grassMatRef = useRef<THREE.ShaderMaterial>(null);
  const foothillsMeshRef = useRef<THREE.Mesh>(null);
  const grassMeshRef = useRef<THREE.Mesh>(null);

  const foothillsUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTravel: { value: 0 },
      uAlpha: { value: 0 },
      uRise: { value: 0 },
      uSpeed: { value: 0 },
      uThemeDark: { value: 0 },
      uResolution: { value: new THREE.Vector2(1440, 900) },
    }),
    [],
  );

  const grassUniforms = useMemo(
    () => ({
      uTravel: { value: 0 },
      uAlpha: { value: 0 },
      uRise: { value: 0 },
      uSpeed: { value: 0 },
      uThemeDark: { value: 0 },
      uResolution: { value: new THREE.Vector2(1440, 900) },
    }),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const mAlpha = busMountainsAlphaRef.current;
    const gAlpha = busGrassAlphaRef.current;

    if (foothillsMeshRef.current) foothillsMeshRef.current.visible = mAlpha > 0.004;
    if (foothillsMatRef.current && mAlpha > 0.004) {
      foothillsMatRef.current.uniforms.uTime.value = t;
      foothillsMatRef.current.uniforms.uTravel.value = busTravelRef.current;
      foothillsMatRef.current.uniforms.uAlpha.value = mAlpha;
      foothillsMatRef.current.uniforms.uRise.value = busMountainsRiseRef.current;
      foothillsMatRef.current.uniforms.uSpeed.value = busSpeedRef.current;
      foothillsMatRef.current.uniforms.uThemeDark.value = themeDarkRef.value;
      foothillsMatRef.current.uniforms.uResolution.value.set(size.width, size.height);
    }

    if (grassMeshRef.current) grassMeshRef.current.visible = gAlpha > 0.004;
    if (grassMatRef.current && gAlpha > 0.004) {
      grassMatRef.current.uniforms.uTravel.value = busTravelRef.current;
      grassMatRef.current.uniforms.uAlpha.value = gAlpha;
      grassMatRef.current.uniforms.uRise.value = busGrassRiseRef.current;
      grassMatRef.current.uniforms.uSpeed.value = busSpeedRef.current;
      grassMatRef.current.uniforms.uThemeDark.value = themeDarkRef.value;
      grassMatRef.current.uniforms.uResolution.value.set(size.width, size.height);
    }
  });

  return (
    <>
      <mesh ref={foothillsMeshRef} frustumCulled={false} renderOrder={6} visible={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={foothillsMatRef}
          vertexShader={BUS_PARALLAX_VERT}
          fragmentShader={BUS_FOOTHILLS_FRAG}
          uniforms={foothillsUniforms}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={grassMeshRef} frustumCulled={false} renderOrder={7} visible={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={grassMatRef}
          vertexShader={BUS_PARALLAX_VERT}
          fragmentShader={BUS_GRASS_FRAG}
          uniforms={grassUniforms}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/**
 * SkyClinics `Gu` Linear Fog Rig:
 * Keeps Hero & Drop crisp while softly hazing distant Mt. Mayon & Background clouds,
 * then collapses fog near -> far during the exit from Drop -> Universe (rawPre 0.72..0.90).
 */
function FogController({
  themeDarkRef,
  exitCollapseRef,
  sunsetMixRef,
  busExitRef,
  fogColorRef,
  isOceanActiveRef,
}: {
  themeDarkRef: { value: number };
  exitCollapseRef: React.MutableRefObject<number>;
  sunsetMixRef: React.MutableRefObject<number>;
  busExitRef: React.MutableRefObject<number>;
  fogColorRef: React.MutableRefObject<THREE.Color>;
  isOceanActiveRef: React.MutableRefObject<number>;
}) {
  const { scene } = useThree();
  const fogRef = useRef<THREE.Fog>(null);
  const lightFog = useMemo(() => new THREE.Color("#dbe8f4"), []);
  const lightOceanFog = useMemo(() => new THREE.Color("#a8cae6"), []);
  const lightWhiteout = useMemo(() => new THREE.Color("#9bbbe1"), []);
  const lightSunsetFog = useMemo(() => new THREE.Color("#f08844"), []);
  const lightAboutFog = useMemo(() => new THREE.Color("#f3f4f6"), []);
  const darkFog = useMemo(() => new THREE.Color("#0c1c36"), []);
  const darkOceanFog = useMemo(() => new THREE.Color("#0a1a35"), []);
  const darkWhiteout = useMemo(() => new THREE.Color("#0d1f3d"), []);
  const darkSunsetFog = useMemo(() => new THREE.Color("#5a221b"), []);
  const darkAboutFog = useMemo(() => new THREE.Color("#030712"), []);
  const workingFog = useMemo(() => new THREE.Color(), []);
  const workingOceanFog = useMemo(() => new THREE.Color(), []);
  const workingWhiteout = useMemo(() => new THREE.Color(), []);
  const workingSunset = useMemo(() => new THREE.Color(), []);
  const workingAbout = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    if (!fogRef.current) return;
    const dark = themeDarkRef.value;
    const collapse = exitCollapseRef.current;
    const sunset = sunsetMixRef.current;
    const busExit = busExitRef.current;
    const oceanMix = isOceanActiveRef.current;

    workingFog.copy(lightFog).lerp(darkFog, dark);
    workingOceanFog.copy(lightOceanFog).lerp(darkOceanFog, dark);
    workingFog.lerp(workingOceanFog, oceanMix);

    workingWhiteout.copy(lightWhiteout).lerp(darkWhiteout, dark);
    workingFog.lerp(workingWhiteout, collapse);

    workingSunset.copy(lightSunsetFog).lerp(darkSunsetFog, dark);
    workingFog.lerp(workingSunset, sunset);

    workingAbout.copy(lightAboutFog).lerp(darkAboutFog, dark);
    workingFog.lerp(workingAbout, busExit);

    fogColorRef.current.copy(workingFog);
    fogRef.current.color.copy(workingFog);
    // Keep sunset air crisp and clear over Mayon (dist 345) so zero muddy fog flattens rock fidelity; only close fog on Drop collapse / Bus dusk exit
    const totalClose = Math.max(collapse, busExit * 0.88);
    fogRef.current.near = THREE.MathUtils.lerp(310 + oceanMix * 80 + sunset * 90, 120, totalClose);
    fogRef.current.far = THREE.MathUtils.lerp(940 + oceanMix * 380 + sunset * 280, 520, totalClose);

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(workingFog);
    }
  });

  return <fog ref={fogRef} attach="fog" args={["#dbe8f4", 310, 940]} />;
}

interface AtmosphereSceneProps {
  preP: MotionValue<number>;
  orbitEnterP?: MotionValue<number>;
  orbitP?: MotionValue<number>;
  orbitExitP?: MotionValue<number>;
  busEnterP?: MotionValue<number>;
  busP?: MotionValue<number>;
  busExitP?: MotionValue<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  clickPulseRef: React.MutableRefObject<number>;
  celestialButtonRef: React.RefObject<HTMLButtonElement | null>;
  isDark: boolean;
  isMobile: boolean;
}

function AtmosphereScene({
  preP,
  orbitEnterP,
  orbitP,
  orbitExitP,
  busEnterP,
  busP,
  busExitP,
  pointerRef,
  clickPulseRef,
  celestialButtonRef,
  isDark,
  isMobile,
}: AtmosphereSceneProps) {
  const { scene } = useGLTF(MAYON_GLB_PATH);
  const astroTex = useTexture(ASTRONAUT_TEX_PATH);
  useEffect(() => {
    astroTex.colorSpace = THREE.SRGBColorSpace;
  }, [astroTex]);
  const { camera, gl, size } = useThree();

  const skyBgRef = useRef<THREE.ShaderMaterial>(null);
  const celestialMeshRef = useRef<THREE.Mesh>(null);
  const celestialMatRef = useRef<THREE.ShaderMaterial>(null);
  const volcanoGroupRef = useRef<THREE.Group>(null);
  const astroMeshRef = useRef<THREE.Mesh>(null);
  const astroMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const dotMistMeshRef = useRef<THREE.Mesh>(null);
  const dotMistRef = useRef<THREE.ShaderMaterial>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const projCenterVec = useMemo(() => new THREE.Vector3(), []);
  const projEdgeVec = useMemo(() => new THREE.Vector3(), []);

  const mistLiftUniform = useRef({ value: 0 });
  const themeDarkUniform = useRef({ value: isDark ? 1 : 0 });
  const orbitOceanUniform = useRef({ value: 0 });
  const sunsetMixUniform = useRef({ value: 0 });
  const fadeOutRef = useRef(1);
  const bgFadeOutRef = useRef(1);
  const scrollProgressRef = useRef(0);
  const horizonClearRef = useRef(1);
  const oceanOpacityRef = useRef(0);
  const orbitCloudOpacityRef = useRef(0);
  const orbitMoveRef = useRef(0);
  const oceanCenterRef = useRef({ x: 0, y: 20, z: -480 });
  const oceanSunDirRef = useRef(new THREE.Vector3(0, 0.24, 0.97));
  const fogColorRef = useRef(new THREE.Color("#dbe8f4"));
  const isOceanActiveRef = useRef(0);
  const exitCollapseRef = useRef(0);
  const sunsetMixRef = useRef(0);
  const busTravelRef = useRef(0);
  const busSpeedRef = useRef(0);
  const busMountainsAlphaRef = useRef(0);
  const busMountainsRiseRef = useRef(0);
  const busGrassAlphaRef = useRef(0);
  const busGrassRiseRef = useRef(0);
  const busExitRef = useRef(0);
  const lastTargetBusRef = useRef(busP?.get() ?? 0);
  const smoothPtrRef = useRef({ x: 0.5, y: 0.5 });

  // Unified continuous orbit->sunset->bus scalar guarantees zero seam/kink across section boundaries
  const smoothPreRef = useRef(preP.get());
  const smoothOrbitEnterRef = useRef(orbitEnterP?.get() ?? 0);
  const smoothOrbitRef = useRef(orbitP?.get() ?? 0);
  const smoothOrbitExitRef = useRef(orbitExitP?.get() ?? 0);
  const smoothCombinedRef = useRef((orbitP?.get() ?? 0) + (busP?.get() ?? 0) * 0.8);
  const smoothBusEnterRef = useRef(busEnterP?.get() ?? 0);
  const smoothBusExitRef = useRef(busExitP?.get() ?? 0);

  // Coarse zone flags so inactive Drei <Clouds> batches unmount instead of updating matrices offscreen
  const [mountBgClouds, setMountBgClouds] = useState(true);
  const [mountPreClouds, setMountPreClouds] = useState(true);
  const [mountOrbitZone, setMountOrbitZone] = useState(false);
  const [mountBusZone, setMountBusZone] = useState(false);
  const mountBgCloudsRef = useRef(true);
  const mountPreCloudsRef = useRef(true);
  const mountOrbitZoneRef = useRef(false);
  const mountBusZoneRef = useRef(false);

  const terrain = useMemo(() => {
    let foundMesh: THREE.Mesh | null = null;
    scene.traverse((obj) => {
      if (!foundMesh && (obj as THREE.Mesh).isMesh) {
        foundMesh = obj as THREE.Mesh;
      }
    });
    if (!foundMesh) return null;
    const mesh = foundMesh as THREE.Mesh;
    const farMat = createTerrainMaterial(
      mesh.material,
      gl,
      mistLiftUniform.current,
      themeDarkUniform.current,
      orbitOceanUniform.current,
      sunsetMixUniform.current,
    );
    return {
      geometry: mesh.geometry,
      farMat,
    };
  }, [scene, gl]);

  useEffect(() => {
    return () => {
      terrain?.farMat.dispose();
    };
  }, [terrain]);

  const skyBgUniforms = useMemo(
    () => ({
      uThemeDark: { value: isDark ? 1 : 0 },
      uTime: { value: 0 },
      uClickPulse: { value: 0 },
      uResolution: { value: new THREE.Vector2(1440, 900) },
      uCelestialUv: { value: new THREE.Vector2(0.64, 0.50) },
      uOrbitYaw: { value: 0 },
      uOrbitOcean: { value: 0 },
      uSunsetMix: { value: 0 },
      uBusTravel: { value: 0 },
      uBusExit: { value: 0 },
      uOceanSunUv: { value: new THREE.Vector2(0.55, 0.44) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const celestialUniforms = useMemo(
    () => ({
      uThemeDark: { value: isDark ? 1 : 0 },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uClickPulse: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const dotMistUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uThemeDark: { value: isDark ? 1 : 0 },
      uResolution: { value: new THREE.Vector2(1440, 900) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);

    const targetPre = preP.get();
    const targetOrbitEnter = orbitEnterP?.get() ?? 0;
    const targetOrbit = orbitP?.get() ?? 0;
    const targetOrbitExit = orbitExitP?.get() ?? 0;
    const targetBusEnter = busEnterP?.get() ?? 0;
    const targetBus = busP?.get() ?? 0;
    const targetBusExit = busExitP?.get() ?? 0;

    const preDamp = 1 - Math.exp(-dt * 14.0);
    const orbitDamp = 1 - Math.exp(-dt * 11.0);
    const targetCombined = targetOrbit + targetBus * 0.8;
    smoothPreRef.current += (targetPre - smoothPreRef.current) * preDamp;
    smoothOrbitEnterRef.current += (targetOrbitEnter - smoothOrbitEnterRef.current) * preDamp;
    smoothOrbitRef.current += (targetOrbit - smoothOrbitRef.current) * orbitDamp;
    smoothOrbitExitRef.current += (targetOrbitExit - smoothOrbitExitRef.current) * orbitDamp;
    smoothCombinedRef.current += (targetCombined - smoothCombinedRef.current) * orbitDamp;
    smoothBusEnterRef.current += (targetBusEnter - smoothBusEnterRef.current) * preDamp;
    smoothBusExitRef.current += (targetBusExit - smoothBusExitRef.current) * orbitDamp;

    if (Math.abs(targetOrbit - smoothOrbitRef.current) < 0.0001) smoothOrbitRef.current = targetOrbit;
    if (Math.abs(targetCombined - smoothCombinedRef.current) < 0.0001) {
      smoothCombinedRef.current = targetCombined;
    }
    if (Math.abs(targetPre - smoothPreRef.current) < 0.0001) smoothPreRef.current = targetPre;

    const rawPre = smoothPreRef.current;
    const rawOrbitEnter = smoothOrbitEnterRef.current;
    const rawOrbit = smoothOrbitRef.current;
    const rawOrbitExit = smoothOrbitExitRef.current;
    const rawCombined = smoothCombinedRef.current;
    const rawBusExit = smoothBusExitRef.current;

    const targetThemeDark = isDark ? 1 : 0;
    themeDarkUniform.current.value = THREE.MathUtils.lerp(
      themeDarkUniform.current.value,
      targetThemeDark,
      1 - Math.exp(-dt * 3.4),
    );
    const darkMix = themeDarkUniform.current.value;

    smoothPtrRef.current.x = THREE.MathUtils.lerp(
      smoothPtrRef.current.x,
      pointerRef.current.x,
      1 - Math.exp(-dt * 5),
    );
    smoothPtrRef.current.y = THREE.MathUtils.lerp(
      smoothPtrRef.current.y,
      pointerRef.current.y,
      1 - Math.exp(-dt * 5),
    );
    const ptrX = smoothPtrRef.current.x;
    const ptrY = smoothPtrRef.current.y;

    const aspect = Math.max(0.38, size.width / Math.max(1, size.height));
    const narrowT = THREE.MathUtils.clamp((1.25 - aspect) / (1.25 - 0.42), 0, 1);

    const baseVolcanoX = THREE.MathUtils.lerp(36.0, 4.2, Math.sqrt(narrowT));
    const baseVolcanoY = THREE.MathUtils.lerp(42.0, 50.0, narrowT);
    const volcanoScaleXZ = THREE.MathUtils.lerp(28.0, 15.0, narrowT);
    const volcanoScaleY = THREE.MathUtils.lerp(19.0, 11.4, narrowT);
    const celestialYOffset = THREE.MathUtils.lerp(37.5, 22.8, narrowT);
    const celestialScale = THREE.MathUtils.lerp(1.0, 0.64, narrowT);

    const smoothStep01 = (edge0: number, edge1: number, x: number) => {
      const k = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
      return k * k * (3 - 2 * k);
    };

    // Keep the 3D world continuously alive through Universe -> Orbit -> Sunset -> Bus Ride:
    // zero cut between sections; Mayon, sky, and camera glide monotonically across stages
    const hasBus = Boolean(busP);
    const orbitActive = rawOrbitEnter > 0.25 && (hasBus ? rawBusExit < 0.88 : rawOrbitExit < 0.72);
    const universeShroud =
      smoothStep01(0.68, 0.90, rawPre) * (1 - smoothStep01(0.25, 0.85, rawOrbitEnter));

    const wantBgClouds = !orbitActive || rawOrbit < 0.34;
    if (wantBgClouds !== mountBgCloudsRef.current) {
      mountBgCloudsRef.current = wantBgClouds;
      setMountBgClouds(wantBgClouds);
    }
    const wantPreClouds = !orbitActive || rawOrbit < 0.38;
    if (wantPreClouds !== mountPreCloudsRef.current) {
      mountPreCloudsRef.current = wantPreClouds;
      setMountPreClouds(wantPreClouds);
    }
    const wantOrbitZone =
      rawOrbitEnter > 0.16 &&
      (hasBus ? rawCombined < 1.16 && rawBusExit < 0.88 : rawOrbitExit < 0.84);
    if (wantOrbitZone !== mountOrbitZoneRef.current) {
      mountOrbitZoneRef.current = wantOrbitZone;
      setMountOrbitZone(wantOrbitZone);
    }
    const wantBusZone = hasBus && rawCombined > 0.64 && rawBusExit < 0.88;
    if (wantBusZone !== mountBusZoneRef.current) {
      mountBusZoneRef.current = wantBusZone;
      setMountBusZone(wantBusZone);
    }

    let activeFov = 16;
    let orbitYawRad = 0;
    let orbitOceanWeight = 0;
    let activeFadeOut = 1;
    let activeCelestialOpacity = 1;

    if (!orbitActive) {
      // Hero -> Drop -> Universe entry mode (zero blackout; soft atmospheric shroud behind Universe)
      const fallT = Math.max(0, Math.min(1, rawPre / 0.72));
      const smoothFall = fallT * fallT * (3 - 2 * fallT);
      scrollProgressRef.current = smoothFall;
      mistLiftUniform.current.value = smoothFall * 0.18;
      orbitOceanUniform.current.value = 0;
      horizonClearRef.current = 1;
      oceanOpacityRef.current = 0;
      orbitCloudOpacityRef.current = 0;
      orbitMoveRef.current = 0;
      isOceanActiveRef.current = 0;

      const camY = THREE.MathUtils.lerp(84.0, 52.0, smoothFall) + (ptrY - 0.5) * -1.2;
      const camX = THREE.MathUtils.lerp(-0.8, 0.0, smoothFall) + (ptrX - 0.5) * 1.5;
      const camZ = THREE.MathUtils.lerp(12.0, 15.0, smoothFall);
      camera.position.set(camX, camY, camZ);

      const lookY = THREE.MathUtils.lerp(84.0, 52.0, smoothFall) + (ptrY - 0.5) * -0.5;
      const lookX = THREE.MathUtils.lerp(0.8, 0.0, smoothFall) + (ptrX - 0.5) * 0.45;
      camera.lookAt(lookX, lookY, -480.0);

      const volcanoX = THREE.MathUtils.lerp(baseVolcanoX, baseVolcanoX * 0.61, smoothFall);
      const volcanoY = THREE.MathUtils.lerp(baseVolcanoY, baseVolcanoY - 24.0, smoothFall);

      if (volcanoGroupRef.current) {
        volcanoGroupRef.current.scale.set(volcanoScaleXZ, volcanoScaleY, volcanoScaleXZ);
        volcanoGroupRef.current.position.set(volcanoX, volcanoY, -480.0);
        volcanoGroupRef.current.rotation.y = THREE.MathUtils.lerp(0.38, 0.46, smoothFall);
      }

      if (celestialMeshRef.current) {
        celestialMeshRef.current.scale.set(celestialScale, celestialScale, 1);
        celestialMeshRef.current.position.set(
          volcanoX + 1.5 * celestialScale + (ptrX - 0.5) * -1.8,
          volcanoY + celestialYOffset + (ptrY - 0.5) * -1.2,
          -505.0,
        );
      }

      activeFadeOut = 1 - universeShroud * 0.35;
      activeCelestialOpacity = 1 - universeShroud * 0.72;
      fadeOutRef.current = activeFadeOut;
      bgFadeOutRef.current = activeFadeOut;
      exitCollapseRef.current = universeShroud * 0.52;
      sunsetMixRef.current = 0;
      sunsetMixUniform.current.value = 0;
      busMountainsAlphaRef.current = 0;
      busMountainsRiseRef.current = 0;
      busGrassAlphaRef.current = 0;
      busGrassRiseRef.current = 0;
      busExitRef.current = 0;
      busTravelRef.current = 0;
      busSpeedRef.current = 0;
      if (astroMeshRef.current) astroMeshRef.current.visible = false;
    } else {
      // One unbroken C-infinity curve from 0°..170° Orbit (0..0.70) -> Sunset Coastal Lift (0.66..1.16)
      // -> Highway Bus Ride & Pass (0.96..1.72) -> Dusk Starfield Exit (1.60..1.78)
      const c = hasBus ? rawCombined : rawOrbit;
      const orbitReveal = 1;
      const legacyOrbitExitFade = hasBus
        ? 1
        : rawOrbitExit < 0.12
          ? 1
          : 1 - smoothStep01(0.12, 0.62, rawOrbitExit);
      const orbitMoveT = smoothStep01(0.0, 0.46, c);
      const oceanRevealT = smoothStep01(0.18, 0.48, c);
      const sunsetExitT = smoothStep01(0.66, 1.04, c);
      const busHillsRiseT = hasBus ? smoothStep01(0.72, 1.12, c) : 0;
      const busGrassRiseT = hasBus ? smoothStep01(0.80, 1.16, c) : 0;
      const busCruiseT = hasBus ? smoothStep01(0.96, 1.66, c) : 0;
      const busExitFade = hasBus ? smoothStep01(1.42, 1.59, c) : 0;
      const oceanFadeOut = hasBus ? 1 - smoothStep01(0.90, 1.14, c) : legacyOrbitExitFade;

      const travelSpeedBoost = Math.min(1.0, Math.abs(targetBus - lastTargetBusRef.current) * 32.0);
      busSpeedRef.current = THREE.MathUtils.lerp(
        busSpeedRef.current,
        travelSpeedBoost + (hasBus ? sunsetExitT * 0.22 * (1 - busExitFade) : 0),
        1 - Math.exp(-dt * 8.0),
      );
      lastTargetBusRef.current = targetBus;
      busTravelRef.current =
        busCruiseT * 11.5 + (sunsetExitT > 0.04 ? t * 0.44 * sunsetExitT * (1 - busExitFade) : 0);

      busMountainsRiseRef.current = busHillsRiseT;
      busMountainsAlphaRef.current = smoothStep01(0.0, 0.36, busHillsRiseT) * (1 - busExitFade);
      busGrassRiseRef.current = busGrassRiseT;
      busGrassAlphaRef.current = smoothStep01(0.0, 0.34, busGrassRiseT) * (1 - busExitFade);
      busExitRef.current = busExitFade;

      orbitMoveRef.current = orbitMoveT;

      const oceanY = 20.0;
      const startVolcanoX = baseVolcanoX * 0.61;
      const mx = THREE.MathUtils.lerp(startVolcanoX, 0.0, orbitMoveT);
      const my =
        THREE.MathUtils.lerp(baseVolcanoY - 24.0, oceanY - 3.6, orbitMoveT) +
        sunsetExitT * THREE.MathUtils.lerp(3.2, 2.5, narrowT);
      const mz = -480.0;

      const orbitScaleXZ = THREE.MathUtils.lerp(
        volcanoScaleXZ,
        THREE.MathUtils.lerp(33.5, 20.5, narrowT),
        orbitMoveT,
      );
      const orbitScaleY = THREE.MathUtils.lerp(
        volcanoScaleY,
        THREE.MathUtils.lerp(22.8, 14.8, narrowT),
        orbitMoveT,
      );

      if (volcanoGroupRef.current) {
        volcanoGroupRef.current.scale.set(orbitScaleXZ, orbitScaleY, orbitScaleXZ);
        volcanoGroupRef.current.position.set(mx, my, mz);
        volcanoGroupRef.current.rotation.y =
          THREE.MathUtils.lerp(0.46, 0.68, orbitMoveT) +
          sunsetExitT * 0.22 +
          busCruiseT * 0.85;
      }

      orbitYawRad =
        orbitMoveT * THREE.MathUtils.degToRad(170) +
        sunsetExitT * THREE.MathUtils.degToRad(12) +
        busCruiseT * THREE.MathUtils.degToRad(52) +
        oceanRevealT * ((ptrX - 0.5) * -0.055);
      const orbitR = THREE.MathUtils.lerp(
        495.0,
        THREE.MathUtils.lerp(345.0, 415.0, narrowT),
        orbitMoveT,
      );
      const midOrbitLift = Math.sin(orbitMoveT * Math.PI) * 18.0;
      const baseCamElev = THREE.MathUtils.lerp(
        32.0,
        THREE.MathUtils.lerp(19.5, 25.5, narrowT),
        orbitMoveT,
      );
      const camY =
        oceanY +
        baseCamElev +
        midOrbitLift +
        (ptrY - 0.5) * -1.4;
      const camX =
        mx +
        Math.sin(orbitYawRad) * orbitR -
        startVolcanoX * THREE.MathUtils.clamp(1 - orbitMoveT * 2.2, 0, 1);
      const camZ = mz + Math.cos(orbitYawRad) * orbitR;
      camera.position.set(camX, camY, camZ);

      const toMayonX = mx - camX;
      const toMayonZ = mz - camZ;
      const toMayonLen = Math.hypot(toMayonX, toMayonZ) || 1;
      const dirX = toMayonX / toMayonLen;
      const dirZ = toMayonZ / toMayonLen;
      const rightX = -dirZ;
      const rightZ = dirX;

      // Blend seamlessly from Orbit vista into left bus window (~36% X), then glide left-to-right across windows beside Kirby
      const startSideOffsetX = -startVolcanoX;
      const legacyLookX =
        mx +
        THREE.MathUtils.lerp(
          startSideOffsetX,
          THREE.MathUtils.lerp(10.0, 2.0, narrowT),
          orbitMoveT,
        ) +
        (ptrX - 0.5) * 4.5;
      const busSpanStart = THREE.MathUtils.lerp(28.0, 16.0, narrowT);
      const busSpanEnd = THREE.MathUtils.lerp(-34.0, -20.0, narrowT);
      const busRightShift =
        THREE.MathUtils.lerp(busSpanStart, busSpanEnd, busCruiseT) + (ptrX - 0.5) * 4.5;
      const finalLookX = THREE.MathUtils.lerp(
        legacyLookX,
        mx + rightX * busRightShift,
        sunsetExitT,
      );
      const finalLookZ = THREE.MathUtils.lerp(
        mz,
        mz + rightZ * busRightShift,
        sunsetExitT,
      );
      const lookY =
        oceanY +
        THREE.MathUtils.lerp(
          32.0,
          THREE.MathUtils.lerp(13.5, 16.0, narrowT),
          orbitMoveT,
        ) -
        sunsetExitT * 1.4 +
        (ptrY - 0.5) * -1.2;
      camera.lookAt(finalLookX, lookY, finalLookZ);

      activeFov =
        THREE.MathUtils.lerp(
          16.0,
          THREE.MathUtils.lerp(19.5, 23.0, narrowT),
          orbitMoveT,
        ) +
        busCruiseT * 1.2;
      orbitOceanWeight = oceanRevealT;

      // Place far-side Moon/Sun directly behind Mayon's volcanic crater along the active camera ray
      const farSunX = mx + dirX * 110.0;
      const farSunY = my + orbitScaleY * 2.15;
      const farSunZ = mz + dirZ * 110.0;

      if (celestialMeshRef.current) {
        const cScale = THREE.MathUtils.lerp(
          celestialScale,
          THREE.MathUtils.lerp(0.88, 0.68, narrowT),
          orbitMoveT,
        );
        celestialMeshRef.current.scale.set(cScale, cScale, 1);
        celestialMeshRef.current.position.set(
          THREE.MathUtils.lerp(startVolcanoX + 1.5, farSunX, orbitMoveT),
          THREE.MathUtils.lerp(baseVolcanoY + 13.5, farSunY, orbitMoveT),
          THREE.MathUtils.lerp(-505.0, farSunZ, orbitMoveT),
        );
        celestialMeshRef.current.lookAt(camera.position);
      }

      // Real 3D Z-depth Astronaut orbiting BEHIND Mt. Mayon's volcano geometry before emerging beyond the right ridge
      if (astroMeshRef.current && astroMatRef.current) {
        const astroPathT = smoothStep01(0.08, 0.58, c);
        const sideSpan =
          THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(-68.0, -36.0, narrowT),
            THREE.MathUtils.lerp(58.0, 28.0, narrowT),
            astroPathT,
          ) +
          sunsetExitT * THREE.MathUtils.lerp(16.0, 8.0, narrowT);
        // Positive depth pushes him cleanly BEHIND Mayon center so hardware depth buffer occludes him behind rock ridges
        const backDepth = THREE.MathUtils.lerp(72.0, 44.0, astroPathT);
        const astroElev =
          oceanY +
          THREE.MathUtils.lerp(34.0, THREE.MathUtils.lerp(31.5, 28.5, narrowT), astroPathT) +
          Math.sin(t * 1.35) * 1.1;

        astroMeshRef.current.position.set(
          mx + dirX * backDepth + rightX * sideSpan,
          astroElev,
          mz + dirZ * backDepth + rightZ * sideSpan,
        );
        astroMeshRef.current.lookAt(camera.position);
        astroMeshRef.current.rotateZ(THREE.MathUtils.lerp(0.32, -0.45, astroPathT));
        const aScale = THREE.MathUtils.lerp(1.0, 0.72, narrowT);
        astroMeshRef.current.scale.set(aScale, aScale, 1);

        const astroVis =
          orbitReveal *
          oceanFadeOut *
          smoothStep01(0.06, 0.18, c) *
          (1 - smoothStep01(0.54, 0.68, c));
        astroMeshRef.current.visible = astroVis > 0.02;
        astroMatRef.current.opacity = astroVis * 0.94;
      }

      oceanCenterRef.current.x = mx;
      oceanCenterRef.current.y = oceanY;
      oceanCenterRef.current.z = mz;
      oceanSunDirRef.current.set(
        farSunX - mx,
        Math.max(12, farSunY - oceanY),
        farSunZ - mz,
      ).normalize();

      scrollProgressRef.current = 1 - oceanRevealT * 0.72;
      mistLiftUniform.current.value = THREE.MathUtils.lerp(0.18, 0.04, oceanRevealT);
      orbitOceanUniform.current.value = oceanRevealT;
      horizonClearRef.current = 1 - smoothStep01(0.06, 0.36, c);
      oceanOpacityRef.current = oceanRevealT * oceanFadeOut * (1 - sunsetExitT * 0.25);
      // Keep 3D volumetric OrbitPerimeterClouds softly wrapping Mayon's mid/lower flanks into Sunset & Bus Ride
      const orbitRingIn = smoothStep01(0.02, 0.24, c);
      const sunsetCloudKeep = sunsetExitT * (1 - busExitFade) * 0.56 * smoothStep01(0.25, 0.55, c);
      orbitCloudOpacityRef.current = Math.max(oceanFadeOut * orbitRingIn, sunsetCloudKeep);
      isOceanActiveRef.current = oceanRevealT * oceanFadeOut;
      exitCollapseRef.current = universeShroud * 0.52;
      sunsetMixRef.current = sunsetExitT;
      sunsetMixUniform.current.value = sunsetExitT;

      activeFadeOut = (1 - universeShroud * 0.35) * (1 - busExitFade) * (hasBus ? 1 : legacyOrbitExitFade);
      const midOrbitFade = 1 - Math.sin(orbitMoveT * Math.PI) * 0.72;
      activeCelestialOpacity =
        oceanFadeOut * midOrbitFade * (1 - smoothStep01(0.68, 0.94, c)) * (1 - universeShroud * 0.6);
      fadeOutRef.current = activeFadeOut;
      // Dissolve camera-locked Hero background clouds completely before 0.30 so world-space OrbitPerimeterClouds own the turn
      bgFadeOutRef.current = activeFadeOut * (1 - smoothStep01(0.02, 0.28, c));
    }

    const perspCam = camera as THREE.PerspectiveCamera;
    if (perspCam.isPerspectiveCamera && Math.abs(perspCam.fov - activeFov) > 0.01) {
      perspCam.fov = activeFov;
      perspCam.updateProjectionMatrix();
    }

    if (clickPulseRef.current > 0.001) {
      clickPulseRef.current *= Math.exp(-dt * 2.8);
      if (clickPulseRef.current < 0.001) clickPulseRef.current = 0;
    }
    const clickPulse = clickPulseRef.current;

    let celestialUvX = 0.64;
    let celestialUvY = 0.50;

    const celestialBtn = celestialButtonRef.current;
    if (celestialMeshRef.current) {
      const cxWorld = celestialMeshRef.current.position.x;
      const cyWorld = celestialMeshRef.current.position.y + 3.1 * celestialScale;
      const czWorld = celestialMeshRef.current.position.z;

      const discWorldRadius = THREE.MathUtils.lerp(15.5, 14.26, darkMix) * celestialScale;
      camera.updateMatrixWorld();
      projCenterVec.set(cxWorld, cyWorld, czWorld).project(camera);
      projEdgeVec.set(cxWorld + discWorldRadius, cyWorld, czWorld).project(camera);

      celestialUvX = projCenterVec.x * 0.5 + 0.5;
      celestialUvY = projCenterVec.y * 0.5 + 0.5;

      if (celestialBtn) {
        const inFrustum =
          projCenterVec.z >= -1 &&
          projCenterVec.z <= 1 &&
          projCenterVec.x >= -1.15 &&
          projCenterVec.x <= 1.15 &&
          projCenterVec.y >= -1.15 &&
          projCenterVec.y <= 1.15;
        const active = !orbitActive && inFrustum && activeFadeOut > 0.25 && rawPre < 0.72;

        if (active) {
          const sx = celestialUvX * size.width;
          const sy = (-projCenterVec.y * 0.5 + 0.5) * size.height;
          const ex = (projEdgeVec.x * 0.5 + 0.5) * size.width;
          const rPx = Math.max(28, Math.abs(ex - sx) * 1.04);

          celestialBtn.style.left = `${sx.toFixed(1)}px`;
          celestialBtn.style.top = `${sy.toFixed(1)}px`;
          celestialBtn.style.width = `${(rPx * 2).toFixed(1)}px`;
          celestialBtn.style.height = `${(rPx * 2).toFixed(1)}px`;
          celestialBtn.style.display = "block";
          celestialBtn.style.pointerEvents = "auto";
        } else {
          celestialBtn.style.pointerEvents = "none";
          celestialBtn.style.display = "none";
        }
      }
    }

    if (skyBgRef.current) {
      skyBgRef.current.uniforms.uThemeDark.value = darkMix;
      skyBgRef.current.uniforms.uTime.value = t;
      skyBgRef.current.uniforms.uClickPulse.value = clickPulse;
      skyBgRef.current.uniforms.uResolution.value.set(size.width, size.height);
      skyBgRef.current.uniforms.uCelestialUv.value.set(celestialUvX, celestialUvY);
      skyBgRef.current.uniforms.uOrbitYaw.value = orbitYawRad;
      skyBgRef.current.uniforms.uOrbitOcean.value = orbitOceanWeight;
      skyBgRef.current.uniforms.uSunsetMix.value = sunsetMixRef.current;
      skyBgRef.current.uniforms.uBusTravel.value = busTravelRef.current;
      skyBgRef.current.uniforms.uBusExit.value = busExitRef.current;
    }

    if (celestialMatRef.current) {
      celestialMatRef.current.uniforms.uThemeDark.value = darkMix;
      celestialMatRef.current.uniforms.uTime.value = t;
      celestialMatRef.current.uniforms.uOpacity.value = activeCelestialOpacity;
      celestialMatRef.current.uniforms.uClickPulse.value = clickPulse;
    }

    if (terrain) {
      terrain.farMat.opacity = activeFadeOut;
    }

    if (dotMistRef.current) {
      const dotIn = Math.max(0, Math.min(1, (rawPre - 0.12) / 0.12));
      const dotOut = 1 - Math.max(0, Math.min(1, (rawPre - 0.30) / 0.14));
      const dotOp = orbitActive ? 0 : dotIn * dotOut * 0.85;
      if (dotMistMeshRef.current) {
        dotMistMeshRef.current.visible = dotOp > 0.008;
      }
      if (dotOp > 0.008) {
        dotMistRef.current.uniforms.uTime.value = t;
        dotMistRef.current.uniforms.uOpacity.value = dotOp;
        dotMistRef.current.uniforms.uThemeDark.value = darkMix;
        dotMistRef.current.uniforms.uResolution.value.set(size.width, size.height);
      }
    }

    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(1.62, 1.24, darkMix);
    }
    if (sunRef.current) {
      sunRef.current.intensity = THREE.MathUtils.lerp(2.65, 1.80, darkMix) + sunsetMixRef.current * 0.45;
      sunRef.current.color.setRGB(
        THREE.MathUtils.lerp(1.0, 1.0, sunsetMixRef.current),
        THREE.MathUtils.lerp(0.988, 0.78, sunsetMixRef.current),
        THREE.MathUtils.lerp(0.941, 0.56, sunsetMixRef.current),
      );
    }
  });

  if (!terrain) return null;

  return (
    <>
      <FogController
        themeDarkRef={themeDarkUniform.current}
        exitCollapseRef={exitCollapseRef}
        sunsetMixRef={sunsetMixRef}
        busExitRef={busExitRef}
        fogColorRef={fogColorRef}
        isOceanActiveRef={isOceanActiveRef}
      />

      <hemisphereLight ref={hemiRef} args={["#f0f7ff", "#1c3354", 1.62]} />
      <directionalLight ref={sunRef} position={[-28, 30, 18]} intensity={2.65} color="#fffcf0" />
      <directionalLight position={[18, 10, -10]} intensity={0.95} color="#bae6fd" />
      <directionalLight position={[22, 26, -34]} intensity={1.1} color="#fff7ed" />

      {/* 0. Opaque sky gradient + minimal zenith stars backdrop */}
      <mesh frustumCulled={false} renderOrder={-200}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={skyBgRef}
          vertexShader={SKY_BG_VERT}
          fragmentShader={SKY_BG_FRAG}
          uniforms={skyBgUniforms}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      {/* 1. Celestial Sun & Moon directly behind Mt. Mayon */}
      <mesh ref={celestialMeshRef} position={[37.5, 79.5, -505.0]} renderOrder={-120}>
        <planeGeometry args={[124, 124]} />
        <shaderMaterial
          ref={celestialMatRef}
          vertexShader={CELESTIAL_VERT}
          fragmentShader={CELESTIAL_FRAG}
          uniforms={celestialUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* 2. SkyClinics Background Clouds (`Bu`): fades softly & unmounts once Orbit completes */}
      {mountBgClouds && (
        <BackgroundSkyClouds
          themeDarkRef={themeDarkUniform.current}
          fadeOutRef={bgFadeOutRef}
          scrollProgressRef={scrollProgressRef}
          smoothPtrRef={smoothPtrRef}
          isMobile={isMobile}
        />
      )}

      {/* 2b. Performant GLSL Ocean Surface wrapping the far coastal shore of Mt. Mayon */}
      {mountOrbitZone && (
        <OceanSurface
          themeDarkRef={themeDarkUniform.current}
          oceanOpacityRef={oceanOpacityRef}
          oceanCenterRef={oceanCenterRef}
          oceanSunDirRef={oceanSunDirRef}
          fogColorRef={fogColorRef}
        />
      )}

      {/* 3. Solitary, grand Mt. Mayon on the horizon (z = -480, renderOrder=2, depthWrite=true) */}
      <group ref={volcanoGroupRef} position={[36.0, 42.0, -480.0]} scale={[28.0, 19.0, 28.0]}>
        <mesh geometry={terrain.geometry} material={terrain.farMat} renderOrder={2} />
      </group>

      {/* 3b. Real 3D Astronaut mesh orbiting behind / beside Mt. Mayon with hardware depth occlusion */}
      <mesh ref={astroMeshRef} renderOrder={3} visible={false}>
        <planeGeometry args={[28, 30.2]} />
        <meshBasicMaterial
          ref={astroMatRef}
          map={astroTex}
          transparent
          alphaTest={0.05}
          depthTest
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* 4. Midground Horizon Cloud Sea wrapping Mt. Mayon's lower skirts & foothills */}
      {mountPreClouds && (
        <MidHorizonCloudSea
          themeDarkRef={themeDarkUniform.current}
          fadeOutRef={fadeOutRef}
          scrollProgressRef={scrollProgressRef}
          horizonClearRef={horizonClearRef}
          smoothPtrRef={smoothPtrRef}
          isMobile={isMobile}
        />
      )}

      {/* 4b. Lightweight 360-degree World-Space Orbital Perimeter Clouds flanking Mt. Mayon through Orbit & Bus Ride */}
      {(mountOrbitZone || mountBusZone) && (
        <OrbitPerimeterClouds
          themeDarkRef={themeDarkUniform.current}
          sunsetMixRef={sunsetMixRef}
          orbitCloudOpacityRef={orbitCloudOpacityRef}
          orbitMoveRef={orbitMoveRef}
          anchorRef={oceanCenterRef}
          isMobile={isMobile}
        />
      )}

      {/* 5. SkyClinics Foreground Clouds (`zu`): lens-locked at T=48, fade=0, with Circular Cloud-Punch Window */}
      {mountPreClouds && (
        <ForegroundLensClouds
          themeDarkRef={themeDarkUniform.current}
          fadeOutRef={fadeOutRef}
          scrollProgressRef={scrollProgressRef}
          horizonClearRef={horizonClearRef}
          smoothPtrRef={smoothPtrRef}
          isMobile={isMobile}
        />
      )}

      {/* 5b. Bus Ride Parallax Layers (Midground 2 Foothills/Clouds/Treeline + Midground 1 3-Layer Cogongrass) */}
      {mountBusZone && (
        <BusWindowParallaxLayers
          themeDarkRef={themeDarkUniform.current}
          busTravelRef={busTravelRef}
          busMountainsAlphaRef={busMountainsAlphaRef}
          busMountainsRiseRef={busMountainsRiseRef}
          busGrassAlphaRef={busGrassAlphaRef}
          busGrassRiseRef={busGrassRiseRef}
          busSpeedRef={busSpeedRef}
        />
      )}

      {/* 6. Architectural dot-mist dissolve between Hero & Drop */}
      <mesh ref={dotMistMeshRef} frustumCulled={false} renderOrder={12} visible={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={dotMistRef}
          vertexShader={DOT_MIST_VERT}
          fragmentShader={DOT_MIST_FRAG}
          uniforms={dotMistUniforms}
          transparent
          depthWrite={false}
          depthTest={false}
        />
      </mesh>
    </>
  );
}

interface HeroMayonAtmosphereProps {
  preCreationProgress: MotionValue<number>;
  orbitEnterProgress?: MotionValue<number>;
  orbitProgress?: MotionValue<number>;
  orbitExitProgress?: MotionValue<number>;
  busEnterProgress?: MotionValue<number>;
  busProgress?: MotionValue<number>;
  busExitProgress?: MotionValue<number>;
}

interface CelestialBurst {
  id: number;
  x: number;
  y: number;
  size: number;
  toDark: boolean;
}

export default function HeroMayonAtmosphere({
  preCreationProgress,
  orbitEnterProgress,
  orbitProgress,
  orbitExitProgress,
  busEnterProgress,
  busProgress,
  busExitProgress,
}: HeroMayonAtmosphereProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const clickPulseRef = useRef(0);
  const celestialButtonRef = useRef<HTMLButtonElement>(null);
  const burstIdRef = useRef(0);
  const [bursts, setBursts] = useState<CelestialBurst[]>([]);
  const [visible, setVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isLowEnd, setIsLowEnd] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const handleCelestialClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = ++burstIdRef.current;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const burstSize = Math.max(76, rect.width);

    clickPulseRef.current = 1.0;
    setBursts((prev) => [...prev, { id, x, y, size: burstSize, toDark: !isDark }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 900);
    toggleTheme();
  };

  useEffect(() => {
    const syncDevice = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      const cores = navigator.hardwareConcurrency || 8;
      const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
      setIsLowEnd(mobile && (cores <= 4 || mem <= 4));
    };
    syncDevice();
    window.addEventListener("resize", syncDevice, { passive: true });

    const syncVis = () => setIsTabHidden(document.hidden);
    syncVis();
    document.addEventListener("visibilitychange", syncVis);

    return () => {
      window.removeEventListener("resize", syncDevice);
      document.removeEventListener("visibilitychange", syncVis);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia("(pointer: fine)").matches) {
      return;
    }
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      pointerRef.current.x = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
      pointerRef.current.y = Math.max(0, Math.min(1, e.clientY / window.innerHeight));
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  useEffect(() => {
    const syncVisibility = () => {
      const exitV = busExitProgress ? busExitProgress.get() : (orbitExitProgress?.get() ?? 0);
      const startAt = busExitProgress ? 0.14 : 0.05;
      const span = busExitProgress ? 0.42 : 0.25;
      const sceneFade = exitV < startAt ? 1 : Math.max(0, 1 - (exitV - startAt) / span);
      const active = sceneFade > 0.01;
      setVisible((prev) => (prev === active ? prev : active));
      if (canvasWrapRef.current) {
        canvasWrapRef.current.style.opacity = String(sceneFade);
      }
    };
    syncVisibility();
    const unsubs = [preCreationProgress.on("change", syncVisibility)];
    if (orbitEnterProgress) unsubs.push(orbitEnterProgress.on("change", syncVisibility));
    if (orbitProgress) unsubs.push(orbitProgress.on("change", syncVisibility));
    if (orbitExitProgress) unsubs.push(orbitExitProgress.on("change", syncVisibility));
    if (busEnterProgress) unsubs.push(busEnterProgress.on("change", syncVisibility));
    if (busProgress) unsubs.push(busProgress.on("change", syncVisibility));
    if (busExitProgress) unsubs.push(busExitProgress.on("change", syncVisibility));
    return () => unsubs.forEach((u) => u());
  }, [
    preCreationProgress,
    orbitEnterProgress,
    orbitProgress,
    orbitExitProgress,
    busEnterProgress,
    busProgress,
    busExitProgress,
  ]);

  return (
    <>
      <div
        ref={canvasWrapRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          visibility: visible ? "visible" : "hidden",
        }}
      >
        <Canvas
          dpr={isLowEnd ? [0.85, 1] : isMobile ? [1, 1.05] : [1, 1.35]}
          frameloop={visible && !isTabHidden ? "always" : "demand"}
          camera={{ position: [-0.8, 84.0, 12.0], fov: 16, near: 0.5, far: 2600 }}
          gl={{
            antialias: false,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          className="h-full w-full"
        >
          <Suspense fallback={null}>
            <AtmosphereScene
              preP={preCreationProgress}
              orbitEnterP={orbitEnterProgress}
              orbitP={orbitProgress}
              orbitExitP={orbitExitProgress}
              busEnterP={busEnterProgress}
              busP={busProgress}
              busExitP={busExitProgress}
              pointerRef={pointerRef}
              clickPulseRef={clickPulseRef}
              celestialButtonRef={celestialButtonRef}
              isDark={isDark}
              isMobile={isMobile}
            />
          </Suspense>
        </Canvas>
      </div>

      {/* Radiating solar/lunar shockwave burst on Sun or Moon click */}
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            aria-hidden="true"
            className="pointer-events-none fixed z-[84] -translate-x-1/2 -translate-y-1/2"
            style={{ left: burst.x, top: burst.y, width: burst.size, height: burst.size }}
          >
            <motion.span
              initial={{ scale: 0.78, opacity: 0.95 }}
              animate={{ scale: 2.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute inset-0 rounded-full border-2 ${
                burst.toDark
                  ? "border-white/75"
                  : "border-[#DCE6F2]"
              }`}
            />
          </div>
        ))}
      </AnimatePresence>

      {/* Projected hitbox directly over the 3D Sun/Moon disc behind Mt. Mayon */}
      <button
        ref={celestialButtonRef}
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          handleCelestialClick(e);
        }}
        aria-label={
          isDark
            ? "Switch to light mode (click the Moon)"
            : "Switch to dark mode (click the Sun)"
        }
        title={isDark ? "Click Moon for Day mode" : "Click Sun for Night mode"}
        style={{ display: "none", pointerEvents: "none" }}
        className="group fixed z-[85] -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border border-white/35 opacity-0 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100 group-active:scale-95"
        />
      </button>
    </>
  );
}
