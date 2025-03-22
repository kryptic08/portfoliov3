// Dynamic import utility for components that handles preloading correctly

export const preloadComponent = async (componentName: string) => {
  try {
    if (componentName === 'Lanyard') {
      // Import without the .tsx extension
      await import('@/components/Lanyard/Lanyard');
      console.log(`${componentName} component preloaded successfully`);
      return true;
    } else if (componentName === 'Hello') {
      // Import without the .tsx extension
      await import('@/components/Hello');
      console.log(`${componentName} component preloaded successfully`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error preloading ${componentName}:`, error);
    return false;
  }
};
