// Edge Runtime polyfill for browser globals
// This file handles the window/self polyfill issues in Edge Runtime

// Detect if we're in Edge Runtime
const isEdgeRuntime = (): boolean => {
  try {
    return process.env.NEXT_RUNTIME === 'edge' || (typeof globalThis !== 'undefined' && 'EdgeRuntime' in globalThis);
  } catch {
    return false;
  }
};

// Only apply polyfills if NOT in Edge Runtime
if (!isEdgeRuntime()) {
  // These polyfills are needed for SSG and client-side builds
  // but should not be applied in Edge Runtime
  if (typeof globalThis !== 'undefined') {
    if (typeof globalThis.window === 'undefined' && typeof window !== 'undefined') {
      (globalThis as any).window = window;
    }
    if (typeof globalThis.self === 'undefined' && typeof self !== 'undefined') {
      (globalThis as any).self = self;
    }
  }
}

export { isEdgeRuntime };
