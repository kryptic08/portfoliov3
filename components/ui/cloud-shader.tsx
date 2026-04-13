"use client";

import React, { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// ── GLSL Shaders ─────────────────────────────────────────────────────────────

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uFade;
  uniform vec3 uSkyColor;
  
  varying vec2 vUv;

  // Ultra-fast Hash function (Sine-free for massive mobile performance boost)
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Optimized 2D Value Noise with Quintic Hermite interpolation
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

  // FULL FBM (4 Octaves) - Main cloud structure
  float fbm(vec2 p, float time) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.866, -0.5, 0.5, 0.866);
    for (int i = 0; i < 4; ++i) {
      vec2 morph = vec2(sin(time * 0.6 + float(i)), cos(time * 0.6 + float(i))) * 0.15;
      v += a * noise(p + morph);
      p = rot * p * 2.0 + vec2(100.0);
      a *= 0.5;
    }
    return v;
  }

  // CHEAP FBM (2 Octaves) - Used for tearing shreds and light rays (Performance optimization)
  float fbm_low(vec2 p, float time) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.866, -0.5, 0.5, 0.866);
    for (int i = 0; i < 2; ++i) {
      vec2 morph = vec2(sin(time * 0.6 + float(i)), cos(time * 0.6 + float(i))) * 0.15;
      v += a * noise(p + morph);
      p = rot * p * 2.0 + vec2(100.0);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Aspect ratio correction
    vec2 uv = vUv;
    uv.x *= uResolution.x / uResolution.y;

    // 1. Easing & Progress variables
    float fFade = smoothstep(0.0, 1.0, uFade); 
    float splitProgress = 1.0 - fFade; 
    
    // Curve the progress to make the tearing effect last slightly longer
    float splitEased = pow(splitProgress, 1.2);
    
    // Center coordinates for the parting effect
    float centeredX = (vUv.x - 0.5) * 2.0; 
    
    // 2. Natural Wind and Billowing Time
    vec2 wind = vec2(0.1, 0.02) * uTime;
    float morphTime = uTime * 0.4;

    // Base coordinate scale (Slightly zoomed in for fluffier, bigger clouds)
    vec2 p = uv * 2.8;

    // 3. DETAILED COTTON TEARING / SHREDDING
    // We generate a noise map specifically to physically distort the space as it pulls apart
    float shred = fbm_low(p * 1.5, morphTime) * 0.7;

    // Pull apart from center, modulated by the "shred" noise so it tears unevenly
    p.x += sign(centeredX) * pow(abs(centeredX) + 0.05, 0.7) * splitEased * (4.5 + shred * 3.0);
    
    // Add a slight vertical stretch as it tears, pulling the cotton upwards/downwards
    p.y += (vUv.y - 0.5) * splitEased * (2.0 + shred);

    // 4. DOMAIN WARPING (Fluid cloud edges)
    vec2 warp = vec2(
      fbm_low(p - wind, morphTime), 
      fbm_low(p - wind + vec2(12.3, 45.6), morphTime)
    );
    
    // Main cloud structure
    float cloudNoise = fbm(p - wind + warp * 0.6, morphTime);

    // 5. Density Thresholds (Carve out the center irregularly using the shred map)
    float baseThreshold = mix(0.3, 1.2, splitProgress);
    float centerCarve = (1.0 - abs(centeredX)) * splitProgress * (0.8 + shred * 1.2);
    float threshold = baseThreshold + centerCarve;

    float density = smoothstep(threshold, threshold + 0.35, cloudNoise);

    // 6. TRUE VOLUMETRIC SHADING (More Cloudlike)
    vec2 lightDir = vec2(0.15, 0.15); // Offset TOWARDS the sun
    
    // Sample density towards the sun
    float lightNoise = fbm_low(p - wind + lightDir + warp * 0.6, morphTime);
    float lightDensity = smoothstep(threshold, threshold + 0.35, lightNoise);
    
    // Physics correction: If density towards the sun is HIGHER, we are blocked (shadow)
    // If it's LOWER, we are facing the sun (highlight/silver lining)
    float shadowDepth = clamp(lightDensity - density, 0.0, 1.0);
    
    // Beer-Lambert Transmittance (Exponential decay creates realistic volume)
    // Add baseline density so the thickest cores are naturally darker
    float opticalDepth = shadowDepth * 2.5 + (density * 0.4); 
    float transmittance = exp(-opticalDepth * 4.0); 

    // Add a glowing silver lining to the absolute thinnest edges
    float silverLining = smoothstep(0.0, 0.2, density) * smoothstep(0.3, 0.0, density) * 0.3;

    // 7. Colors (Adaptive to Dark/Light Mode)
    float skyBrightness = dot(uSkyColor, vec3(0.299, 0.587, 0.114));
    
    vec3 cloudHighlight = mix(vec3(0.3, 0.35, 0.4), vec3(1.0, 1.0, 1.0), smoothstep(0.05, 0.3, skyBrightness));
    vec3 cloudShadow = mix(vec3(0.05, 0.08, 0.12), vec3(0.48, 0.56, 0.72), smoothstep(0.05, 0.3, skyBrightness));
    
    // Smoothly blend colors based on light penetration + silver edge
    vec3 cloudColor = mix(cloudShadow, cloudHighlight, clamp(transmittance + silverLining, 0.0, 1.0));

    // Sky Gradient
    vec3 skyTop = mix(uSkyColor * 0.85, vec3(0.2, 0.45, 0.8), 0.4);
    vec3 skyBottom = mix(uSkyColor * 1.1, vec3(0.65, 0.85, 0.95), 0.4);
    vec3 currentSkyColor = mix(skyBottom, skyTop, vUv.y);

    vec3 finalColor = mix(currentSkyColor, cloudColor, density);

    // 8. ALPHA MAGIC
    float alpha = clamp(density + fFade, 0.0, 1.0);
    alpha *= smoothstep(0.0, 0.02, uFade);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

// ── Inner mesh component ─────────────────────────────────────────────────────

interface CloudPlaneProps {
  fade: number;
  transitionSpeed?: number;
  skyColorVec: THREE.Color;
}

function CloudPlane({
  fade,
  transitionSpeed = 1.0, // Default slowed down from 1.5 to 1.0 for a longer, dramatic tear
  skyColorVec,
}: CloudPlaneProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport, size } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFade: { value: fade },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uSkyColor: { value: skyColorVec },
    }),
    [],
  );

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uResolution.value.set(size.width, size.height);
    }
  }, [size]);

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uSkyColor.value.copy(skyColorVec);
    }
  }, [skyColorVec]);

  useFrame((state, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;

    matRef.current.uniforms.uFade.value = THREE.MathUtils.damp(
      matRef.current.uniforms.uFade.value,
      fade,
      transitionSpeed,
      delta,
    );
  });

  return (
    <mesh>
      <planeGeometry args={[viewport.width, viewport.height]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        uniforms={uniforms}
      />
    </mesh>
  );
}

// ── Public component ──────────────────────────────────────────────────────────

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
  transitionSpeed = 1.0, // Slowed down for better dispersion observation
}: CloudShaderOverlayProps) {
  const [canvasReady, setCanvasReady] = useState(false);
  const skyColorVec = useMemo(() => new THREE.Color(skyColor), [skyColor]);

  const handleCreated = () => setCanvasReady(true);
  const needsBlocker = fade > 0.01 && !canvasReady;

  return (
    <div
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      style={{ zIndex }}
    >
      {needsBlocker && (
        <div
          className="absolute inset-0 w-full h-full"
          style={{ background: skyColor, zIndex: 0 }}
        />
      )}

      <Canvas
        camera={{ position: [0, 0, 1] }}
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          zIndex: 1,
          pointerEvents: "none",
          background: "transparent",
        }}
        dpr={[1, 1.5]}
        gl={{
          alpha: true,
          antialias: false,
          powerPreference: "high-performance",
        }}
        onCreated={handleCreated}
      >
        <CloudPlane
          fade={fade}
          transitionSpeed={transitionSpeed}
          skyColorVec={skyColorVec}
        />
      </Canvas>
    </div>
  );
}
