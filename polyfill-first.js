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
          removeEventListener: function() {},
          appendChild: function() {},
          removeChild: function() {},
          insertBefore: function() {},
          setAttribute: function() {},
          removeAttribute: function() {},
          getAttribute: function() { return null; },
          style: {},
          classList: { add: function() {}, remove: function() {}, contains: function() { return false; } },
          childNodes: [],
          firstChild: null,
          lastChild: null,
          parentNode: null,
          nextSibling: null,
          previousSibling: null,
          nodeType: 1,
          nodeName: 'DIV',
          tagName: 'DIV',
          innerHTML: '',
          textContent: '',
          documentElement: null,
          ownerDocument: null,
          children: [],
          querySelector: function() { return null; },
          querySelectorAll: function() { return []; },
          getBoundingClientRect: function() { return { top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: function() {} }; },
          getContext: function() { return null; },
          toDataURL: function() { return ''; },
          createElement: arguments.callee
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
