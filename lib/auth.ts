// This module now proxies auth operations through server-side API routes to hide Supabase URL and key from client sources.

interface AuthResult {
  success: boolean;
  error?: string;
  user?: any;
}

export async function checkAdminStatus(userId: string): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/admin-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    const result = await response.json();
    return result.isAdmin || false;
  } catch (error) {
    return false;
  }
}

export async function signInWithSupabase(email: string, password: string) {
  const response = await fetch('/api/auth/signin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error || 'Sign in failed');
  }
  return result.data;
}

export async function signOutFromSupabase() {
  const response = await fetch('/api/auth/signout', {
    method: 'POST',
  });
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error || 'Sign out failed');
  }
}

export async function getCurrentUser() {
  const response = await fetch('/api/auth/user');
  const result = await response.json();
  return result.user || null;
}

export async function hasAdminUsers(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/has-admin');
    const result = await response.json();
    return result.hasAdmin || false;
  } catch (error) {
    return false;
  }
}

export async function initializeAdminUser(email: string) {
  try {
    const response = await fetch('/api/auth/init-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const result = await response.json();
    return result.success || false;
  } catch (error) {
    return false;
  }
}