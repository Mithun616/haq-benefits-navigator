import { NextRequest, NextResponse } from 'next/server';
import { searchFullCatalogue, getCatalogueMeta } from '../../../../lib/catalogue';
import { UserProfile } from '../../../../lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = body?.profile as UserProfile | undefined;

    if (!profile) {
      return NextResponse.json({ error: 'User profile is required' }, { status: 400 });
    }

    const result = searchFullCatalogue(profile, {
      offset: typeof body.offset === 'number' ? body.offset : 0,
      limit: typeof body.limit === 'number' ? Math.min(body.limit, 25) : 6,
      excludeSchemeIds: Array.isArray(body.excludeSchemeIds) ? body.excludeSchemeIds : [],
      categoryFilter: typeof body.categoryFilter === 'string' ? body.categoryFilter : undefined,
      levelFilter: body.levelFilter === 'central' || body.levelFilter === 'state' ? body.levelFilter : 'all',
      query: typeof body.query === 'string' ? body.query : undefined,
      includeInactive: Boolean(body.includeInactive),
      includeInstitutions: Boolean(body.includeInstitutions)
    });

    const meta = getCatalogueMeta();

    return NextResponse.json({
      ...result,
      metaSummary: {
        totalSchemes: meta.totalSchemes,
        centralCount: meta.centralCount,
        stateUtCount: meta.stateUtCount,
        tamilNaduCount: meta.tamilNaduCount
      }
    });
  } catch (error: any) {
    console.error('Scheme match API error:', error?.message);
    return NextResponse.json(
      { error: 'Failed to search scheme catalogue', message: error?.message },
      { status: 500 }
    );
  }
}
