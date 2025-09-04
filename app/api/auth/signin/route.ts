export const runtime = 'edge';

import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(request: NextRequest) {
  const { email, password } = await request.json();
  const cookieStore = cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: any) {
          cookieStore.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return NextResponse.json({ success: false, error: error.message });
  }

  // Check if this is the first user ever (no admin exists)
  const { data: adminData } = await supabase
    .from('admin_users')
    .select('id')
    .limit(1);

  const hasAdmin = !!(adminData && adminData.length > 0);

  if (!hasAdmin) {
    // This is the first user - they become admin automatically
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      await supabase
        .from('admin_users')
        .insert({
          user_id: userData.user.id,
          email: email
        });
    } else {
      await supabase.auth.signOut();
      return NextResponse.json({ success: false, error: 'Failed to initialize admin user' });
    }
  } else {
    // If admin already exists, check if this user is the admin
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      const { data: adminCheck } = await supabase
        .from('admin_users')
        .select('id')
        .eq('user_id', userData.user.id)
        .single();

      if (!adminCheck) {
        await supabase.auth.signOut();
        return NextResponse.json({ success: false, error: 'Access denied. Only the original admin can log in.' });
      }
    }
  }

  return NextResponse.json({ success: true, data });
}
