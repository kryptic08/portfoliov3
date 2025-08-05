// Global polyfill for SSG and Edge Runtime compatibility
// This ensures that window, self, and global are properly defined

// Define self if it doesn't exist (fixes SSG build errors)
if (typeof self === 'undefined') {
  (global as any).self = global;
}

// Define window if it doesn't exist (for client-side compatibility)  
if (typeof window === 'undefined' && typeof global !== 'undefined') {
  (global as any).window = global;
}

// Ensure globalThis is available
if (typeof globalThis === 'undefined') {
  (global as any).globalThis = global;
}

export {};
