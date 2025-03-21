declare module 'meshline' {
  import * as THREE from 'three';
  
  export class MeshLineGeometry extends THREE.BufferGeometry {
    constructor();
    setPoints(points: THREE.Vector3[] | Float32Array): void;
  }
  
  export class MeshLineMaterial extends THREE.ShaderMaterial {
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
