import { NextRequest, NextResponse } from 'next/server';
import { searchFullCatalogue, getCatalogueMeta, getSchemeById } from '../../../../lib/catalogue';
import { UserProfile } from '../../../../lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const id = searchParams.get('id');

    if (id) {
      const scheme = getSchemeById(id);
      if (!scheme) {
        return NextResponse.json({ error: 'Scheme not found' }, { status: 404 });
      }
      return NextResponse.json({ scheme });
    }

    const q = searchParams.get('q') || '';
    const state = searchParams.get('state') || null;
    const category = searchParams.get('category') || undefined;
    const level = searchParams.get('level') || 'all';
    const offset = parseInt(searchParams.get('offset') || '0', 10) || 0;
    const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10) || 10, 50);

    const syntheticProfile: UserProfile = {
      age: null,
      state,
      district: null,
      incomeLevel: null,
      familySituation: null,
      disabilityStatus: null,
      existingBenefits: [],
      documentsAvailable: [],
      supportType: null,
      gender: null,
      isRural: null,
      occupation: null,
      employmentStatus: null,
      studentStatus: null,
      educationLevel: null,
      isFarmer: null,
      isStreetVendor: null,
      isWidow: null,
      rationCardType: null,
      housingType: null,
      landHolding: null,
      casteCategory: null,
      rawTranscript: q,
      language: 'en'
    };

    const result = searchFullCatalogue(syntheticProfile, {
      query: q,
      categoryFilter: category,
      levelFilter: level === 'central' || level === 'state' ? level : 'all',
      offset,
      limit,
      includeInstitutions: searchParams.get('includeInstitutions') === 'true'
    });

    return NextResponse.json({
      ...result,
      catalogueMeta: getCatalogueMeta()
    });
  } catch (error: any) {
    console.error('Scheme search API error:', error?.message);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
