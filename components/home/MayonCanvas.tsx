/* eslint-disable react/no-unknown-property */
"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";

const MAYON_GLB_PATH = "/models/mayon.glb";

function MayonVolcanoMesh() {
  const { scene } = useGLTF(MAYON_GLB_PATH);
  const { gl } = useThree();
  const emberLightRef = useRef<THREE.PointLight>(null);

  const terrainMesh = useMemo(() => {
    let foundMesh: THREE.Mesh | null = null;
    scene.traverse((obj) => {
      if (!foundMesh && (obj as THREE.Mesh).isMesh) {
        foundMesh = obj as THREE.Mesh;
      }
    });
    if (!foundMesh) return null;

    const mesh = foundMesh as THREE.Mesh;
    const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const mat =
      rawMat instanceof THREE.MeshStandardMaterial
        ? rawMat.clone()
        : new THREE.MeshStandardMaterial();

    if (mat.map) {
      mat.map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      mat.map.needsUpdate = true;
    }
    mat.vertexColors = true;
    mat.roughness = 0.88;
    mat.metalness = 0.04;
    mat.side = THREE.FrontSide;
    mat.needsUpdate = true;

    return {
      geometry: mesh.geometry,
      material: mat,
    };
  }, [scene, gl]);

  useEffect(() => {
    return () => {
      terrainMesh?.material.dispose();
    };
  }, [terrainMesh]);

  useEffect(() => {
    return () => {
      useGLTF.clear(MAYON_GLB_PATH);
    };
  }, []);

  useFrame(({ clock }) => {
    if (emberLightRef.current) {
      const t = clock.getElapsedTime();
      emberLightRef.current.intensity = 2.6 + Math.sin(t * 1.9) * 0.7;
    }
  });

  if (!terrainMesh) return null;

  return (
    <group position={[0, -0.78, 0]}>
      <mesh
        geometry={terrainMesh.geometry}
        material={terrainMesh.material}
        receiveShadow
        castShadow
      />

      {/* Subtle warm crater fumarole rim accent */}
      <pointLight
        ref={emberLightRef}
        position={[0.02, 2.45, 0.02]}
        color="#ff7a3d"
        intensity={2.8}
        distance={4.2}
        decay={2.0}
      />
    </group>
  );
}

function VolcanicEmberMotes() {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const count = 64;
    const arr = new Float32Array(count * 3);
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 0.25 + rand() * 3.8;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = 0.2 + rand() * 3.2;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.035;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="#fdba74"
        transparent
        opacity={0.45}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function MayonCanvas({ active }: { active: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "demand"}
      camera={{ position: [0.4, 3.05, 9.3], fov: 36, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      className="h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
    >
      <fogExp2 attach="fog" args={["#030712", 0.026]} />
      <hemisphereLight args={["#dbeafe", "#070b18", 1.15]} />
      <directionalLight
        position={[-6.5, 8.5, 5.5]}
        intensity={2.15}
        color="#fffbeb"
      />
      <directionalLight
        position={[7, 3.8, -5]}
        intensity={1.1}
        color="#fb923c"
      />

      <Suspense fallback={null}>
        <MayonVolcanoMesh />
        <VolcanicEmberMotes />
      </Suspense>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={active}
        autoRotateSpeed={0.38}
        enableDamping
        dampingFactor={0.05}
        minPolarAngle={Math.PI / 4.6}
        maxPolarAngle={Math.PI / 2.28}
      />
    </Canvas>
  );
}
