import { Camera, PerspectiveCamera, OrthographicCamera } from 'three';

declare module '@react-three/fiber' {
  interface ThreeElements {
    perspectiveCamera: JSX.IntrinsicElements['mesh'] & {
      fov?: number;
      aspect?: number;
      near?: number;
      far?: number;
    };
    orthographicCamera: JSX.IntrinsicElements['mesh'] & {
      left?: number;
      right?: number;
      top?: number;
      bottom?: number;
      near?: number;
      far?: number;
    };
    // Add missing MeshLine elements
    meshLineGeometry: JSX.IntrinsicElements['mesh'];
    meshLineMaterial: JSX.IntrinsicElements['meshStandardMaterial'] & {
      color?: any;
      lineWidth?: number;
      depthTest?: boolean;
      transparent?: boolean;
      sizeAttenuation?: boolean;
      resolution?: [number, number];
      useMap?: boolean;
      map?: any;
      repeat?: [number, number];
    };
  }

  interface RootState {
    camera: Camera & {
      manual?: boolean;
      fov?: number;
      aspect?: number;
      near?: number;
      far?: number;
      top?: number;
      bottom?: number;
      left?: number;
      right?: number;
    };
  }
}

// Add explicit declaration for MeshLine components
declare module 'meshline' {
  class MeshLineGeometry extends THREE.BufferGeometry {
    constructor();
    setPoints(points: THREE.Vector3[] | Float32Array): void;
  }
  
  class MeshLineMaterial extends THREE.ShaderMaterial {
    constructor(params?: {
      color?: THREE.Color | string | number;
      lineWidth?: number;
      map?: THREE.Texture;
      useMap?: boolean;
      alphaMap?: THREE.Texture;
      useAlphaMap?: boolean;
      resolution?: THREE.Vector2 | [number, number];
      sizeAttenuation?: boolean;
      dashArray?: number;
      dashOffset?: number;
      dashRatio?: number;
      opacity?: number;
      transparent?: boolean;
      depthTest?: boolean;
      depthWrite?: boolean;
      blending?: THREE.Blending;
    });
  }
}
