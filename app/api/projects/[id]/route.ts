import { NextResponse, NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

function redact(value: string | undefined | null) {
    if (!value) return '<<missing>>';
    if (value.length <= 8) return '*'.repeat(value.length);
    return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

if (process.env.NODE_ENV !== 'production') {
    console.debug('Supabase server route initialized (redacted):', { url: redact(supabaseUrl) });
}

async function handleRequest(request: NextRequest, callback: (supabase: any, session: any) => Promise<NextResponse>) {
    const cookieStore = cookies();
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: { get: (name: string) => cookieStore.get(name)?.value },
    });

    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const { data: adminData, error: adminError } = await supabase
            .from('admin_users')
            .select('id')
            .eq('user_id', session.user.id)
            .single();

        if (adminError || !adminData) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        return await callback(supabase, session);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
    return handleRequest(request, async (supabase) => {
        const { id } = params;
        const projectData = await request.json();

        const { data, error } = await supabase
            .from('projects')
            .update(projectData)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            console.error('Supabase PUT error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json(data);
    });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
    return handleRequest(request, async (supabase) => {
        const { id } = params;

        const { error } = await supabase
            .from('projects')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Supabase DELETE error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return new NextResponse(null, { status: 204 });
    });
}