// This script runs early to set the theme before the page renders
// to avoid a flash of the wrong theme
const themeInitScript = `
(function() {
  function getInitialTheme() {
    const storedTheme = localStorage.getItem('theme');
    if (storedTheme === 'light' || storedTheme === 'dark') {
      return storedTheme;
    }
    
    // If no stored preference, check system preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
  
  const theme = getInitialTheme();
  document.documentElement.classList.add(theme);
  document.documentElement.setAttribute('data-theme', theme);
  
  // Apply initial body class to prevent flash
  if (theme === 'light') {
    document.documentElement.style.backgroundColor = '#F4F7FA';
    document.documentElement.style.color = '#001427';
  } else {
    document.documentElement.style.backgroundColor = '#001427';
    document.documentElement.style.color = '#F5F7FA';
  }
})();
`;

export default themeInitScript;
