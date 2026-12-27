import type { BrandKit, CarouselSlide } from '../types';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function addCarouselSlide(slides: CarouselSlide[], newSlide: CarouselSlide): CarouselSlide[] {
  if (slides.length >= 10) return slides;
  return [...slides, newSlide];
}

export function duplicateCarouselSlide(
  slides: CarouselSlide[],
  slideId: string,
  cloneId: string,
): CarouselSlide[] {
  if (slides.length >= 10) return slides;
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx === -1) return slides;
  const copy: CarouselSlide = { ...slides[idx], id: cloneId };
  const next = [...slides];
  next.splice(idx + 1, 0, copy);
  return next;
}

export function moveCarouselSlide(
  slides: CarouselSlide[],
  slideId: string,
  direction: 'prev' | 'next',
): CarouselSlide[] {
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx === -1) return slides;
  const targetIdx = direction === 'prev' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= slides.length) return slides;
  const next = [...slides];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function deleteCarouselSlide(slides: CarouselSlide[], slideId: string): CarouselSlide[] {
  if (slides.length <= 1) return slides;
  return slides.filter((s) => s.id !== slideId);
}

export function getMediaMonogram(mediaName: string): string {
  const trimmed = mediaName.trim();
  if (!trimmed) return 'ت';
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`;
  }
  return trimmed.slice(0, 1);
}

export function validateBrandKit(kit: BrandKit): string | null {
  if (!kit.mediaName.trim()) return 'نام رسانه نمی‌تواند خالی باشد.';
  if (!/^#[0-9a-fA-F]{6}$/.test(kit.accentColor)) return 'کد رنگ برند نامعتبر است.';
  return null;
}

export function getTodayPersianLabel(): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return '۱۴۰۵/۱۰/۰۶';
  }
}
