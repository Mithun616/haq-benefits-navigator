import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Scheme, UserProfile } from './types';
import { searchAndMatchSchemes, MatchOptions, SchemeSearchResult, ALL_SCHEMES } from './matcher';

let cachedCatalogue: Scheme[] | null = null;
let cachedMeta: Record<string, any> | null = null;

/**
 * Loads the ingested 2,035+ scheme catalogue into server memory once.
 * Prefers the tracked compressed bundle (`schemes-catalogue.json.gz`),
 * falls back to local `schemes-catalogue.json`, then curated `ALL_SCHEMES`.
 */
export function getFullCatalogue(): Scheme[] {
  if (cachedCatalogue) return cachedCatalogue;

  const dataDir = path.join(process.cwd(), 'src', 'data');
  const gzipCataloguePath = path.join(dataDir, 'schemes-catalogue.json.gz');
  const jsonCataloguePath = path.join(dataDir, 'schemes-catalogue.json');

  try {
    let raw: string | null = null;
    if (fs.existsSync(gzipCataloguePath)) {
      raw = zlib.gunzipSync(fs.readFileSync(gzipCataloguePath)).toString('utf8');
    } else if (fs.existsSync(jsonCataloguePath)) {
      raw = fs.readFileSync(jsonCataloguePath, 'utf8');
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedCatalogue = parsed as Scheme[];
        return cachedCatalogue;
      }
    }
  } catch (err: any) {
    console.warn('Failed to load scheme catalogue, using flagship fallback:', err?.message);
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
