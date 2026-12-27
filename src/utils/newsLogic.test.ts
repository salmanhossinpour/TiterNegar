import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCarouselSlide,
  countWords,
  deleteCarouselSlide,
  duplicateCarouselSlide,
  getMediaMonogram,
  moveCarouselSlide,
  toPersianDigits,
  validateBrandKit,
} from './newsLogic';
import type { CarouselSlide } from '../types';

const baseSlides: CarouselSlide[] = [
  { id: 's1', layout: 'cover', kicker: 'اقتصاد', headline: 'تیتر ۱', body: 'متن ۱', statValue: '', statLabel: '', imageUrl: '' },
  { id: 's2', layout: 'body', kicker: 'بخش ۱', headline: 'تیتر ۲', body: 'متن ۲', statValue: '', statLabel: '', imageUrl: '' },
  { id: 's3', layout: 'cta', kicker: 'جمع‌بندی', headline: 'تیتر ۳', body: 'متن ۳', statValue: '', statLabel: '', imageUrl: '' },
];

test('toPersianDigits and countWords work accurately', () => {
  assert.equal(toPersianDigits('2026-12-27'), '۲۰۲۶-۱۲-۲۷');
  assert.equal(countWords('تیتر کوتاه خبری'), 3);
  assert.equal(countWords('   '), 0);
});

test('carousel slide manipulation preserves order and minimum count', () => {
  const added = addCarouselSlide(baseSlides, {
    id: 's4',
    layout: 'body',
    kicker: 'نکته',
    headline: 'تیتر ۴',
    body: 'متن ۴',
    statValue: '',
    statLabel: '',
    imageUrl: '',
  });
  assert.equal(added.length, 4);

  const duped = duplicateCarouselSlide(baseSlides, 's2', 's2-copy');
  assert.equal(duped.length, 4);
  assert.equal(duped[2].id, 's2-copy');

  const moved = moveCarouselSlide(baseSlides, 's2', 'prev');
  assert.equal(moved[0].id, 's2');
  assert.equal(moved[1].id, 's1');

  const deleted = deleteCarouselSlide([{ ...baseSlides[0] }], 's1');
  assert.equal(deleted.length, 1);
});

test('getMediaMonogram and validateBrandKit', () => {
  assert.equal(getMediaMonogram('اقتصاد فردا'), 'اف');
  assert.equal(getMediaMonogram('تیترنگار'), 'ت');
  assert.equal(
    validateBrandKit({
      mediaName: '',
      handle: '@test',
      tagline: '',
      website: '',
      accentColor: '#c81e2b',
      secondaryColor: '#111318',
      logoDataUrl: null,
      logoPosition: 'top-right',
      showLogo: true,
      showHandle: true,
      showDate: true,
    }),
    'نام رسانه نمی‌تواند خالی باشد.',
  );
  assert.equal(
    validateBrandKit({
      mediaName: 'رادیو اقتصاد',
      handle: '@radio',
      tagline: '',
      website: '',
      accentColor: '#c81e2b',
      secondaryColor: '#111318',
      logoDataUrl: null,
      logoPosition: 'top-right',
      showLogo: true,
      showHandle: true,
      showDate: true,
    }),
    null,
  );
});
