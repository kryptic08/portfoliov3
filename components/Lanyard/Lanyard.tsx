/* eslint-disable react/no-unknown-property */
"use client";
import { useEffect, useRef, useState } from "react";
import { Canvas, extend, useFrame } from "@react-three/fiber";
import {
  useGLTF,
  useTexture,
  Environment,
  Lightformer,
} from "@react-three/drei";
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  RigidBodyProps,
} from "@react-three/rapier";
import { MeshLineGeometry, MeshLineMaterial } from "meshline";
import * as THREE from "three";
import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeProvider"; // Import useTheme hook

// Remove direct imports and use string paths instead
const darkCardGLBPath = "/models/HA.glb";
const lightCardGLBPath = "/models/lantern.glb";
const lanyardPath = "/models/right.png";

// Make sure meshline components are properly extended
extend({ MeshLineGeometry, MeshLineMaterial });

interface LanyardProps {
  position?: [number, number, number];
  gravity?: [number, number, number];
  fov?: number;
  transparent?: boolean;
  shouldAnimate?: boolean; // New prop to control animation start
  navbarHeight?: number; // New prop for navbar height
}

export default function Lanyard({
  position = [0, 10, 23], // Reverted to original Z position
  gravity = [0, -10, 5],
  fov = 15, // Reverted to original FOV
  transparent = true,
  shouldAnimate = true,
  navbarHeight = 60, // Default height if not provided
}: LanyardProps) {
  // Get current theme from context
  const { theme } = useTheme();

  // Improved zoom handling
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoomScale, setZoomScale] = useState(1);

  // More accurate browser zoom detection
  useEffect(() => {
    const detectZoomAndUpdateViewport = () => {
      if (typeof window === "undefined" || !containerRef.current) return;

      // Get physical pixel dimensions
      const { width, height } = containerRef.current.getBoundingClientRect();
      setViewportSize({ width, height });

      // Calculate browser zoom from physical vs CSS pixels
      // This is more accurate than using devicePixelRatio alone
      const browserZoom = window.outerWidth / window.innerWidth;
      setZoomScale(browserZoom);
    };

    detectZoomAndUpdateViewport();

    // Multiple event listeners for comprehensive detection
    if (typeof window !== "undefined") {
      window.addEventListener("resize", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: .5dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: .75dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: 1dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: 1.25dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: 1.5dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: 2dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: 3dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);
      window
        .matchMedia("(resolution: 4dppx)")
        .addEventListener("change", detectZoomAndUpdateViewport);

      // Track actual size changes with ResizeObserver
      const observer = new ResizeObserver(detectZoomAndUpdateViewport);
      if (containerRef.current) observer.observe(containerRef.current);

      return () => {
        window.removeEventListener("resize", detectZoomAndUpdateViewport);
        // Remove media query listeners
        window
          .matchMedia("(resolution: .5dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: .75dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: 1dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: 1.25dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: 1.5dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: 2dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: 3dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);
        window
          .matchMedia("(resolution: 4dppx)")
          .removeEventListener("change", detectZoomAndUpdateViewport);

        if (containerRef.current) observer.unobserve(containerRef.current);
      };
    }
  }, []);

  // Calculate a size factor that's consistent across zoom levels
  const sizeFactor = 1.0; // Use fixed size factor to maintain consistency

  // Calculate adjusted camera position based on zoom
  const adjustedFov = Math.max(10, Math.min(20, fov / zoomScale)); // Adjusted min/max FOV values

  // Add new early initialization
  useEffect(() => {
    // Start fetching lanyard data immediately
    // ...existing initialization code...
  }, []); // Empty dependency array means this runs on mount

  // Render component but only animate/show when shouldAnimate is true
  return (
    <motion.div
      className="absolute inset-0 z-[20] pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{
        opacity: shouldAnimate ? 1 : 0,
        y: shouldAnimate ? 0 : -50,
      }}
      transition={{ duration: 0.5 }}
    >
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full flex justify-center items-center overflow-hidden pointer-events-none"
        style={{
          perspective: "1000px",
          width: "100vw",
          maxWidth: "100%",
          background: "transparent",
          zIndex: 20, // Increased z-index to ensure it appears above the grainy background
        }}
      >
        <Canvas
          camera={{
            position,
            fov: adjustedFov, // Dynamically adjust FOV based on zoom
            near: 0.1,
            far: 100,
            type: "PerspectiveCamera", // Explicitly specify the camera type
          }}
          gl={{
            alpha: true, // Force alpha to true to ensure transparency
            powerPreference: "high-performance",
            antialias: true,
            stencil: false, // Disable stencil for better performance
            depth: true,
          }}
          onCreated={({ gl, camera }) => {
            gl.setClearColor(new THREE.Color(0x000000), 0); // Force transparent background (alpha = 0)
            if (typeof window !== "undefined") {
              gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            }
            camera.updateProjectionMatrix();
          }}
          resize={{ scroll: false }} // Prevent resize on scroll
          style={{
            width: "100%",
            height: "100%",
            position: "absolute",
            pointerEvents: "auto",
            background: "transparent", // Ensure canvas background is transparent
          }}
        >
          {/* Adjusted ambient light intensity */}
          <ambientLight intensity={0.2} />
          {/* Added a directional light for better shadows */}
          <directionalLight
            position={[5, 5, 5]}
            intensity={0.3}
            color="#ffffff"
          />
          <Physics
            gravity={shouldAnimate ? gravity : [0, 0, 0]}
            timeStep={1 / 60}
          >
            <Band
              sizeFactor={sizeFactor}
              zoomScale={zoomScale}
              shouldAnimate={shouldAnimate}
              navbarHeight={navbarHeight} // Pass navbarHeight to Band
            />
          </Physics>
          {/* Adjusted environment settings */}
          <Environment blur={0.5} resolution={256}>
            <Lightformer
              intensity={0.8}
              color="white"
              position={[0, -1, 5]}
              rotation={[0, 0, Math.PI / 3]}
              scale={[50, 0.1, 1]}
            />
            <Lightformer
              intensity={1}
              color="white"
              position={[-1, -1, 1]}
              rotation={[0, 0, Math.PI / 3]}
              scale={[50, 0.1, 1]}
            />
            <Lightformer
              intensity={1}
              color="white"
              position={[1, 1, 1]}
              rotation={[0, 0, Math.PI / 3]}
              scale={[50, 0.1, 1]}
            />
            <Lightformer
              intensity={3}
              color="white"
              position={[-10, 0, 14]}
              rotation={[0, Math.PI / 2, Math.PI / 3]}
              scale={[50, 10, 1]}
            />
          </Environment>
        </Canvas>
      </div>
    </motion.div>
  );
}

interface BandProps {
  maxSpeed?: number;
  minSpeed?: number;
  sizeFactor?: number; // Add size factor prop
  zoomScale?: number; // Add zoom scale prop
  shouldAnimate?: boolean; // New prop to control animation
  navbarHeight?: number; // Add to BandProps
}

function Band({
  maxSpeed = 50,
  minSpeed = 0,
  sizeFactor = 1,
  zoomScale = 1,
  shouldAnimate = false, // Default to false
  navbarHeight = 70, // Default value
}: BandProps) {
  // Using "any" for refs since the exact types depend on Rapier's internals
  const band = useRef<any>(null);
  const fixed = useRef<any>(null);
  const j1 = useRef<any>(null);
  const j2 = useRef<any>(null);
  const j3 = useRef<any>(null);
  const card = useRef<any>(null);

  // Get current theme from context
  const { theme } = useTheme();

  // Track previous theme to detect changes
  const [prevTheme, setPrevTheme] = useState(theme);

  // Dynamically select model based on theme
  const cardGLBPath = theme === "light" ? lightCardGLBPath : darkCardGLBPath;

  // Track if the initial drop has occurred
  const [hasDropped, setHasDropped] = useState(false);
  const [initialPositionSet, setInitialPositionSet] = useState(false);

  // Reset position when theme changes to trigger fall animation
  useEffect(() => {
    // Only process if theme actually changed and animation is allowed
    if (theme !== prevTheme && shouldAnimate && initialPositionSet) {
      // Store new theme
      setPrevTheme(theme);

      // Reset drop state to trigger animation again
      setHasDropped(false);

      // Reset positions of all elements to make them fall again
      if (
        fixed.current &&
        j1.current &&
        j2.current &&
        j3.current &&
        card.current
      ) {
        // Wake up all physics bodies
        [j1, j2, j3, card].forEach((ref) => ref.current?.wakeUp());

        // Get current fixed point position (anchor at navbar)
        const fixedPos = fixed.current.translation();

        // Position other elements above the fixed point to prepare for falling
        const offsetY = 3; // Vertical offset for dramatic effect

        // Set new positions above the fixed anchor point
        j1.current.setTranslation({
          x: fixedPos.x,
          y: fixedPos.y + offsetY * 0.25,
          z: fixedPos.z,
        });
        j2.current.setTranslation({
          x: fixedPos.x,
          y: fixedPos.y + offsetY * 0.5,
          z: fixedPos.z,
        });
        j3.current.setTranslation({
          x: fixedPos.x,
          y: fixedPos.y + offsetY * 0.75,
          z: fixedPos.z,
        });
        card.current.setTranslation({
          x: fixedPos.x,
          y: fixedPos.y + offsetY,
          z: fixedPos.z,
        });

        // Apply a small random impulse for natural movement
        card.current.applyImpulse(
          {
            x: (Math.random() - 0.5) * 5,
            y: (Math.random() - 0.5) * 5,
            z: 0,
          },
          true
        );
      }
    } else if (theme !== prevTheme) {
      // If theme changed but we're not animating yet, just update the stored theme
      setPrevTheme(theme);
    }
  }, [theme, prevTheme, shouldAnimate, initialPositionSet]);

  // Setup physics effect only when shouldAnimate becomes true
  useEffect(() => {
    if (
      shouldAnimate &&
      !hasDropped &&
      j1.current &&
      j2.current &&
      j3.current &&
      card.current
    ) {
      // Wake up all physics bodies to start animation
      [j1, j2, j3, card].forEach((ref) => ref.current?.wakeUp());
      setHasDropped(true);
    }
  }, [shouldAnimate, hasDropped]);

  const vec = new THREE.Vector3();
  const ang = new THREE.Vector3();
  const rot = new THREE.Vector3();
  const dir = new THREE.Vector3();

  const segmentProps: any = {
    type: "dynamic" as RigidBodyProps["type"],
    canSleep: true,
    colliders: false,
    angularDamping: 0.5,
    linearDamping: 0.5,
  };

  // Use dynamic model path that changes with theme
  const { nodes, materials } = useGLTF(cardGLBPath) as any;

  // Force reload the model when theme changes
  useEffect(() => {
    // Invalidate the old model in cache to ensure fresh load
    useGLTF.preload(cardGLBPath);
    return () => useGLTF.clear(cardGLBPath);
  }, [cardGLBPath, theme]);

  const texture = useTexture(lanyardPath);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.x = -1; // Flip the texture horizontally

  // Simplify curve with only 4 points like the reference
  const [curve] = useState(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ])
  );

  // Increase joint length for better texture display
  const jointLength = 0.9; // Match the reference implementation

  const [dragged, drag] = useState<false | THREE.Vector3>(false);
  const [hovered, hover] = useState(false);

  const [isSmall, setIsSmall] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth < 1024;
    }
    return false;
  });

  useEffect(() => {
    const handleResize = (): void => {
      if (typeof window !== "undefined") {
        setIsSmall(window.innerWidth < 1024);
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("resize", handleResize);
      return (): void => window.removeEventListener("resize", handleResize);
    }
  }, []);

  const [browserZoomLevel, setBrowserZoomLevel] = useState(1);

  // Enhanced zoom level detection for extreme zoom ranges
  useEffect(() => {
    const detectZoom = () => {
      if (typeof window === "undefined") return;

      // Combine multiple methods for better accuracy across browsers
      let ratio = 1;

      // Method 1: devicePixelRatio (most reliable for many browsers)
      if (window.devicePixelRatio !== undefined) {
        ratio = window.devicePixelRatio;
      }
      // Method 2: Basic fallback using window size comparison
      else if (
        window.outerWidth !== undefined &&
        window.innerWidth !== undefined
      ) {
        ratio = window.outerWidth / window.innerWidth;
      }

      // Clamp the zoom ratio to handle extreme zoom levels
      ratio = Math.max(0.25, Math.min(ratio, 5));
      setBrowserZoomLevel(ratio);
    };

    detectZoom();

    if (typeof window !== "undefined") {
      // Multiple event listeners for different zoom change scenarios
      window.addEventListener("resize", detectZoom);
      window.addEventListener("scroll", detectZoom);
      window.addEventListener("orientationchange", detectZoom);

      // Zoom-specific events
      window.addEventListener("wheel", (e) => {
        if (e.ctrlKey || e.metaKey) setTimeout(detectZoom, 100);
      });

      return () => {
        window.removeEventListener("resize", detectZoom);
        window.removeEventListener("scroll", detectZoom);
        window.removeEventListener("orientationchange", detectZoom);
        window.removeEventListener("wheel", detectZoom);
      };
    }
  }, []);

  // Calculate aspect ratio for texture
  const textureAspect = 3444 / 355; // height / width

  // Set a base width that works well at 100% zoom
  const baseWidth = isSmall ? 0.09 : 0.06;

  // Create a non-linear compensation for extreme zoom levels
  let zoomCompensationFactor = 1 / browserZoomLevel;

  // Additional compensation for extreme zoom cases (when zoom is very high or very low)
  if (browserZoomLevel > 3) {
    // For extreme zoomed in cases (>300%)
    zoomCompensationFactor = zoomCompensationFactor * 1.5;
  } else if (browserZoomLevel < 0.5) {
    // For extreme zoomed out cases (<50%)
    zoomCompensationFactor = zoomCompensationFactor * 0.8;
  }

  const lanyardWidth = baseWidth * sizeFactor * zoomCompensationFactor;

  // High-resolution texture handling for different zoom levels
  useEffect(() => {
    if (texture) {
      // Set appropriate filtering for different zoom levels
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = 16; // High anisotropy for all zoom levels

      if (browserZoomLevel > 2) {
        // Higher quality for zoomed-in views
        texture.minFilter = THREE.LinearMipmapLinearFilter;
      }

      texture.needsUpdate = true;
    }
  }, [texture, browserZoomLevel]);

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], jointLength]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], jointLength]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], jointLength]);

  // Adjust the connection point for better alignment with the top of the card
  useSphericalJoint(j3, card, [
    [0, 0, 0],
    [0, isSmall ? 0.7 : 1.5, 0], // Adjust connection point based on device size
  ]);

  useEffect(() => {
    if (hovered) {
      if (typeof document !== "undefined") {
        document.body.style.cursor = dragged ? "grabbing" : "grab";
        return () => {
          document.body.style.cursor = "auto";
        };
      }
    }
  }, [hovered, dragged]);

  // Add touch device detection
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Check if device supports touch events
  useEffect(() => {
    if (typeof window !== "undefined" && typeof navigator !== "undefined") {
      const isTouchCapable =
        "ontouchstart" in window ||
        navigator.maxTouchPoints > 0 ||
        (navigator as any).msMaxTouchPoints > 0;
      setIsTouchDevice(isTouchCapable);
    }
  }, []);

  // Add a function to apply random impulse for flick effect
  const applyRandomImpulse = () => {
    if (card.current && shouldAnimate) {
      // Wake up all physics bodies
      [card, j1, j2, j3, fixed].forEach((ref) => ref.current?.wakeUp());

      // Apply a random impulse to make it move
      const randomX = (Math.random() - 0.5) * 15; // Random value between -7.5 and 7.5
      const randomY = (Math.random() - 0.3) * 15; // Slightly upward bias

      card.current.applyImpulse(
        {
          x: randomX,
          y: randomY,
          z: 0,
        },
        true
      );
    }
  };

  useFrame((state, delta) => {
    // Skip animations if not active yet
    if (!shouldAnimate) {
      // If we haven't started animating yet, position everything in their initial state
      // MUCH HIGHER position, outside the frame
      if (fixed.current && !initialPositionSet) {
        // Safely calculate the top of viewport
        let topY = 10; // Default fallback

        // Check if camera has fov property (PerspectiveCamera)
        if ("fov" in state.camera && typeof state.camera.fov === "number") {
          const cameraFovRadians = (state.camera.fov * Math.PI) / 180;
          const distanceToCamera = state.camera.position.z;
          topY = Math.tan(cameraFovRadians / 2) * distanceToCamera;
        }
        // Check if camera has top property (OrthographicCamera)
        else if (
          "top" in state.camera &&
          typeof state.camera.top === "number"
        ) {
          topY = state.camera.top;
        }

        // Calculate a starting point well above the visible frame (3x topY distance)
        const startY = topY * 3;

        // Set fixed point well above viewport
        fixed.current.setTranslation({ x: 0, y: startY, z: 0 });

        // Position other elements in a neat vertical line, also above the frame
        if (j1.current)
          j1.current.setTranslation({ x: 0, y: startY - 1, z: 0 });
        if (j2.current)
          j2.current.setTranslation({ x: 0, y: startY - 2, z: 0 });
        if (j3.current)
          j3.current.setTranslation({ x: 0, y: startY - 3, z: 0 });
        if (card.current)
          card.current.setTranslation({ x: 0, y: startY - 4, z: 0 });

        // Update the band points in a straight line
        if (band.current && curve) {
          curve.points[0].set(0, startY - 3, 0);
          curve.points[1].set(0, startY - 2, 0);
          curve.points[2].set(0, startY - 1, 0);
          curve.points[3].set(0, startY, 0);
          band.current.geometry.setPoints(curve.getPoints(32));
        }

        setInitialPositionSet(true);
        return;
      }

      // Maintain position if already set
      if (initialPositionSet) return;
    }

    // Position fixed point at the navbar level instead of viewport top
    if (fixed.current) {
      // Safely calculate top of viewport
      let topY = 10; // Default fallback value

      // Check if camera has fov (PerspectiveCamera)
      if ("fov" in state.camera && typeof state.camera.fov === "number") {
        const cameraFovRadians = (state.camera.fov * Math.PI) / 180;
        const distanceToCamera = state.camera.position.z;
        topY = Math.tan(cameraFovRadians / 2) * distanceToCamera;
      }
      // Check if camera has top (OrthographicCamera)
      else if ("top" in state.camera && typeof state.camera.top === "number") {
        topY = state.camera.top;
      }

      // Convert navbarHeight from pixels to Three.js world units
      // We need to scale the navbar height to match the 3D world coordinates
      const navbarWorldHeight =
        typeof window !== "undefined"
          ? (navbarHeight / window.innerHeight) * topY * 2
          : 0;

      // Improved positioning - move anchor point higher to ensure it's at navbar level
      // Use a smaller offset to ensure it's attached to the navbar
      fixed.current.setTranslation({
        x: 0,
        y: topY - navbarWorldHeight * -0.75, // Raised from 0.35 to 0.1 for higher placement
        z: 0,
      });
    }

    if (dragged && typeof dragged !== "boolean") {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      dir.copy(vec).sub(state.camera.position).normalize();
      vec.add(dir.multiplyScalar(state.camera.position.length()));
      [card, j1, j2, j3, fixed].forEach((ref) => ref.current?.wakeUp());
      card.current?.setNextKinematicTranslation({
        x: vec.x - dragged.x,
        y: vec.y - dragged.y,
        z: vec.z - dragged.z,
      });
    }
    if (fixed.current) {
      [j1, j2].forEach((ref) => {
        if (!ref.current.lerped)
          ref.current.lerped = new THREE.Vector3().copy(
            ref.current.translation()
          );
        const clampedDistance = Math.max(
          0.1,
          Math.min(1, ref.current.lerped.distanceTo(ref.current.translation()))
        );
        ref.current.lerped.lerp(
          ref.current.translation(),
          delta * (minSpeed + clampedDistance * (maxSpeed - minSpeed))
        );
      });
      // Simplify curve point assignment like the reference
      curve.points[0].copy(j3.current.translation());
      curve.points[1].copy(j2.current.lerped);
      curve.points[2].copy(j1.current.lerped);
      curve.points[3].copy(fixed.current.translation());
      // Use fewer points for a smoother curve - 32 like the reference
      band.current.geometry.setPoints(curve.getPoints(32));

      ang.copy(card.current.angvel());
      rot.copy(card.current.rotation());

      // Reverted to original rotation correction
      card.current.setAngvel({
        x: ang.x,
        y: ang.y - rot.y * 0.05, // Reverted to original value
        z: ang.z,
      });
    }
  });

  // Change curve type to match reference
  curve.curveType = "chordal";
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;

  return (
    <>
      <group position={[0, 4, 0]} rotation={[0, 0, 0]}>
        <RigidBody
          ref={fixed}
          {...segmentProps}
          type={"fixed" as RigidBodyProps["type"]}
        />
        <RigidBody
          position={[0.5 * jointLength, 0, 0]} // Adjust position
          ref={j1}
          {...segmentProps}
          type={"dynamic" as RigidBodyProps["type"]}
        >
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[1 * jointLength, 0, 0]} // Adjust position
          ref={j2}
          {...segmentProps}
          type={"dynamic" as RigidBodyProps["type"]}
        >
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[1.5 * jointLength, 0, 0]} // Adjust position
          ref={j3}
          {...segmentProps}
          type={"dynamic" as RigidBodyProps["type"]}
        >
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[2 * jointLength, 0, 0]} // Adjust position
          ref={card}
          {...segmentProps}
          type={
            dragged
              ? ("kinematicPosition" as RigidBodyProps["type"])
              : ("dynamic" as RigidBodyProps["type"])
          }
        >
          <CuboidCollider args={[0.8, 1.125, 0.01]} />
          <group
            scale={isSmall ? 1.4 : 2.25} // Increased from 0.9 to 1.4 for better proportions on mobile
            position={[0, -1.2, -0.05]} // Restored original position with negative Z offset
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
            onPointerUp={(e: any) => {
              e.target.releasePointerCapture(e.pointerId);
              drag(false);
            }}
            onPointerDown={(e: any) => {
              e.target.setPointerCapture(e.pointerId);
              // On desktop - enable dragging
              if (!isTouchDevice) {
                drag(
                  new THREE.Vector3()
                    .copy(e.point)
                    .sub(vec.copy(card.current.translation()))
                );
              }
            }}
            onClick={(e: any) => {
              // On mobile/touch - apply flick effect on tap/click
              if (isTouchDevice && shouldAnimate) {
                applyRandomImpulse();
                e.stopPropagation();
              }
            }}
          >
            {/* Move the connection point to precisely match the spherical joint */}
            <mesh
              position={[0, isSmall ? 1.1 : 1.7, 0]}
              scale={0.1}
              visible={false}
            >
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial
                color="white"
                opacity={0}
                transparent={true}
              />
            </mesh>
            {/* <mesh geometry={nodes.card.geometry}>
              <meshPhysicalMaterial
                map={materials.base.map}
                map-anisotropy={16}
                clearcoat={0.7}
                clearcoatRoughness={0.2}
                roughness={0.7}
                metalness={0.4}
                reflectivity={0.6}
                envMapIntensity={0.7}
              />
            </mesh> */}
            {/* <mesh
              geometry={nodes.clip.geometry}
              material={materials.metal}
              material-roughness={0.3}
              material-metalness={0.7}
              material-envMapIntensity={1}
            />
            <mesh geometry={nodes.clamp.geometry} material={materials.metal} /> */}
          </group>
        </RigidBody>
      </group>
      <mesh ref={band}>
        <meshLineGeometry attach="geometry" />
        <meshLineMaterial
          attach="material"
          color="white"
          depthTest={false}
          resolution={[355 * 8, 3444 * 8]}
          useMap={true}
          map={texture}
          repeat={[1, 1]}
          lineWidth={isSmall ? lanyardWidth * 1.2 : lanyardWidth}
          transparent={false}
          sizeAttenuation={true}
        />
      </mesh>
    </>
  );
}
