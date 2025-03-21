interface WindowExtended extends Window {
  // Add any missing browser-specific properties here
}

// Ensure NodeJS.Timeout is properly defined
declare namespace NodeJS {
  interface Timeout {}
  interface Global {}
}

// Fix for any potential screen properties
interface Screen {
  width: number;
  height: number;
  // Any other standard properties
  // Don't include non-standard properties
}
