import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildImageSearchQuery,
  dedupeImageResults,
  isBlockedStockHost,
  isSafeImageUrl,
} from './imageSearch.ts';

test('isSafeImageUrl only allows valid https URLs', () => {
  assert.equal(isSafeImageUrl('https://upload.wikimedia.org/a.jpg'), true);
  assert.equal(isSafeImageUrl('http://example.com/a.jpg'), false);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl(''), false);
});

test('isBlockedStockHost rejects watermarked stock sites', () => {
  assert.equal(isBlockedStockHost('https://thumbs.dreamstime.com/b/sample.jpg'), true);
  assert.equal(isBlockedStockHost('https://www.shutterstock.com/img.jpg'), true);
  assert.equal(isBlockedStockHost('https://upload.wikimedia.org/wikipedia/commons/a.jpg'), false);
});

test('buildImageSearchQuery cleans punctuation and caps word count', () => {
  const q = buildImageSearchQuery(['', '«چرا صادرات غیرنفتی از مسیر بنادر جنوبی رکورد تازه‌ای ثبت کرد؟»']);
  assert.equal(q, 'چرا صادرات غیرنفتی از مسیر بنادر');
});

test('dedupeImageResults filters unsafe/stock URLs and deduplicates', () => {
  const results = dedupeImageResults([
    { id: '1', title: 'Stock', imageUrl: 'https://thumbs.dreamstime.com/x.jpg', thumbUrl: '', source: 'ddg' },
    { id: '2', title: 'Unsafe', imageUrl: 'http://insecure.example/a.jpg', thumbUrl: '', source: 'ddg' },
    { id: '3', title: 'Port A', imageUrl: 'https://upload.wikimedia.org/port.jpg?a=1', thumbUrl: '', source: 'wiki' },
    { id: '4', title: 'Port Dup', imageUrl: 'https://upload.wikimedia.org/port.jpg?b=2', thumbUrl: '', source: 'wiki' },
    { id: '5', title: 'Ship', imageUrl: 'https://live.staticflickr.com/ship.jpg', thumbUrl: 'https://live.staticflickr.com/ship_m.jpg', source: 'openverse' },
  ]);
  assert.equal(results.length, 2);
  assert.equal(results[0].id, '3');
  assert.equal(results[1].id, '5');
});
