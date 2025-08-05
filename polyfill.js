// polyfill.js - Simple polyfill for global objects
// This needs to run before any other modules are loaded

if (typeof global !== 'undefined') {
  if (typeof global.self === 'undefined') {
    global.self = global;
  }
  if (typeof global.window === 'undefined') {
    global.window = global;
  }
  if (typeof global.globalThis === 'undefined') {
    global.globalThis = global;
  }
}
