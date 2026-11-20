import { NextResponse, NextRequest } from 'next/server';
import { fetchHygraphProjects, getHygraphConfig } from '@/lib/hygraph';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const heartbeat = searchParams.get('heartbeat');
  const tag = searchParams.get('tag');
  const featured = searchParams.get('featured');

  if (heartbeat === 'true') {
    try {
      return NextResponse.json({
        status: 'alive',
        message: 'Hygraph connection configured',
        ...getHygraphConfig(),
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      return NextResponse.json(
        { status: 'error', message: error.message, timestamp: new Date().toISOString() },
        { status: 500 }
      );
    }
  }

  try {
    const data = await fetchHygraphProjects();
    const filteredData = data.filter((project) => {
      if (featured === 'true' && !project.featured) {
        return false;
      }

      if (tag && !project.tags.includes(tag)) {
        return false;
      }

      return true;
    });

    return NextResponse.json(filteredData, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function readOnlyResponse() {
  return NextResponse.json(
    {
      error: 'Project writes are disabled. Manage project content in Hygraph.',
    },
    { status: 405 },
  );
}

export async function POST() {
  return readOnlyResponse();
}

export async function PUT() {
  return readOnlyResponse();
}

export async function DELETE() {
  return readOnlyResponse();
}