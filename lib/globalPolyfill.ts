// Global polyfill for SSG and Edge Runtime compatibility
// This ensures that window, self, and global are properly defined

// Define self if it doesn't exist (fixes SSG build errors)
if (typeof self === 'undefined') {
  (global as any).self = global;
}

// Define window if it doesn't exist (for client-side compatibility)  
if (typeof window === 'undefined' && typeof global !== 'undefined') {
  // Create a more complete window mock for SSR
  (global as any).window = {
    ...global,
    location: {
      origin: 'http://localhost:3000',
      pathname: '/',
      search: '',
      hash: '',
      href: 'http://localhost:3000/',
      host: 'localhost:3000',
      hostname: 'localhost',
      port: '3000',
      protocol: 'http:'
    },
    navigator: { userAgent: 'Node.js' },
    document: {
      documentElement: {},
      referrer: ''
    },
    sessionStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {}
    },
    localStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {}
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    scrollTo: () => {}
  };
}

// Define document if it doesn't exist
if (typeof document === 'undefined' && typeof global !== 'undefined') {
  (global as any).document = {
    documentElement: {},
    referrer: '',
    addEventListener: () => {},
    removeEventListener: () => {},
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
    body: {
      classList: { add: () => {}, remove: () => {} },
      style: {}
    },
    readyState: 'complete'
  };
}

// Ensure globalThis is available
if (typeof globalThis === 'undefined') {
  (global as any).globalThis = global;
}

export {};
