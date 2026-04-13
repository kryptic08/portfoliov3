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

  // Extremely fast 2D Hash function
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Optimized 2D Value Noise with Quintic Hermite interpolation
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    // Smooth curve for fluffy edges
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float a = hash(i + vec2(0.0, 0.0));
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Fractional Brownian Motion with Time-Based Octave Morphing
  // This is the secret to making it look alive and not like a static image!
  float fbm(vec2 p, float time) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.866, -0.5, 0.5, 0.866);
    
    for (int i = 0; i < 5; ++i) {
      // By shifting each octave differently based on uTime, the clouds physically 
      // billow and morph internally instead of just sliding across the screen.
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
    
    // 2. Center coordinates for the tearing/parting effect
    float centeredX = (vUv.x - 0.5) * 2.0; 
    
    // 3. Natural Wind and Billowing Time
    vec2 wind = vec2(0.12, 0.03) * uTime;
    float morphTime = uTime * 0.4;

    // 4. Tear coordinates apart from the center as loading finishes
    vec2 p = uv * 2.5;
    p.x += sign(centeredX) * pow(abs(centeredX), 0.8) * splitProgress * 3.5;

    // 5. DOMAIN WARPING (The Secret to "Real" Clouds)
    vec2 warp = vec2(
      fbm(p - wind, morphTime), 
      fbm(p - wind + vec2(12.3, 45.6), morphTime)
    );
    float cloudNoise = fbm(p - wind + warp * 0.5, morphTime);

    // 6. Density Thresholds
    float baseThreshold = mix(0.35, 1.2, splitProgress);
    
    // Carve out the center faster so it breaks cleanly down the middle
    float centerCarve = (1.0 - abs(centeredX)) * splitProgress * 0.6;
    float threshold = baseThreshold + centerCarve;

    float density = smoothstep(threshold, threshold + 0.35, cloudNoise);

    // 7. Volumetric Shading (Self-shadowing based on light direction)
    vec2 lightDir = vec2(0.06, 0.08);
    float lightNoise = fbm(p - wind + lightDir + warp * 0.5, morphTime);
    float lightDensity = smoothstep(threshold, threshold + 0.35, lightNoise);
    float shadow = clamp(density - lightDensity, 0.0, 1.0) * 3.0;

    // 8. Colors
    // Dynamically adjust cloud brightness based on the sky color's luminance.
    // In dark mode (low luminance), we dim the clouds significantly so white text is visible.
    float skyBrightness = dot(uSkyColor, vec3(0.299, 0.587, 0.114));
    
    vec3 cloudHighlight = mix(vec3(0.3, 0.35, 0.4), vec3(1.0, 1.0, 1.0), smoothstep(0.05, 0.3, skyBrightness));
    vec3 cloudShadow = mix(vec3(0.05, 0.08, 0.12), vec3(0.48, 0.56, 0.72), smoothstep(0.05, 0.3, skyBrightness));
    
    vec3 cloudColor = mix(cloudHighlight, cloudShadow, shadow);

    // Sky Gradient
    vec3 skyTop = vec3(0.2, 0.45, 0.8);
    vec3 skyBottom = vec3(0.65, 0.85, 0.95);
    vec3 currentSkyColor = mix(skyBottom, skyTop, vUv.y);
    currentSkyColor = mix(currentSkyColor, uSkyColor, 0.4);

    vec3 finalColor = mix(currentSkyColor, cloudColor, density);

    // 9. ALPHA MAGIC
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
  transitionSpeed = 1.5,
  skyColorVec,
}: CloudPlaneProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport, size } = useThree();

  // Memoize uniforms so they're only created once on mount
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uFade: { value: fade },
    uResolution: { value: new THREE.Vector2(size.width, size.height) },
    uSkyColor: { value: skyColorVec },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update resolution if window resizes
  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uResolution.value.set(size.width, size.height);
    }
  }, [size]);

  // Update sky color when theme changes
  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uSkyColor.value.copy(skyColorVec);
    }
  }, [skyColorVec]);

  useFrame((state, delta) => {
    if (!matRef.current) return;
    
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;

    // Framerate-independent spring damping for buttery smooth transitions.
    matRef.current.uniforms.uFade.value = THREE.MathUtils.damp(
      matRef.current.uniforms.uFade.value,
      fade,
      transitionSpeed,
      delta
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
};

// ── Public component ──────────────────────────────────────────────────────────

export interface CloudShaderOverlayProps {
  /** 1.0 = solid screen of sky & clouds, 0.0 = completely parted and transparent */
  fade: number;
  className?: string;
  zIndex?: number;
  skyColor?: string;
  /** Speed of the transition. Lower = slower, softer animation. (Default = 1.5) */
  transitionSpeed?: number;
}

/**
 * CloudShaderOverlay
 * A highly performant, 3D volumetric cloud preloader.
 *
 * Renders an instant CSS sky-colored blocking layer BEHIND the canvas,
 * so there is NEVER a flash of page content during WebGL init.
 * Once the canvas paints its first frame (clouds), it covers the CSS layer naturally.
 */
export function CloudShaderOverlay({
  fade,
  className = "",
  zIndex = 50,
  skyColor = "#9bbbe1",
  transitionSpeed = 1.5,
}: CloudShaderOverlayProps) {
  const [canvasReady, setCanvasReady] = useState(false);
  const skyColorVec = useMemo(() => new THREE.Color(skyColor), [skyColor]);

  // Detect when the Canvas has mounted and painted at least one frame
  const handleCreated = () => {
    // Canvas.onCreated fires when WebGL context is ready
    setCanvasReady(true);
  };

  // Show CSS sky blocker: 
  //   - ALWAYS when fade > 0 and canvas hasn't painted yet
  //   - This ensures zero flash of content underneath
  const needsBlocker = fade > 0.01 && !canvasReady;

  return (
    <div
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      style={{ zIndex }}
    >
      {/* INSTANT CSS BLOCKER — renders on the very first browser paint */}
      {needsBlocker && (
        <div
          className="absolute inset-0 w-full h-full"
          style={{ background: skyColor, zIndex: 0 }}
        />
      )}

      {/* WebGL Canvas — pointer-events:none MUST be on the Canvas style itself  */}
      {/* because R3F sets pointer-events:auto on its internal root div,         */}
      {/* which overrides inheritance from the parent container.                  */}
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
        gl={{ alpha: true, antialias: false }}
        onCreated={handleCreated}
      >
        <CloudPlane fade={fade} transitionSpeed={transitionSpeed} skyColorVec={skyColorVec} />
      </Canvas>
    </div>
  );
};