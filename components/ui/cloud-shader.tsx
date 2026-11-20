"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import type { MotionValue } from "framer-motion";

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
  uniform int uDirection; // 0 = center radial, 1 = bottom to top, 2 = radial touch portal dispersal
  uniform int uHoleShape; // 0 = circle, 1 = kirby-icon-logo.svg SDF
  
  varying vec2 vUv;

  // Exact 1:1 Euclidean 2D Signed Distance Field for /public/kirby-icon-logo.svg (viewBox 0 0 182.76 176.9)
  // Softly rounded pillow corners allow volumetric Perlin-Worley cumulus puffs to wrap organically
  // around every bar and chevron without distorting emblem proportions.
  float sdKirbyLogo(vec2 p) {
    float sx = abs(p.x) * 176.9;
    float sy = 88.45 - p.y * 176.9;

    // 1. Top horizontal bar (y: 0..27.35, x: 0..182.76)
    float r1 = 9.0;
    vec2 q1 = vec2(sx - (91.38 - r1), abs(sy - 13.675) - (13.675 - r1));
    float dTopBar = length(max(q1, 0.0)) + min(max(q1.x, q1.y), 0.0) - r1;

    // 2A. Middle horizontal bar (y: 40.77..68.0, x: 0..182.76)
    float r2 = 7.5;
    vec2 q2 = vec2(sx - (91.38 - r2), abs(sy - 54.385) - (13.615 - r2));
    float dMidBar = length(max(q2, 0.0)) + min(max(q2.x, q2.y), 0.0) - r2;

    // 2B. Middle upward chevron wing fused with the middle bar
    float k1 = 0.4568;
    float cos1 = 0.9096;
    float ySkew1 = sy - k1 * sx;
    float dTop1 = (57.33 - ySkew1) * cos1;
    float dBot1 = (ySkew1 - 89.05) * cos1;
    float rChev1 = 7.5;
    float dBand1 = max(dTop1, dBot1);
    vec2 c1 = vec2((sx - 91.38) + rChev1, dBand1 + rChev1);
    float dMidChev = length(max(c1, 0.0)) + min(max(c1.x, c1.y), 0.0) - rChev1;
    float dMiddle = min(dMidBar, dMidChev);

    // 3. Bottom upward chevron wing (y: 108.53..176.9, x: 0..182.76)
    float k2 = 0.4587;
    float cos2 = 0.9089;
    float ySkew2 = sy - k2 * sx;
    float dTop2 = (108.53 - ySkew2) * cos2;
    float dBot2 = (ySkew2 - 139.90) * cos2;
    float dBand2 = max(dTop2, dBot2);
    float dBox2 = max(sx - 91.38, sy - 176.9);
    float rChev2 = 7.5;
    vec2 c2 = vec2(dBox2 + rChev2, dBand2 + rChev2);
    float dBotChev = length(max(c2, 0.0)) + min(max(c2.x, c2.y), 0.0) - rChev2;

    return min(dTopBar, min(dMiddle, dBotChev)) / 176.9;
  }

  // Sine-free 2D hash
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Sine-free 2D -> 2D hash for Worley cellular cumulus domes
  vec2 hash2(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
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

  // 2D Inverted Worley Cellular Puff:
  // Generates round, convex cauliflower cotton-ball domes (1.0 at puff centers, 0.0 in scalloped creases)
  float worleyPuff(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float minDistSq = 4.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 neighbor = vec2(float(x), float(y));
        vec2 rnd = hash2(i + neighbor);
        vec2 diff = neighbor + (0.12 + 0.76 * rnd) - f;
        minDistSq = min(minDistSq, dot(diff, diff));
      }
    }
    return clamp(1.0 - sqrt(minDistSq) * 0.94, 0.0, 1.0);
  }

  // Domain-Warped Perlin-Worley Cumulus Noise (Nubis / Horizon Zero Dawn style):
  // Single Worley cauliflower octave fused with 3 rotated billow/value octaves and full [0, 1] dynamic range remapping
  float perlinWorleyCumulus(vec2 p, float t, bool useWorley) {
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    vec2 warp = vec2(
      noise(p * 0.62 + vec2(t * 0.05, 11.3)),
      noise(p * 0.62 + vec2(27.1, -t * 0.04))
    ) - 0.5;
    vec2 q = p + warp * 0.58;

    float p1 = noise(q * 0.85 + vec2(t * 0.04, 0.0));
    float w1 = useWorley
      ? worleyPuff(q * 1.12 + vec2(t * 0.03, 0.0))
      : smoothBillow(q * 0.95);
    float oct1 = mix(p1, w1, useWorley ? 0.62 : 0.48);

    vec2 r2 = rot * q * 2.04 + vec2(17.3 - t * 0.03, 41.7 + t * 0.02);
    float oct2 = mix(noise(r2), smoothBillow(r2 * 0.92), 0.52);

    vec2 r3 = rot * r2 * 2.06 + vec2(31.9, 13.7);
    float oct3 = mix(noise(r3), smoothBillow(r3), 0.42);

    float oct4 = noise(r3 * 2.15 + vec2(7.1, 19.3));

    float raw = oct1 * 0.50 + oct2 * 0.27 + oct3 * 0.15 + oct4 * 0.08;
    return smoothstep(0.23, 0.78, raw);
  }

  // 5-Octave Velvety Volumetric Cumulus FBM (Inigo Quilez style continuous density):
  // Broad, pillowy cumulus cloud banks with ultra-soft cotton-wool fringes (zero small cellular clumps!)
  float fbmClouds(vec2 p, float time) {
    float v = 0.0;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

    // Octave 1: Broad cumulus cloud masses
    v += 0.50 * mix(noise(p + vec2(time * 0.05, 0.0)), smoothBillow(p * 0.85 + vec2(time * 0.04, 0.0)), 0.42);
    p = rot * p * 2.02 + vec2(17.3, 41.7);

    // Octave 2: Cauliflower dome clusters
    v += 0.25 * mix(noise(p + vec2(-time * 0.04, time * 0.03)), smoothBillow(p * 0.90), 0.48);
    p = rot * p * 2.03 + vec2(63.1, 28.4);

    // Octave 3: Soft billowing sub-lobes
    v += 0.13 * mix(noise(p + vec2(time * 0.03, -time * 0.02)), smoothBillow(p), 0.40);
    p = rot * p * 2.04 + vec2(31.9, 84.2);

    // Octave 4: Fluffy edge curls & cotton softness
    v += 0.08 * noise(p);
    p = rot * p * 2.05 + vec2(11.7, 53.2);

    // Octave 5: Velvety fine cotton-wool vapor haze
    v += 0.04 * noise(p);

    return v;
  }

  // Evaluates ONLY the Kirby emblem rift mask & cauliflower rim puff field for a single parallax layer.
  // Returns vec2(riftDen, cottonPuffValue). Early-outs at partProgress <= 0.001 so pre-disperse stays
  // 100% pure silky cumulus sky with zero cellular clumps or extra ALU cost.
  vec2 evalKirbyRift(
    vec2 c,
    float partProgress,
    float minDim,
    float layerScaleMult,
    float puffFreq,
    vec2 seed,
    vec2 wind,
    float morphTime,
    float layerHoleBias,
    bool useWorley
  ) {
    if (partProgress <= 0.001) {
      return vec2(1.0, 0.5);
    }

    float formT = smoothstep(0.0, 0.26, partProgress);
    float bridgeDissolve = smoothstep(0.45, 0.78, partProgress);
    float expandBase = smoothstep(0.46, 0.98, partProgress);
    float expandT = expandBase * sqrt(max(0.0, expandBase));

    float dynScaleMult = mix(mix(1.0, layerScaleMult, 0.26), layerScaleMult, smoothstep(0.35, 0.85, partProgress));
    float logoScale = max(0.001, (mix(0.25, 0.86, smoothstep(0.0, 0.58, partProgress)) + expandT * 0.92) * minDim * dynScaleMult);
    vec2 lp = c / logoScale;

    // Wind-billow organic domain warp on emblem coordinates
    float activeWarp = smoothstep(0.0, 0.22, partProgress);
    float warpAmp = mix(0.032, 0.058, smoothstep(0.0, 0.65, partProgress)) * activeWarp;
    vec2 wLo = vec2(
      noise(lp * 4.4 + seed),
      noise(lp * 4.4 + seed + vec2(19.7, 8.3))
    ) - 0.5;
    vec2 wHi = vec2(
      noise(lp * 10.2 + seed + vec2(3.7, 0.0)),
      noise(lp * 10.2 + seed + vec2(0.0, 14.1))
    ) - 0.5;
    float dLogo = sdKirbyLogo(lp + (wLo + wHi * 0.45) * warpAmp);

    // Smooth elliptical radial wreath during late fly-through expansion (zero vertical walls)
    float dRadial = length(vec2(lp.x * 0.76, lp.y * 1.02)) - 0.46;
    float lateRadialBlend = smoothstep(0.46, 0.82, partProgress);
    float dField = mix(dLogo, dRadial, lateRadialBlend);

    // Perspective-zooming Perlin-Worley cauliflower puff field sculpting the parting rift rim
    float zoomPuff = 1.0 / (1.0 + partProgress * (0.68 * layerScaleMult));
    vec2 puffCoord = c * puffFreq * zoomPuff - wind * (0.75 * layerScaleMult) + seed;
    float macroCotton = perlinWorleyCumulus(puffCoord, morphTime, useWorley);

    // Logo-scale feathery cotton curls along every bar and chevron
    float rimZone = (1.0 - smoothstep(0.06, 0.30, abs(dLogo))) * activeWarp;
    float rimBillow1 = smoothBillow(lp * 5.6 + seed * 0.37);
    float rimBillow2 = noise(lp * 12.5 + seed * 0.51 + vec2(morphTime * 0.16, -morphTime * 0.12));
    float rimDetail = smoothstep(0.18, 0.86, rimBillow1 * 0.62 + rimBillow2 * 0.38);

    float cotton = mix(macroCotton, mix(macroCotton, rimDetail, 0.58), rimZone);

    float activePuff = smoothstep(0.0, 0.14, partProgress);
    float rimPuffAmp = mix(0.072, 0.096, formT);
    float outerPuffAmp = 0.25 * smoothstep(0.06, 0.32, dField) + 0.36 * expandT;

    float cauliflowerDisp =
      (cotton - 0.44) * (rimPuffAmp + outerPuffAmp) * activePuff +
      (rimBillow2 - 0.48) * 0.024 * activePuff;
    float dSculpted = dField + cauliflowerDisp;

    // Wide, airy, pillowy feather transition dissolving edges into lacy cotton mist
    float holeR = mix(-0.20, -0.050, formT) + layerHoleBias + bridgeDissolve * 0.056 + expandT * 0.52;
    float featherW = mix(0.052, 0.108, formT) + smoothstep(0.04, 0.30, dField) * 0.15 + expandT * 0.28;

    float riftDen = smoothstep(holeR, holeR + featherW, dSculpted);
    float lacyCotton = smoothstep(0.0, mix(0.94, 0.38, cotton), riftDen);
    riftDen = mix(riftDen * riftDen * (3.0 - 2.0 * riftDen), lacyCotton, 0.50);

    float endFade = 1.0 - smoothstep(0.88, 1.0, partProgress);
    return vec2(clamp(riftDen * endFade, 0.0, 1.0), cotton);
  }

  // Samples a velvety, broad volumetric cumulus sky layer seamlessly fused with the sculpted 3D lit Kirby rift:
  // - Pre-disperse (partProgress == 0): 100% pure broad silky white cumulus clouds floating over serene sky blue.
  // - Dispersing (partProgress > 0): smoothly coalesces into plush 3D sunlit cauliflower clouds parting in the Kirby shape.
  vec4 sampleHybridKirbyLayer(
    vec2 c,
    float partProgress,
    float minDim,
    vec2 deckScale,
    float zoomRate,
    vec2 seed,
    vec2 wind,
    float windMult,
    vec2 softWarp,
    float warpScale,
    float covThresh,
    float denGain,
    vec2 sunDeckStep,
    float layerScaleMult,
    float puffFreq,
    float layerHoleBias,
    bool useWorley,
    vec2 sunRiftStep,
    float morphTime,
    vec3 colShadow,
    vec3 colCrown,
    out float outRiftMask
  ) {
    // 1. Evaluate Kirby rift FIRST — early-out cleanly inside the open hole!
    vec2 riftNow = evalKirbyRift(
      c, partProgress, minDim, layerScaleMult, puffFreq, seed, wind, morphTime, layerHoleBias, useWorley
    );
    float riftDen = riftNow.x;
    float cotton = riftNow.y;
    outRiftMask = riftDen;

    if (riftDen <= 0.002) {
      return vec4(0.0);
    }

    // 2. Broad, silky, velvety 5-octave IQ volumetric cumulus sky deck (zero tiny Worley clumps!)
    float zoom = 1.0 / (1.0 + partProgress * zoomRate);
    vec2 pDeck = vec2(c.x * deckScale.x, c.y * deckScale.y) * zoom - wind * windMult + softWarp * warpScale + seed;
    float rawDeck = fbmClouds(pDeck, morphTime);
    float deckDen = clamp((rawDeck - covThresh) * denGain, 0.0, 1.0);
    deckDen = deckDen * deckDen * (3.0 - 2.0 * deckDen);

    float rawDeckSun = fbmClouds(pDeck + sunDeckStep, morphTime);
    float deckDenSun = clamp((rawDeckSun - covThresh) * denGain, 0.0, 1.0);
    deckDenSun = deckDenSun * deckDenSun * (3.0 - 2.0 * deckDenSun);
    float deckDif = clamp(0.55 + (deckDen - deckDenSun) * 2.4, 0.0, 1.0);

    // 3. Monotonic cloud body density (zero hollow outline ribbon!):
    // Pure broad fluffy clouds over open sky at partProgress = 0, softly coalescing into plush banks as clouds part.
    float coalesce = smoothstep(0.06, 0.42, partProgress);
    float plushBody = mix(deckDen, 0.48 + deckDen * 0.52, coalesce);
    float den = clamp(riftDen * plushBody, 0.0, 1.0);

    if (den <= 0.002) {
      return vec4(0.0);
    }

    // 4. Seamless 3D directional sunlight:
    // Deep in the cloud deck (riftDen >= 0.992): 100% pure broad sky cumulus dome lighting (deckDif);
    // Along the parting Kirby rift slope: smoothly blends real 3D sun lighting on the cauliflower rim puffs!
    float sunLit = deckDif;
    float edgeWeight = 0.0;
    if (partProgress > 0.001 && riftDen < 0.992) {
      vec2 riftSun = evalKirbyRift(
        c + sunRiftStep, partProgress, minDim, layerScaleMult, puffFreq, seed, wind, morphTime, layerHoleBias, useWorley
      );
      float rimDirDiff = clamp(0.56 + (riftDen - riftSun.x) * 2.4, 0.0, 1.0);
      float puffCrown = smoothstep(0.20, 0.85, cotton);
      float rimLit = clamp(rimDirDiff * 0.62 + puffCrown * 0.40, 0.0, 1.0);

      edgeWeight = 1.0 - smoothstep(0.35, 0.99, riftDen);
      sunLit = mix(deckDif, rimLit, edgeWeight * 0.82);
    }

    // Physical cloud light scattering: thin outer cotton fringes scatter 100% bright sunlit white;
    // soft atmospheric sky-blue self-shadowing develops only inside thick shaded undersides.
    float shadowWeight = smoothstep(0.16, 0.88, den) * (1.0 - sunLit * 0.82);
    vec3 col = mix(colCrown, colShadow, shadowWeight);

    float sunlitCrest = smoothstep(0.60, 0.95, sunLit) * 0.55;
    float sheerCotton = smoothstep(0.01, 0.45, den) * (1.0 - smoothstep(0.45, 0.90, den)) * 0.48;
    float glow = clamp(sunlitCrest + sheerCotton * edgeWeight, 0.0, 1.0);
    col = mix(col, vec3(1.0, 0.997, 0.991), glow);

    return vec4(col, den);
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
    vec3 colSunlitCrown    = vec3(0.992, 0.996, 1.00);

    // ── Fast Early Path: 3-Layer Velvety Cumulus Sky + Sculpted Perlin-Worley Kirby Emblem Rift ──
    // Pre-disperse renders 100% pure broad, silky 5-octave cumulus clouds drifting over serene sky blue;
    // once dispersal begins, all 3 parallax layers sculpt and part smoothly around the Kirby emblem with
    // real 3D directional sunlight on every cauliflower cotton puff.
    if (uDirection == 0 && uHoleShape == 1) {
      float minDim = min(1.0, aspect * 1.04);
      vec2 sunDirDeck = vec2(-0.14, 0.22);

      // Gentle atmospheric domain warp shared across the broad sky cumulus layers
      vec2 baseSkyCoord = vec2(centered.x * 1.45, centered.y * 1.95) - wind;
      vec2 skySoftWarp = vec2(
        noise(baseSkyCoord * 0.8 + vec2(morphTime * 0.15, 0.0)),
        noise(baseSkyCoord * 0.8 + vec2(19.3, 41.7 - morphTime * 0.15))
      ) - 0.5;

      vec3 colShadowFar  = mix(colInteriorShadow, skyBottom, 0.30);
      vec3 colShadowMid  = colInteriorShadow;
      vec3 colShadowNear = mix(colInteriorShadow, colSunlitCrown, 0.18);

      float riftFar;
      float riftMid;
      float riftNear;

      // Layer 1: Distant velvety cumulus layer & airy wispy cotton trail inside the opening
      vec4 lFar = sampleHybridKirbyLayer(
        centered, partProgress, minDim,
        vec2(1.25, 1.65), 0.55, vec2(11.4, 7.2), wind, 0.7, skySoftWarp, 0.12, 0.32, 2.45, sunDirDeck * 0.85,
        0.96, 2.2, -0.014, false, vec2(-0.026, 0.038),
        morphTime * 0.75, colShadowFar, colSunlitCrown, riftFar
      );
      // Layer 2: Mid-altitude main billowing cumulus deck sculpting the fluffy 3-part Kirby emblem
      vec4 lMid = sampleHybridKirbyLayer(
        centered, partProgress, minDim,
        vec2(1.60, 2.10), 0.95, vec2(37.8, 23.1), wind, 1.0, skySoftWarp, 0.16, 0.35, 2.65, sunDirDeck * 1.00,
        1.00, 3.0, 0.000, true, vec2(-0.020, 0.030),
        morphTime * 0.95, colShadowMid, colSunlitCrown, riftMid
      );
      // Layer 3: Near foreground plush cumulus pillows & cauliflower cotton puffs rushing past camera
      vec4 lNear = sampleHybridKirbyLayer(
        centered, partProgress, minDim,
        vec2(2.00, 2.60), 1.45, vec2(73.2, 59.4), wind, 1.3, skySoftWarp, 0.20, 0.38, 2.75, sunDirDeck * 1.15,
        1.09, 3.8, 0.012, true, vec2(-0.016, 0.024),
        morphTime * 1.15, colShadowNear, colSunlitCrown, riftNear
      );

      // Serene sky backdrop between the broad white cumulus clouds seals 100% cleanly before dispersal
      // and clears smoothly right along with the parting Kirby emblem
      float riftSealMask = clamp(max(riftMid, riftNear), 0.0, 1.0);
      float skySeal = (1.0 - smoothstep(0.18, 0.68, partProgress)) * smoothstep(0.32, 0.92, riftSealMask);

      // Back-to-front premultiplied volumetric compositing of sky seal + 3 parallax cloud layers
      vec3 accColor = skyColor * skySeal;
      float accAlpha = skySeal;

      float farWeight = mix(0.88, 0.56, smoothstep(0.05, 0.35, partProgress));
      float aFar = lFar.a * farWeight;
      accColor = lFar.rgb * aFar + accColor * (1.0 - aFar);
      accAlpha = aFar + accAlpha * (1.0 - aFar);

      float aMid = lMid.a * 0.92;
      accColor = lMid.rgb * aMid + accColor * (1.0 - aMid);
      accAlpha = aMid + accAlpha * (1.0 - aMid);

      float aNear = lNear.a * 0.92;
      accColor = lNear.rgb * aNear + accColor * (1.0 - aNear);
      accAlpha = aNear + accAlpha * (1.0 - aNear);

      if (accAlpha <= 0.002) {
        gl_FragColor = vec4(0.0);
        return;
      }

      // Subtle Mie forward-scattering silver lining along sheerest outer cotton wisps
      float finalAlpha = clamp(accAlpha, 0.0, 1.0);
      vec3 unpremul = clamp(accColor / max(0.001, finalAlpha), 0.0, 1.0);
      float sheerEdge = smoothstep(0.03, 0.42, finalAlpha) * (1.0 - smoothstep(0.42, 0.90, finalAlpha));
      unpremul = mix(unpremul, vec3(1.0, 0.997, 0.990), sheerEdge * 0.42);

      gl_FragColor = vec4(unpremul * finalAlpha, finalAlpha);
      return;
    }

    // 4. Distortion-Free 3D Perspective Camera Fly-Through (Zero whirlpool/pinch at center!)
    // As partProgress goes 0 -> 1, scaling centered by 1 / (1 + partProgress * zoom) makes the clouds
    // expand radially outward as if the camera is dropping straight through the cloud deck!
    vec2 sunDir = vec2(-0.14, 0.22);
    float portalProgress = (uDirection == 2) ? smoothstep(0.08, 0.96, clamp(uFade, 0.0, 1.0)) : partProgress;

    // Gentle organic domain warp for extra billowy softness
    vec2 baseCoord = vec2(centered.x * 1.45, centered.y * 1.95) - wind;
    vec2 softWarp = vec2(
      noise(baseCoord * 0.8 + vec2(morphTime * 0.15, 0.0)),
      noise(baseCoord * 0.8 + vec2(19.3, 41.7 - morphTime * 0.15))
    ) - 0.5;

    // Upward scroll displacement when animating from bottom to top
    float upShift = (uDirection == 1) ? uFade * 2.5 : 0.0;

    // Slice 1: Distant high-altitude cumulus layer (zooms slowest)
    float zoom1 = 1.0 / (1.0 + portalProgress * 0.55);
    vec2 p1 = vec2(centered.x * 1.35, centered.y * 1.80 + upShift * 0.6) * zoom1 - wind * 0.7 + softWarp * 0.18 + vec2(11.4, 7.2);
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
    float zoom2 = 1.0 / (1.0 + portalProgress * 0.95);
    vec2 p2 = vec2(centered.x * 1.75, centered.y * 2.30 + upShift * 1.1) * zoom2 - wind * 1.0 + softWarp * 0.24 + vec2(37.8, 23.1);
    vec4 slice2 = sampleCloudSlice(
      p2,
      morphTime * 0.95,
      0.37,
      2.8,
      sunDir * 1.0,
      colInteriorShadow,
      colSunlitCrown
    );

    // Slice 3: Near foreground plush cumulus puffs (zooms outward / rushes upward fastest!)
    float zoom3 = 1.0 / (1.0 + portalProgress * 1.45);
    vec2 p3 = vec2(centered.x * 2.15, centered.y * 2.80 + upShift * 1.8) * zoom3 - wind * 1.3 + softWarp * 0.30 + vec2(73.2, 59.4);
    vec4 slice3 = sampleCloudSlice(
      p3,
      morphTime * 1.15,
      0.40,
      2.9,
      sunDir * 1.15,
      mix(colInteriorShadow, colSunlitCrown, 0.18),
      colSunlitCrown
    );

    // Composite the 3 volumetric cloud slices
    vec3 cloudOnlyColor = colSunlitCrown;
    cloudOnlyColor = mix(cloudOnlyColor, slice1.rgb, slice1.a);
    cloudOnlyColor = mix(cloudOnlyColor, slice2.rgb, slice2.a);
    cloudOnlyColor = mix(cloudOnlyColor, slice3.rgb, slice3.a);

    vec3 fullDeckColor = mix(skyColor, slice1.rgb, slice1.a * 0.88);
    fullDeckColor = mix(fullDeckColor, slice2.rgb, slice2.a * 0.92);
    fullDeckColor = mix(fullDeckColor, slice3.rgb, slice3.a * 0.95);

    // Combined cloud puff thickness [0.0, 1.0]
    float cloudThickness = clamp(slice1.a * 0.42 + slice2.a * 0.62 + slice3.a * 0.82, 0.0, 1.0);

    float alpha;
    vec3 sceneColor;

    if (uDirection == 1) {
      // 5B. Bottom-to-Top closing animation:
      // As character falls, cumulus clouds rise organically from bottom to top with soft feathered vapor edge
      vec2 borderUv = centered * 3.4 - wind * 0.4;
      float wisp = (noise(borderUv + vec2(morphTime * 0.2, 0.0)) - 0.5) * 0.18;
      float edgeY = mix(-0.30, 1.30, uFade);
      float yWithPuffs = vUv.y - cloudThickness * 0.32 + wisp;
      // Wide feathered ramp for soft cloud tops
      float coverAlpha = 1.0 - smoothstep(edgeY - 0.36, edgeY + 0.14, yWithPuffs);

      // Seal behind the rising cloud crest early while preserving airy wisps along the leading top edge
      float deckSeal  = smoothstep(0.20, 0.85, coverAlpha) * smoothstep(0.28, 0.72, uFade);
      sceneColor      = mix(cloudOnlyColor, fullDeckColor, deckSeal);
      float puffAlpha = mix(clamp(cloudThickness * 1.55, 0.0, 1.0), 1.0, deckSeal);

      alpha = clamp(coverAlpha * puffAlpha, 0.0, 1.0);
    } else if (uDirection == 2) {
      // 5C. Center-Outward Touch Portal Cloud Dispersal:
      // At fingertip contact (uFade = 0 -> 1), volumetric cloud vapor blooms at center and
      // disperses radially outward as a billowing cloud ring masking the portal edge into Scene 2.
      float pt = clamp(uFade, 0.0, 1.0);
      float openT = smoothstep(0.08, 0.96, pt);
      float maxCorner = length(vec2(0.5 * aspect, 0.5));
      float normDist = distFromCenter / max(0.001, maxCorner);

      // Synchronized corner-normalized hole radius matching Scene 1's CSS portal mask
      float domHoleR = mix(-0.14, 1.18, openT);

      // Multi-octave organic wisps & cumulus displacement for pure cloud edge geometry
      vec2 borderUv = centered * 4.2 - wind * 0.55;
      float wisp1 = noise(borderUv + vec2(morphTime * 0.26, -morphTime * 0.18));
      float wisp2 = noise(borderUv * 2.4 - vec2(morphTime * 0.20, morphTime * 0.28));
      float borderFeather = (wisp1 * 0.65 + wisp2 * 0.35 - 0.5) * 0.20;

      // Purely organic cumulus distance displacement (no hard geometric circle override)
      float distCloud = normDist - (cloudThickness - 0.42) * 0.14 + borderFeather * 0.85;

      // Inner tear edge opens smoothly from center (transparent inside -> reveals Scene 2)
      float innerTear = smoothstep(domHoleR - 0.16, domHoleR + 0.02, distCloud);
      // Outer dispersal feather fades gracefully over receding Scene 1
      float outerDisperse = 1.0 - smoothstep(domHoleR + 0.08, domHoleR + 0.48, distCloud);
      float ringBand = innerTear * outerDisperse;

      // Initial touch vapor burst blooming at (0, 0) right before the rift tears open
      float burstGrow = smoothstep(0.0, 0.28, pt);
      float burstFade = 1.0 - smoothstep(0.20, 0.44, pt);
      float burstR = mix(0.03, 0.32, burstGrow);
      float burstMask = (1.0 - smoothstep(burstR * 0.32, burstR + 0.18, distCloud)) * burstFade;

      float puffDensity = clamp(0.60 + cloudThickness * 0.94, 0.0, 1.0);
      float endFade = 1.0 - smoothstep(0.84, 1.0, pt);
      float startIn = smoothstep(0.0, 0.05, pt);

      alpha = clamp(max(ringBand, burstMask) * puffDensity * startIn * endFade, 0.0, 1.0);

      // Preserve 3D cumulus puff self-shadowing with warm golden-ivory rim light along the parting rift
      float innerGlow = smoothstep(0.04, 0.35, innerTear) * (1.0 - smoothstep(0.35, 0.85, innerTear));
      float dustGrain = hash(floor(uv * uResolution * 0.42) + floor(uTime * 10.0));
      float sparkle = smoothstep(0.968, 1.0, dustGrain) * innerGlow * (1.0 - openT * 0.4);

      sceneColor = mix(cloudOnlyColor, vec3(0.97, 0.98, 1.0), 0.14 + innerGlow * 0.26);
      sceneColor += vec3(1.0, 0.86, 0.68) * (innerGlow * 0.14 + burstMask * 0.16);
      sceneColor += vec3(1.0, 0.98, 0.92) * (sparkle * 0.62);
      sceneColor = clamp(sceneColor, 0.0, 0.99);
    } else {
      // 5A. Center-Outward Radial Cloud Rift Dispersal with Soft Feathery Edges
      // holeRadius expands from -0.42 (solid cloud deck) to 1.45 (past all screen edges)
      float holeRadius = mix(-0.42, 1.45, partProgress);

      // Feather width: starts wide (0.55) and broadens to (0.85) as rift expands,
      // creating an airy, misty, feathered vapor transition instead of a harsh boundary.
      float featherWidth = mix(0.55, 0.85, partProgress);

      // Multi-octave fine fractal vapor tendrils along the parting boundary for authentic cloud feathering
      vec2 borderUv = centered * 3.8 - wind * 0.45;
      float wisp1 = noise(borderUv + vec2(morphTime * 0.22, -morphTime * 0.16));
      float wisp2 = noise(borderUv * 2.3 - vec2(morphTime * 0.18, morphTime * 0.24));
      float borderFeather = (wisp1 * 0.65 + wisp2 * 0.35 - 0.5) * 0.24 * smoothstep(0.0, 0.35, partProgress);

      // Distance from center perturbed by billowy cumulus puff volume and delicate feathered wisps
      float distWithFeather = distFromCenter + cloudThickness * 0.42 * (1.0 - partProgress * 0.28) + borderFeather;

      // Soft Hermite ramp across the wide feather band
      float rawRift = smoothstep(holeRadius, holeRadius + featherWidth, distWithFeather);
      // Dual-tier feather curve: gentle cubic easing with exponential mist tail into center
      float riftAlpha = rawRift * rawRift * (3.0 - 2.0 * rawRift);
      riftAlpha = pow(riftAlpha, 1.40); // Soft feathered mist dissolution

      // Smooth deck seal fade: sky between clouds clears gracefully with the parting hole
      float deckSeal = (1.0 - smoothstep(0.0, 0.60, partProgress)) * smoothstep(0.0, 0.35, riftAlpha);
      sceneColor     = mix(cloudOnlyColor, fullDeckColor, deckSeal);

      // Luminous sunlit rim highlights along dissolving cloud edges for realistic light scattering
      float edgeGlow = smoothstep(0.05, 0.45, riftAlpha) * (1.0 - smoothstep(0.45, 0.95, riftAlpha));
      sceneColor += colSunlitCrown * edgeGlow * 0.18 * (1.0 - partProgress * 0.6);

      // Cloud density alpha with feathered edges
      float basePuffAlpha = clamp(cloudThickness * 1.55, 0.0, 1.0);
      float puffAlpha     = mix(basePuffAlpha, 1.0, deckSeal);

      float endFade = 1.0 - smoothstep(0.85, 1.0, partProgress);
      alpha = clamp(riftAlpha * puffAlpha * endFade, 0.0, 1.0);
    }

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
  fade?: number;
  /** Optional starting fade value on mount (defaults to fade) */
  initialFade?: number;
  /** Optional Framer Motion value (0.0 -> 1.0) for direct 60fps scroll-driven control */
  fadeMotionValue?: MotionValue<number>;
  className?: string;
  zIndex?: number;
  skyColor?: string;
  /** Speed of the transition. Lower = slower, softer animation. (Default = 1.0) */
  transitionSpeed?: number;
  /** "center" = radial center opening/closing, "bottom-to-top" = clouds rise & close from bottom to top, "portal" = center touch burst dispersing radially */
  direction?: "center" | "bottom-to-top" | "portal";
  /** Shape of the cloud dispersion hole when direction="center": "kirby-logo" (/kirby-icon-logo.svg) or "circle" */
  holeShape?: "kirby-logo" | "circle";
}

export function CloudShaderOverlay({
  fade = 0,
  initialFade: initialFadeProp,
  fadeMotionValue,
  className = "",
  zIndex = 50,
  skyColor = "#9bbbe1",
  transitionSpeed = 1.0,
  direction = "center",
  holeShape = "kirby-logo",
}: CloudShaderOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  const initialFade = fadeMotionValue
    ? fadeMotionValue.get()
    : (initialFadeProp ?? fade);
  const fadeTargetRef = useRef(fadeMotionValue ? fadeMotionValue.get() : fade);
  const currentFadeRef = useRef(initialFade);
  const fadeMotionValueRef = useRef(fadeMotionValue);
  fadeMotionValueRef.current = fadeMotionValue;
  const isScrollDrivenRef = useRef(Boolean(fadeMotionValue));
  const transitionSpeedRef = useRef(transitionSpeed);
  const skyColorRgbRef = useRef<[number, number, number]>(hexToLinearRgb(skyColor));
  const directionRef = useRef(direction);
  directionRef.current = direction;
  const holeShapeRef = useRef(holeShape);
  holeShapeRef.current = holeShape;
  const wakeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (fadeMotionValue) return;
    isScrollDrivenRef.current = false;
    fadeTargetRef.current = fade;
    wakeLoopRef.current?.();
  }, [fade, fadeMotionValue]);

  useEffect(() => {
    if (!fadeMotionValue) return;
    isScrollDrivenRef.current = true;
    fadeTargetRef.current = fadeMotionValue.get();
    wakeLoopRef.current?.();
    const unsubscribe = fadeMotionValue.on("change", (latest) => {
      fadeTargetRef.current = latest;
      wakeLoopRef.current?.();
    });
    return unsubscribe;
  }, [fadeMotionValue]);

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
    const uDirection = gl.getUniformLocation(program, "uDirection");
    const uHoleShape = gl.getUniformLocation(program, "uHoleShape");

    return { gl, program, buffer, vs, fs, uTime, uResolution, uFade, uSkyColor, uDirection, uHoleShape };
  }, []);

  useEffect(() => {
    const ctx = initWebGL();
    if (!ctx) return;

    const { gl, program, buffer, vs, fs, uTime, uResolution, uFade, uSkyColor, uDirection, uHoleShape } = ctx;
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
      // Soft volumetric cumulus shaders upscale seamlessly from half-res backing buffers (~3x fillrate speedup)
      const maxDpr = isSoftwareRenderer ? 0.32 : isMobile ? 0.50 : 0.65;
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

      const target = fadeMotionValueRef.current
        ? fadeMotionValueRef.current.get()
        : fadeTargetRef.current;
      let nextFade: number;
      if (isScrollDrivenRef.current) {
        // Direct synchronization for scroll-driven animations so the shader strictly
        // tracks the user's scroll position without trailing or playing out late.
        nextFade = target;
      } else {
        nextFade = stepFade(currentFadeRef.current, target, transitionSpeedRef.current, dt);
      }
      currentFadeRef.current = nextFade;

      const isPortalDone =
        directionRef.current === "portal" && target >= 0.999 && nextFade >= 0.999;

      if ((target === 0 && nextFade < 0.001) || isPortalDone) {
        currentFadeRef.current = target === 0 ? 0 : 1;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return; // Sleep loop when fully transparent
      }

      const [r, g, b] = skyColorRgbRef.current;
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uFade, currentFadeRef.current);
      gl.uniform3f(uSkyColor, r, g, b);
      const dirInt =
        directionRef.current === "portal"
          ? 2
          : directionRef.current === "bottom-to-top"
            ? 1
            : 0;
      gl.uniform1i(uDirection, dirInt);
      gl.uniform1i(uHoleShape, holeShapeRef.current === "kirby-logo" ? 1 : 0);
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
      canvas.width = 1;
      canvas.height = 1;
    };
  }, [initWebGL]);

  const needsBlocker = direction !== "portal" && fade > 0.01 && !canvasReady;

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
