// Server-side polyfill that runs before any other code
// This ensures window.location is properly mocked for Next.js

if (typeof global !== 'undefined' && typeof window === 'undefined') {
  // Create a comprehensive window mock
  global.window = {
    location: {
      protocol: 'http:',
      hostname: 'localhost',
      port: '3000',
      origin: 'http://localhost:3000',
      pathname: '/',
      search: '',
      hash: '',
      href: 'http://localhost:3000/',
      host: 'localhost:3000'
    },
    document: {
      documentElement: {},
      referrer: '',
      body: { classList: { add: () => {}, remove: () => {} } }
    },
    navigator: { userAgent: 'Node.js' },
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
    scrollTo: () => {},
    innerWidth: 1920,
    innerHeight: 1080
  };
}

if (typeof global !== 'undefined' && typeof document === 'undefined') {
  global.document = {
    documentElement: {},
    referrer: '',
    body: { 
      classList: { add: () => {}, remove: () => {} },
      style: {}
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
    readyState: 'complete'
  };
}
