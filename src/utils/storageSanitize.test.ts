import assert from 'node:assert/strict';
import test from 'node:test';
import type { BrandKit, CarouselDeck, StoryDraft } from '../types.ts';
import {
  sanitizeBrandKit,
  sanitizeCarouselDeck,
  sanitizeSavedCarouselDrafts,
  sanitizeSavedStoryDrafts,
  sanitizeStoryDraft,
} from './storageSanitize.ts';

const BRAND_FALLBACK: BrandKit = {
  mediaName: 'روزنامه امروز',
  handle: '@emrooz.news',
  tagline: 'تحلیل',
  website: 'emrooznews.ir',
  accentColor: '#C81E2B',
  secondaryColor: '#111318',
  logoDataUrl: null,
  logoPosition: 'top-right',
  showLogo: true,
  showHandle: true,
  showDate: true,
  fontFamily: 'vazirmatn',
};

const STORY_FALLBACK: StoryDraft = {
  templateId: 'breaking',
  kicker: 'اقتصاد',
  headline: 'تیتر پیش‌فرض',
  body: 'متن پیش‌فرض',
  source: 'منبع',
  statValue: '۱۰٪',
  statLabel: 'رشد',
  dateText: '۷ دی',
  imageUrl: '',
  digestItems: ['مورد اول', 'مورد دوم'],
  caption: 'کپشن',
};

const DECK_FALLBACK: CarouselDeck = {
  title: 'عنوان',
  themeId: 'obsidian',
  aspect: '4:5',
  caption: 'کپشن',
  slides: [
    {
      id: 's1',
      layout: 'cover',
      kicker: 'کاور',
      headline: 'تیتر',
      body: 'متن',
      statValue: '',
      statLabel: '',
      imageUrl: '',
    },
  ],
};

test('sanitizeBrandKit recovers safely from null, primitives, and bad colors', () => {
  const fromNull = sanitizeBrandKit(null, BRAND_FALLBACK);
  assert.equal(fromNull.mediaName, BRAND_FALLBACK.mediaName);
  assert.equal(fromNull.fontFamily, 'vazirmatn');

  const fromPartial = sanitizeBrandKit(
    { accentColor: 'not-a-hex', mediaName: 'رسانه تست' },
    BRAND_FALLBACK,
  );
  assert.equal(fromPartial.mediaName, 'رسانه تست');
  assert.equal(fromPartial.accentColor, '#C81E2B');
  assert.equal(fromPartial.logoPosition, 'top-right');
});

test('sanitizeStoryDraft replaces unknown templateId and missing digestItems', () => {
  const result = sanitizeStoryDraft(
    { templateId: 'removed_template', headline: 'تیتر آزمایشی' },
    STORY_FALLBACK,
  );
  assert.equal(result.templateId, 'breaking');
  assert.equal(result.headline, 'تیتر آزمایشی');
  assert.deepEqual(result.digestItems, STORY_FALLBACK.digestItems);
});

test('sanitizeCarouselDeck recovers from empty slides and unknown themeId', () => {
  const result = sanitizeCarouselDeck(
    { themeId: 'nonexistent', aspect: '99:1', slides: [] },
    DECK_FALLBACK,
  );
  assert.equal(result.themeId, 'obsidian');
  assert.equal(result.aspect, '4:5');
  assert.equal(result.slides.length, 1);
});

test('sanitizeSavedStoryDrafts and sanitizeSavedCarouselDrafts reject non-arrays', () => {
  assert.deepEqual(sanitizeSavedStoryDrafts({}, STORY_FALLBACK), []);
  assert.deepEqual(sanitizeSavedCarouselDrafts('corrupt', DECK_FALLBACK), []);

  const validStories = sanitizeSavedStoryDrafts(
    [null, { id: 's1', savedAt: '۷ دی', draft: { templateId: 'bad' } }],
    STORY_FALLBACK,
  );
  assert.equal(validStories.length, 1);
  assert.equal(validStories[0].draft.templateId, 'breaking');
});
