// This polyfill MUST run before any other code
// It's imported at the very top of next.config.js to ensure it runs first

(function() {
  'use strict';
  
  // Only run on server side
  if (typeof window !== 'undefined') {
    return; // Already in browser environment
  }
  
  // Create comprehensive window mock that matches what Next.js expects
  const mockLocation = {
    protocol: 'http:',
    hostname: 'localhost', 
    port: '3000',
    host: 'localhost:3000',
    origin: 'http://localhost:3000',
    pathname: '/',
    search: '',
    hash: '',
    href: 'http://localhost:3000/'
  };
  
  const mockWindow = {
    location: mockLocation,
    document: {
      documentElement: { style: {} },
      referrer: '',
      body: { 
        classList: { add: function() {}, remove: function() {} },
        style: {}
      },
      addEventListener: function() {},
      removeEventListener: function() {},
      getElementById: function() { return null; },
      querySelector: function() { return null; },
      querySelectorAll: function() { return []; },
      createElement: function() { 
        return { 
          addEventListener: function() {}, 
          removeEventListener: function() {} 
        }; 
      },
      readyState: 'complete'
    },
    navigator: { userAgent: 'Node.js' },
    sessionStorage: {
      getItem: function() { return null; },
      setItem: function() {},
      removeItem: function() {},
      clear: function() {}
    },
    localStorage: {
      getItem: function() { return null; },
      setItem: function() {},
      removeItem: function() {},
      clear: function() {}
    },
    addEventListener: function() {},
    removeEventListener: function() {},
    scrollTo: function() {},
    innerWidth: 1920,
    innerHeight: 1080
  };
  
  // Set up global references
  if (typeof global !== 'undefined') {
    global.window = mockWindow;
    global.document = mockWindow.document;
    global.location = mockLocation;
  }
  
  if (typeof globalThis !== 'undefined') {
    globalThis.window = mockWindow;
    globalThis.document = mockWindow.document;
    globalThis.location = mockLocation;
  }
  
})();
