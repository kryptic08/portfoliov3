/**
 * Helper function to get correct asset paths with fallbacks
 * This helps when assets fail to load on Cloudflare pages
 */
export const getAssetPath = (path: string): string => {
  // Convert paths with spaces to hyphenated paths
  const formattedPath = path
    .replace(/\s+/g, '-')
    .toLowerCase();
  
  // Check if the path already starts with '/'
  return formattedPath.startsWith('/') ? formattedPath : `/${formattedPath}`;
};

/**
 * Helper function specifically for SVG logos
 */
export const getLogoPath = (logoName: string): string => {
  const logoMap: Record<string, string> = {
    'Kirby Cope Logo.svg': '/kirby-cope-logo.svg',
    'Kirby Icon Logo .svg': '/kirby-icon-logo.svg',
    'kirby cope Logo.svg': '/kirby-cope-logo.svg', 
    'Kirby KOC Logo.svg': '/kirby-koc-logo.svg',
  };
  
  return logoMap[logoName] || logoName;
};
