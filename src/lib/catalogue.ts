import fs from 'node:fs';
import path from 'node:path';
import { Scheme, UserProfile } from './types';
import { searchAndMatchSchemes, MatchOptions, SchemeSearchResult, ALL_SCHEMES } from './matcher';

let cachedCatalogue: Scheme[] | null = null;
let cachedMeta: Record<string, any> | null = null;

/**
 * Loads the ingested 2,035+ scheme catalogue into server memory once.
 * Falls back safely to curated flagship `ALL_SCHEMES` if the JSON file is absent.
 */
export function getFullCatalogue(): Scheme[] {
  if (cachedCatalogue) return cachedCatalogue;

  const cataloguePath = path.join(process.cwd(), 'src', 'data', 'schemes-catalogue.json');
  try {
    if (fs.existsSync(cataloguePath)) {
      const raw = fs.readFileSync(cataloguePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedCatalogue = parsed as Scheme[];
        return cachedCatalogue;
      }
    }
  } catch (err: any) {
    console.warn('Failed to load schemes-catalogue.json, using flagship fallback:', err?.message);
  }

  cachedCatalogue = ALL_SCHEMES;
  return cachedCatalogue;
}

export function getCatalogueMeta(): Record<string, any> {
  if (cachedMeta) return cachedMeta;

  const metaPath = path.join(process.cwd(), 'src', 'data', 'catalogue-meta.json');
  try {
    if (fs.existsSync(metaPath)) {
      cachedMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      return cachedMeta || {};
    }
  } catch {
    // ignore
  }

  const cat = getFullCatalogue();
  return {
    totalSchemes: cat.length,
    centralCount: cat.filter((s) => s.level.toLowerCase().includes('central')).length,
    stateUtCount: cat.filter((s) => !s.level.toLowerCase().includes('central')).length
  };
}

export function getSchemeById(id: string): Scheme | null {
  const cat = getFullCatalogue();
  return cat.find((s) => s.id === id || s.slug === id) || null;
}

export function searchFullCatalogue(
  profile: UserProfile,
  options: Omit<MatchOptions, 'schemes'> = {}
): SchemeSearchResult {
  const schemes = getFullCatalogue();
  return searchAndMatchSchemes(profile, {
    ...options,
    schemes
  });
}
