// Dynamic import utility for components that handles preloading correctly

export const preloadComponent = async (componentName: string) => {
  try {
    if (componentName === 'Lanyard') {
      // Include the .tsx extension in the import path
      await import('@/components/Lanyard/Lanyard.tsx');
      console.log(`${componentName} component preloaded successfully`);
      return true;
    } else if (componentName === 'Hello') {
      // Include the .tsx extension in the import path
      await import('@/components/Hello.tsx');
      console.log(`${componentName} component preloaded successfully`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error preloading ${componentName}:`, error);
    return false;
  }
};
