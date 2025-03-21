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
