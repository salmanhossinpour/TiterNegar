import type {
  BrandKit,
  CarouselDeck,
  CarouselLayout,
  CarouselSlide,
  CarouselThemeId,
  StoryDraft,
  StoryTemplateId,
  SavedCarouselDraft,
  SavedStoryDraft,
} from '../types';

export const VALID_STORY_TEMPLATE_IDS = new Set<StoryTemplateId>([
  'breaking',
  'urgent',
  'editorial',
  'broadsheet',
  'split',
  'stat',
  'quote',
  'digest',
  'timeline',
]);

export const VALID_CAROUSEL_THEME_IDS = new Set<CarouselThemeId>([
  'obsidian',
  'paper',
  'broadsheet',
  'diplomatic',
  'economy',
  'crimson',
  'slate',
  'bulletin',
]);

const VALID_CAROUSEL_LAYOUTS = new Set<CarouselLayout>([
  'cover',
  'body',
  'stat',
  'quote',
  'cta',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function sanitizeBrandKit(raw: unknown, fallback: BrandKit): BrandKit {
  if (!isRecord(raw)) return { ...fallback };
  const accent = asString(raw.accentColor, fallback.accentColor);
  const secondary = asString(raw.secondaryColor, fallback.secondaryColor);
  const pos = raw.logoPosition === 'top-left' ? 'top-left' : 'top-right';
  const defaultFont = fallback.fontFamily || 'vazirmatn';
  const fontFamily = asString(raw.fontFamily, defaultFont).trim() || defaultFont;
  const logoDataUrl =
    raw.logoDataUrl === null
      ? null
      : typeof raw.logoDataUrl === 'string'
        ? raw.logoDataUrl
        : fallback.logoDataUrl;

  return {
    mediaName: asString(raw.mediaName, fallback.mediaName),
    handle: asString(raw.handle, fallback.handle),
    tagline: asString(raw.tagline, fallback.tagline),
    website: asString(raw.website, fallback.website),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : fallback.accentColor,
    secondaryColor: /^#[0-9a-fA-F]{6}$/.test(secondary) ? secondary : fallback.secondaryColor,
    logoDataUrl,
    logoPosition: pos,
    showLogo: asBoolean(raw.showLogo, fallback.showLogo),
    showHandle: asBoolean(raw.showHandle, fallback.showHandle),
    showDate: asBoolean(raw.showDate, fallback.showDate),
    fontFamily,
  };
}

export function sanitizeStoryDraft(raw: unknown, fallback: StoryDraft): StoryDraft {
  if (!isRecord(raw)) {
    return { ...fallback, digestItems: [...fallback.digestItems] };
  }
  const tplRaw = asString(raw.templateId, fallback.templateId) as StoryTemplateId;
  const templateId = VALID_STORY_TEMPLATE_IDS.has(tplRaw) ? tplRaw : fallback.templateId;

  const rawItems = Array.isArray(raw.digestItems)
    ? raw.digestItems.map((item) => (typeof item === 'string' ? item : ''))
    : [...fallback.digestItems];
  const digestItems = rawItems.length > 0 ? rawItems : [...fallback.digestItems];

  return {
    templateId,
    kicker: asString(raw.kicker, fallback.kicker),
    headline: asString(raw.headline, fallback.headline),
    body: asString(raw.body, fallback.body),
    source: asString(raw.source, fallback.source),
    statValue: asString(raw.statValue, fallback.statValue),
    statLabel: asString(raw.statLabel, fallback.statLabel),
    dateText: asString(raw.dateText, fallback.dateText),
    imageUrl: asString(raw.imageUrl, fallback.imageUrl),
    digestItems,
    caption: asString(raw.caption, fallback.caption),
  };
}

function sanitizeCarouselSlide(raw: unknown, idx: number): CarouselSlide | null {
  if (!isRecord(raw)) return null;
  const layoutRaw = asString(raw.layout, 'body') as CarouselLayout;
  const layout = VALID_CAROUSEL_LAYOUTS.has(layoutRaw) ? layoutRaw : 'body';
  return {
    id: asString(raw.id, `slide-recovered-${idx}`).trim() || `slide-recovered-${idx}`,
    layout,
    kicker: asString(raw.kicker, ''),
    headline: asString(raw.headline, ''),
    body: asString(raw.body, ''),
    statValue: asString(raw.statValue, ''),
    statLabel: asString(raw.statLabel, ''),
    imageUrl: asString(raw.imageUrl, ''),
  };
}

export function sanitizeCarouselDeck(raw: unknown, fallback: CarouselDeck): CarouselDeck {
  if (!isRecord(raw)) {
    return { ...fallback, slides: fallback.slides.map((s) => ({ ...s })) };
  }
  const themeRaw = asString(raw.themeId, fallback.themeId) as CarouselThemeId;
  const themeId = VALID_CAROUSEL_THEME_IDS.has(themeRaw) ? themeRaw : fallback.themeId;
  const aspect = raw.aspect === '1:1' ? '1:1' : '4:5';

  const parsedSlides = Array.isArray(raw.slides)
    ? raw.slides
        .map((s, idx) => sanitizeCarouselSlide(s, idx))
        .filter((s): s is CarouselSlide => s !== null)
    : [];

  return {
    title: asString(raw.title, fallback.title),
    themeId,
    aspect,
    caption: asString(raw.caption, fallback.caption),
    slides: parsedSlides.length > 0 ? parsedSlides : fallback.slides.map((s) => ({ ...s })),
  };
}

export function sanitizeSavedStoryDrafts(
  raw: unknown,
  fallbackDraft: StoryDraft,
): SavedStoryDraft[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedStoryDraft[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (!isRecord(entry)) continue;
    out.push({
      id: asString(entry.id, `story-draft-${i}`),
      savedAt: asString(entry.savedAt, ''),
      draft: sanitizeStoryDraft(entry.draft, fallbackDraft),
    });
  }
  return out;
}

export function sanitizeSavedCarouselDrafts(
  raw: unknown,
  fallbackDeck: CarouselDeck,
): SavedCarouselDraft[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedCarouselDraft[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (!isRecord(entry)) continue;
    out.push({
      id: asString(entry.id, `car-draft-${i}`),
      savedAt: asString(entry.savedAt, ''),
      deck: sanitizeCarouselDeck(entry.deck, fallbackDeck),
    });
  }
  return out;
}
