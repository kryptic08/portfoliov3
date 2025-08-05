/**
 * Utility functions for Edge Runtime compatibility
 */

/**
 * Checks if the current environment is Edge Runtime
 */
export function isEdgeRuntime(): boolean {
  return process.env.NEXT_RUNTIME === 'edge' || (typeof globalThis !== 'undefined' && 'EdgeRuntime' in globalThis);
}

/**
 * Returns a mock response for operations that require Node.js capabilities
 * when running in Edge Runtime
 */
export function getEdgeCompatibilityResponse(operation: string) {
  return {
    success: false,
    error: `${operation} is not available in Edge Runtime. This feature requires Node.js filesystem access.`,
    isEdgeRuntime: true
  };
}

/**
 * Helper for read-only operations to safely handle both environments
 */
export async function safelyExecuteInEdge<T>(
  edgeFallback: T,
  nodeOperation: () => Promise<T> | T
): Promise<T> {
  if (isEdgeRuntime()) {
    return edgeFallback;
  }
  
  try {
    return await nodeOperation();
  } catch (error) {
    console.error('Operation failed:', error);
    return edgeFallback;
  }
}
