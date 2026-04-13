import { createBrowserClient } from '@supabase/ssr';

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export const createClient = () => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    return createBrowserClient(supabaseUrl, supabaseAnonKey);
};

export const getSupabaseBrowserClient = () => {
    if (typeof window === "undefined") {
        throw new Error("Supabase browser client can only be created in the browser.");
    }

    if (!browserClient) {
        browserClient = createClient();
    }

    return browserClient;
};
