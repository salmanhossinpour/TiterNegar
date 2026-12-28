export type AppTab = 'story' | 'carousel' | 'brand';

export type StoryTemplateId =
  | 'breaking'
  | 'urgent'
  | 'editorial'
  | 'broadsheet'
  | 'split'
  | 'stat'
  | 'quote'
  | 'digest'
  | 'timeline';

export type CarouselThemeId =
  | 'obsidian'
  | 'paper'
  | 'crimson'
  | 'slate'
  | 'broadsheet'
  | 'diplomatic'
  | 'economy'
  | 'bulletin';

export type CarouselLayout = 'cover' | 'body' | 'stat' | 'quote' | 'cta';
export type CarouselAspect = '4:5' | '1:1';
export type WriterTone = 'breaking' | 'editorial' | 'analytical' | 'conversational';
export type MediaLogoPosition = 'top-right' | 'top-left' | 'bottom-right';

export interface BrandKit {
  mediaName: string;
  handle: string;
  tagline: string;
  website: string;
  accentColor: string;
  secondaryColor: string;
  logoDataUrl: string | null;
  logoPosition: MediaLogoPosition;
  showLogo: boolean;
  showHandle: boolean;
  showDate: boolean;
  fontFamily?: string;
}

export interface StoryDraft {
  templateId: StoryTemplateId;
  kicker: string;
  headline: string;
  body: string;
  source: string;
  statValue: string;
  statLabel: string;
  dateText: string;
  imageUrl: string;
  digestItems: string[];
  caption: string;
}

export interface CarouselSlide {
  id: string;
  layout: CarouselLayout;
  kicker: string;
  headline: string;
  body: string;
  statValue: string;
  statLabel: string;
  imageUrl: string;
}

export interface CarouselDeck {
  title: string;
  themeId: CarouselThemeId;
  aspect: CarouselAspect;
  caption: string;
  slides: CarouselSlide[];
}

export interface StoryTemplateMeta {
  id: StoryTemplateId;
  name: string;
  subtitle: string;
}

export interface CarouselThemeMeta {
  id: CarouselThemeId;
  name: string;
  subtitle: string;
  bg: string;
  text: string;
  muted: string;
  border: string;
  surface: string;
  isLight?: boolean;
  doubleRule?: boolean;
}

export interface AIStoryResult {
  kicker: string;
  headline: string;
  body: string;
  statValue: string;
  statLabel: string;
  source: string;
  caption: string;
  imageQuery?: string;
  imageUrl?: string;
}

export interface AICarouselResult {
  kicker: string;
  caption: string;
  imageQuery?: string;
  imageUrls?: string[];
  slides: Array<{
    layout: CarouselLayout;
    kicker: string;
    headline: string;
    body: string;
    statValue: string;
    statLabel: string;
  }>;
}

export interface SavedStoryDraft {
  id: string;
  savedAt: string;
  draft: StoryDraft;
}

export interface SavedCarouselDraft {
  id: string;
  savedAt: string;
  deck: CarouselDeck;
}

export interface WebImageResult {
  id: string;
  title: string;
  imageUrl: string;
  thumbUrl: string;
  source: string;
  width?: number;
  height?: number;
}
