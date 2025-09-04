import { createClient as createSupabaseClient } from '@supabase/supabase-js';

const _proc: any = (globalThis as any).process ?? (typeof process !== 'undefined' ? process : undefined);
const supabaseUrl = (_proc && _proc.env ? _proc.env['NEXT_PUBLIC_SUPABASE_URL'] : undefined) ?? undefined;
const supabaseServiceKey = (_proc && _proc.env ? _proc.env['SUPABASE_SERVICE_ROLE_KEY'] : undefined) ?? undefined;

export const createClient = () => {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase server credentials');
  }

  return createSupabaseClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
};
