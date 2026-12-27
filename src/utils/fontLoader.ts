import {
  DEFAULT_FONT_ID,
  FONTBAZ_FONTS,
  type FontBazEntry,
} from '../data/fontbazFonts';

const RAW_GITHUB_PREFIX =
  'https://raw.githubusercontent.com/alr-rashidi/Awesome-Persian-Fonts/main/';
const JSDELIVR_PREFIX =
  'https://cdn.jsdelivr.net/gh/alr-rashidi/Awesome-Persian-Fonts/';

const FONT_MAP = new Map<string, FontBazEntry>(
  FONTBAZ_FONTS.map((f) => [f.id, f]),
);

const loadingPromises = new Map<string, Promise<boolean>>();
const loadedIds = new Set<string>([DEFAULT_FONT_ID]);

export function getFontMeta(fontId?: string): FontBazEntry {
  if (fontId && FONT_MAP.has(fontId)) {
    return FONT_MAP.get(fontId)!;
  }
  return FONT_MAP.get(DEFAULT_FONT_ID) ?? FONTBAZ_FONTS[0];
}

export function getFontFaceName(fontId?: string): string {
  const meta = getFontMeta(fontId);
  if (meta.id === DEFAULT_FONT_ID) return 'Vazirmatn';
  return `fb-${meta.id}`;
}

export function getFontCssFamily(fontId?: string): string {
  const meta = getFontMeta(fontId);
  if (meta.id === DEFAULT_FONT_ID) {
    return '"Vazirmatn", Tahoma, sans-serif';
  }
  return `"fb-${meta.id}", "Vazirmatn", Tahoma, sans-serif`;
}

export function isFontLoaded(fontId?: string): boolean {
  const meta = getFontMeta(fontId);
  return loadedIds.has(meta.id);
}

function getMirrorUrls(url: string): string[] {
  if (url.startsWith(JSDELIVR_PREFIX)) {
    const rawUrl = RAW_GITHUB_PREFIX + url.slice(JSDELIVR_PREFIX.length);
    return [rawUrl, url];
  }
  return [url];
}

async function loadSingleFace(
  familyName: string,
  url: string,
  descriptors: FontFaceDescriptors,
): Promise<boolean> {
  const candidates = getMirrorUrls(url);
  for (const candidate of candidates) {
    try {
      const face = new FontFace(familyName, `url("${candidate}")`, descriptors);
      const loaded = await face.load();
      document.fonts.add(loaded);
      return true;
    } catch {
      // Try fallback mirror URL
    }
  }
  return false;
}

export function ensureFontLoaded(fontId?: string): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return Promise.resolve(false);
  }
  const meta = getFontMeta(fontId);
  if (meta.id === DEFAULT_FONT_ID) {
    return document.fonts.ready.then(() => true).catch(() => true);
  }
  if (loadedIds.has(meta.id)) {
    return Promise.resolve(true);
  }
  const existing = loadingPromises.get(meta.id);
  if (existing) return existing;

  const faceName = getFontFaceName(meta.id);

  const task = (async () => {
    let ok = false;
    if (meta.woff2.includes('{weight}') && meta.weights && meta.weights.length > 0) {
      const results = await Promise.all(
        meta.weights.map((w) =>
          loadSingleFace(faceName, meta.woff2.replace('{weight}', String(w)), {
            weight: String(w),
            display: 'swap',
          }),
        ),
      );
      ok = results.some(Boolean);
    } else if (meta.isVariable) {
      ok = await loadSingleFace(faceName, meta.woff2, {
        weight: '100 900',
        display: 'swap',
      });
    } else {
      const singleWeight = meta.weights?.[0];
      ok = await loadSingleFace(faceName, meta.woff2, {
        ...(singleWeight ? { weight: String(singleWeight) } : {}),
        display: 'swap',
      });
    }

    if (ok) {
      loadedIds.add(meta.id);
    } else {
      loadingPromises.delete(meta.id);
    }
    return ok;
  })();

  loadingPromises.set(meta.id, task);
  return task;
}
