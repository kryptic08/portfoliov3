import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

interface AuthResult {
  success: boolean;
  error?: string;
  user?: any;
}

export async function checkAdminStatus(userId: string): Promise<boolean> {
  try {
    // Query the admin_users table directly with the user ID
    const { data, error } = await supabase
      .from('admin_users')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Error checking admin status:', error);
      return false;
    }

    return !!data;
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
}

export async function signInWithSupabase(email: string, password: string) {
  // First, try to authenticate with Supabase
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  // Check if this is the first user ever (no admin exists)
  const hasAdmin = await hasAdminUsers();

  if (!hasAdmin) {
    // This is the first user - they become admin automatically
    const initialized = await initializeAdminUser(email);
    if (!initialized) {
      // Clean up the auth session since admin initialization failed
      await supabase.auth.signOut();
      throw new Error("Failed to initialize admin user");
    }
    return data;
  }

  // If admin already exists, check if this user is the admin
  const isAdmin = await checkAdminStatus(data.user.id);
  if (!isAdmin) {
    // This user is not the admin - sign them out immediately
    await supabase.auth.signOut();
    throw new Error("Access denied. Only the original admin can log in.");
  }

  return data;
}

export async function signOutFromSupabase() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function hasAdminUsers(): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('id')
      .limit(1);

    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('Error checking for admin users:', error);
      return false;
    }

    return !!(data && data.length > 0);
  } catch (error) {
    console.error('Error checking for admin users:', error);
    return false;
  }
}

export async function initializeAdminUser(email: string) {
  try {
    // Get the current user to get their ID
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      console.error('Error getting current user:', userError);
      return false;
    }

    // Insert the user into admin_users table
    const { data, error } = await supabase
      .from('admin_users')
      .insert({
        user_id: user.id,
        email: email
      })
      .select()
      .single();

    if (error) {
      console.error('Error initializing admin user:', error);
      return false;
    }

    return !!data;
  } catch (error) {
    console.error('Error initializing admin user:', error);
    return false;
  }
}
