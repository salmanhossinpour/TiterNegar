import type {
  BrandKit,
  CarouselAspect,
  CarouselSlide,
  CarouselThemeId,
  StoryDraft,
} from '../types';
import { CAROUSEL_THEMES } from '../data/presets';
import { getMediaMonogram, toPersianDigits } from './newsLogic';
import { ensureFontLoaded, getFontCssFamily } from './fontLoader';

async function ensureFontsLoaded(fontId?: string): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await ensureFontLoaded(fontId);
      await document.fonts.ready;
    } catch {
      // Ignore font API error and continue with fallback
    }
  }
  return getFontCssFamily(fontId);
}

function loadImageSingle(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const direct = await loadImageSingle(src);
  if (direct) return direct;
  if (src.startsWith('https://')) {
    return loadImageSingle(`/api/images/proxy?url=${encodeURIComponent(src)}`);
  }
  return null;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 8,
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
        if (lines.length >= maxLines) return lines;
      } else {
        current = test;
      }
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }
  return lines;
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
  align: CanvasTextAlign = 'right',
): number {
  ctx.textAlign = align;
  let cursor = y;
  for (const line of lines) {
    ctx.fillText(line, x, cursor);
    cursor += lineHeight;
  }
  return cursor;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function drawBrandHeader(
  ctx: CanvasRenderingContext2D,
  brand: BrandKit,
  width: number,
  y: number,
  padX: number,
  isDark: boolean,
  dateText?: string,
  FONT_FAMILY = '"Vazirmatn", Tahoma, sans-serif',
) {
  const logoImg = brand.showLogo && brand.logoDataUrl ? await loadImage(brand.logoDataUrl) : null;
  const textColor = isDark ? '#FFFFFF' : '#111318';
  const mutedColor = isDark ? 'rgba(255,255,255,0.72)' : '#5B6270';

  const alignLeft = brand.logoPosition === 'top-left';
  const logoSize = 68;
  const logoX = alignLeft ? padX : width - padX - logoSize;

  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  if (brand.showLogo) {
    ctx.save();
    drawRoundedRect(ctx, logoX, y, logoSize, logoSize, 14);
    ctx.clip();
    if (logoImg) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(logoX, y, logoSize, logoSize);
      drawImageCover(ctx, logoImg, logoX, y, logoSize, logoSize);
    } else {
      ctx.fillStyle = brand.accentColor;
      ctx.fillRect(logoX, y, logoSize, logoSize);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 30px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText(getMediaMonogram(brand.mediaName), logoX + logoSize / 2, y + logoSize / 2 + 2);
    }
    ctx.restore();
  }

  const textOffset = brand.showLogo ? logoSize + 20 : 0;
  const nameX = alignLeft ? padX + textOffset : width - padX - textOffset;
  ctx.textAlign = alignLeft ? 'left' : 'right';
  ctx.fillStyle = textColor;
  ctx.font = `800 32px ${FONT_FAMILY}`;
  ctx.fillText(brand.mediaName || 'رسانه خبری', nameX, y + 24);

  if (brand.showHandle && brand.handle) {
    ctx.fillStyle = mutedColor;
    ctx.font = `500 22px ${FONT_FAMILY}`;
    ctx.fillText(brand.handle, nameX, y + 54);
  }

  if (brand.showDate && dateText) {
    ctx.textAlign = alignLeft ? 'right' : 'left';
    ctx.fillStyle = mutedColor;
    ctx.font = `500 24px ${FONT_FAMILY}`;
    const dateX = alignLeft ? width - padX : padX;
    ctx.fillText(dateText, dateX, y + 34);
  }
  ctx.textBaseline = 'top';
}

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportStoryPng(story: StoryDraft, brand: BrandKit): Promise<void> {
  const FONT_FAMILY = await ensureFontsLoaded(brand.fontFamily);
  const W = 1080;
  const H = 1920;
  const padX = 76;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ساخت تصویر در این مرورگر پشتیبانی نمی‌شود.');

  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  const photo = await loadImage(story.imageUrl);

  if (story.templateId === 'breaking') {
    if (photo) {
      drawImageCover(ctx, photo, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, W, H);
    }
    const scrimTop = ctx.createLinearGradient(0, 0, 0, 380);
    scrimTop.addColorStop(0, 'rgba(9,11,16,0.78)');
    scrimTop.addColorStop(1, 'rgba(9,11,16,0)');
    ctx.fillStyle = scrimTop;
    ctx.fillRect(0, 0, W, 380);

    const scrimBottom = ctx.createLinearGradient(0, 620, 0, H);
    scrimBottom.addColorStop(0, 'rgba(9,11,16,0)');
    scrimBottom.addColorStop(0.45, 'rgba(9,11,16,0.78)');
    scrimBottom.addColorStop(1, 'rgba(9,11,16,0.96)');
    ctx.fillStyle = scrimBottom;
    ctx.fillRect(0, 620, W, H - 620);

    await drawBrandHeader(ctx, brand, W, 88, padX, true, story.dateText, FONT_FAMILY);

    // Kicker accent bar + text
    let y = 1060;
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(W - padX - 180, y, 180, 6);
    y += 28;
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 32px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'خبر فوری', W - padX, y);
    y += 66;

    ctx.font = `900 72px ${FONT_FAMILY}`;
    ctx.fillStyle = '#FFFFFF';
    const headlineLines = wrapLines(ctx, story.headline, W - padX * 2, 4);
    y = drawLines(ctx, headlineLines, W - padX, y, 108, 'right');
    y += 30;

    ctx.font = `400 36px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(241,245,249,0.88)';
    const bodyLines = wrapLines(ctx, story.body, W - padX * 2, 4);
    drawLines(ctx, bodyLines, W - padX, y, 62, 'right');

    // Bottom hairline footer
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
    if (brand.website) {
      ctx.textAlign = 'left';
      ctx.fillText(brand.website, padX, H - 118);
    }
  } else if (story.templateId === 'editorial') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 16);

    await drawBrandHeader(ctx, brand, W, 72, padX, false, story.dateText, FONT_FAMILY);

    const imgY = 200;
    const imgH = 820;
    ctx.save();
    drawRoundedRect(ctx, padX, imgY, W - padX * 2, imgH, 24);
    ctx.clip();
    if (photo) {
      drawImageCover(ctx, photo, padX, imgY, W - padX * 2, imgH);
    } else {
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(padX, imgY, W - padX * 2, imgH);
    }
    ctx.restore();

    let y = imgY + imgH + 64;
    ctx.fillStyle = brand.accentColor;
    ctx.font = `700 32px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'گزارش تصویری', W - padX, y);
    y += 62;

    ctx.fillStyle = '#111318';
    ctx.font = `800 62px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 4);
    y = drawLines(ctx, hl, W - padX, y, 96, 'right');
    y += 32;

    ctx.fillStyle = '#374151';
    ctx.font = `400 36px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, story.body, W - padX * 2, 4);
    drawLines(ctx, bl, W - padX, y, 64, 'right');

    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = '#5B6270';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
    if (brand.website) {
      ctx.textAlign = 'left';
      ctx.fillText(brand.website, padX, H - 118);
    }
  } else if (story.templateId === 'stat') {
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, W, H);
    if (photo) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      drawImageCover(ctx, photo, 0, 0, W, H);
      ctx.restore();
    }
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 16);

    await drawBrandHeader(ctx, brand, W, 80, padX, true, story.dateText, FONT_FAMILY);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 34px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'آمار روز', W - padX, 360);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 196px ${FONT_FAMILY}`;
    ctx.fillText(story.statValue || '۲۸٪', W - padX, 460);

    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(W - padX - 240, 720, 240, 8);

    ctx.fillStyle = '#F3F4F6';
    ctx.font = `700 44px ${FONT_FAMILY}`;
    const sl = wrapLines(ctx, story.statLabel, W - padX * 2, 2);
    let y = drawLines(ctx, sl, W - padX, 770, 70, 'right');
    y += 56;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 54px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 3);
    y = drawLines(ctx, hl, W - padX, y, 86, 'right');
    y += 28;

    ctx.fillStyle = 'rgba(241,245,249,0.78)';
    ctx.font = `400 34px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, story.body, W - padX * 2, 4);
    drawLines(ctx, bl, W - padX, y, 58, 'right');

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
  } else if (story.templateId === 'quote') {
    ctx.fillStyle = '#F7F7F8';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 16);

    await drawBrandHeader(ctx, brand, W, 80, padX, false, story.dateText, FONT_FAMILY);

    ctx.fillStyle = brand.accentColor;
    ctx.font = `900 180px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText('«', W - padX, 340);

    ctx.fillStyle = '#111318';
    ctx.font = `800 60px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 6);
    let y = drawLines(ctx, hl, W - padX, 520, 102, 'right');
    y += 48;

    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(W - padX - 140, y, 140, 6);
    y += 34;

    ctx.fillStyle = '#374151';
    ctx.font = `600 36px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, story.body, W - padX * 2, 3);
    drawLines(ctx, bl, W - padX, y, 60, 'right');

    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = '#5B6270';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
  } else if (story.templateId === 'urgent') {
    ctx.fillStyle = '#0C0E13';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 94);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 34px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'فوری و زنده', W - padX, 28);
    if (story.dateText) {
      ctx.font = `600 26px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.fillText(story.dateText, padX, 34);
    }

    const photoH = 820;
    if (photo) {
      drawImageCover(ctx, photo, 0, 94, W, photoH);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 94, W, photoH);
    }
    const fade = ctx.createLinearGradient(0, 94 + photoH - 280, 0, 94 + photoH);
    fade.addColorStop(0, 'rgba(12,14,19,0)');
    fade.addColorStop(1, '#0C0E13');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 94 + photoH - 280, W, 280);

    await drawBrandHeader(ctx, brand, W, 94 + photoH + 24, padX, true, undefined, FONT_FAMILY);

    let y = 94 + photoH + 170;
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(W - padX - 180, y, 180, 6);
    y += 36;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 66px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 4);
    y = drawLines(ctx, hl, W - padX, y, 102, 'right');
    y += 28;

    ctx.fillStyle = 'rgba(241,245,249,0.82)';
    ctx.font = `400 36px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, story.body, W - padX * 2, 4);
    drawLines(ctx, bl, W - padX, y, 62, 'right');

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
    if (brand.website) {
      ctx.textAlign = 'left';
      ctx.fillText(brand.website, padX, H - 118);
    }
  } else if (story.templateId === 'broadsheet') {
    ctx.fillStyle = '#FBF9F5';
    ctx.fillRect(0, 0, W, H);
    await drawBrandHeader(ctx, brand, W, 72, padX, false, story.dateText, FONT_FAMILY);
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(padX, 174, W - padX * 2, 5);
    ctx.fillStyle = '#D6CEBE';
    ctx.fillRect(padX, 188, W - padX * 2, 2);

    let y = 232;
    ctx.fillStyle = brand.accentColor;
    ctx.font = `700 32px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'صفحه نخست', W - padX, y);
    y += 62;

    ctx.fillStyle = '#1C1917';
    ctx.font = `900 66px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 4);
    y = drawLines(ctx, hl, W - padX, y, 98, 'right');
    y += 38;

    const imgH = 720;
    if (photo) {
      drawImageCover(ctx, photo, padX, y, W - padX * 2, imgH);
    } else {
      ctx.fillStyle = '#F2ECE3';
      ctx.fillRect(padX, y, W - padX * 2, imgH);
    }
    ctx.strokeStyle = '#D6CEBE';
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, y, W - padX * 2, imgH);
    y += imgH + 48;

    ctx.fillStyle = '#44403C';
    ctx.font = `400 36px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, story.body, W - padX * 2, 5);
    drawLines(ctx, bl, W - padX, y, 66, 'right');

    ctx.fillStyle = '#D6CEBE';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = '#57534E';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
    if (brand.website) {
      ctx.textAlign = 'left';
      ctx.fillText(brand.website, padX, H - 118);
    }
  } else if (story.templateId === 'split') {
    ctx.fillStyle = '#14181F';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 16);
    await drawBrandHeader(ctx, brand, W, 68, padX, true, story.dateText, FONT_FAMILY);

    const imgY = 180;
    const imgH = 880;
    ctx.save();
    drawRoundedRect(ctx, padX, imgY, W - padX * 2, imgH, 24);
    ctx.clip();
    if (photo) {
      drawImageCover(ctx, photo, padX, imgY, W - padX * 2, imgH);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(padX, imgY, W - padX * 2, imgH);
    }
    ctx.restore();

    const cardY = imgY + imgH + 34;
    const cardH = H - cardY - 68;
    ctx.save();
    drawRoundedRect(ctx, padX, cardY, W - padX * 2, cardH, 24);
    ctx.fillStyle = '#1B2029';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    let y = cardY + 54;
    ctx.fillStyle = brand.accentColor;
    ctx.font = `700 30px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'گزارش ویژه', W - padX - 48, y);
    y += 58;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 58px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2 - 96, 3);
    y = drawLines(ctx, hl, W - padX - 48, y, 88, 'right');
    y += 28;

    ctx.fillStyle = 'rgba(241,245,249,0.82)';
    ctx.font = `400 34px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, story.body, W - padX * 2 - 96, 4);
    drawLines(ctx, bl, W - padX - 48, y, 58, 'right');

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(padX + 48, cardY + cardH - 96, W - padX * 2 - 96, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `500 24px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX - 48, cardY + cardH - 66);
    if (brand.website) {
      ctx.textAlign = 'left';
      ctx.fillText(brand.website, padX + 48, cardY + cardH - 66);
    }
  } else if (story.templateId === 'timeline') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 16);
    await drawBrandHeader(ctx, brand, W, 80, padX, true, story.dateText, FONT_FAMILY);

    ctx.fillStyle = brand.accentColor;
    ctx.font = `700 32px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'گاه‌شمار خبر', W - padX, 270);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 62px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 2);
    let y = drawLines(ctx, hl, W - padX, 336, 94, 'right');
    y += 72;

    const items = story.digestItems.filter((t) => t.trim()).slice(0, 4);
    const railX = W - padX - 30;
    const startRailY = y + 32;
    const railEndY = Math.min(H - 220, y + items.length * 255 - 80);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(railX - 1, startRailY, 3, Math.max(40, railEndY - startRailY));

    for (let i = 0; i < items.length; i++) {
      ctx.save();
      drawRoundedRect(ctx, railX - 28, y, 56, 56, 12);
      ctx.fillStyle = brand.accentColor;
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 30px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText(toPersianDigits(i + 1), railX, y + 14);

      ctx.fillStyle = '#F1F5F9';
      ctx.font = `600 40px ${FONT_FAMILY}`;
      const lines = wrapLines(ctx, items[i], W - padX * 2 - 110, 3);
      y = drawLines(ctx, lines, W - padX - 92, y + 4, 68, 'right');
      y += 66;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
    if (brand.website) {
      ctx.textAlign = 'left';
      ctx.fillText(brand.website, padX, H - 118);
    }
  } else {
    // digest
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(0, 0, W, 16);

    await drawBrandHeader(ctx, brand, W, 80, padX, true, story.dateText, FONT_FAMILY);

    ctx.fillStyle = brand.accentColor;
    ctx.font = `700 32px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.kicker || 'مرور تیترهای امروز', W - padX, 280);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 64px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, story.headline, W - padX * 2, 2);
    let y = drawLines(ctx, hl, W - padX, 344, 96, 'right');
    y += 64;

    const items = story.digestItems.filter((t) => t.trim());
    for (let i = 0; i < items.length && i < 4; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(padX, y, W - padX * 2, 2);
      y += 40;

      ctx.fillStyle = brand.accentColor;
      ctx.font = `800 42px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(toPersianDigits(`۰${i + 1}`), W - padX, y);

      ctx.fillStyle = '#F9FAFB';
      ctx.font = `700 42px ${FONT_FAMILY}`;
      const lines = wrapLines(ctx, items[i], W - padX * 2 - 100, 3);
      y = drawLines(ctx, lines, W - padX - 96, y, 72, 'right');
      y += 44;
    }

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(padX, H - 150, W - padX * 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `500 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(story.source || brand.mediaName, W - padX, H - 118);
  }

  triggerDownload(canvas, `story-${story.templateId}-${Date.now()}.png`);
}

export async function exportCarouselSlidePng(
  slide: CarouselSlide,
  index: number,
  total: number,
  themeId: CarouselThemeId,
  aspect: CarouselAspect,
  brand: BrandKit,
): Promise<void> {
  const FONT_FAMILY = await ensureFontsLoaded(brand.fontFamily);
  const theme = CAROUSEL_THEMES.find((t) => t.id === themeId) ?? CAROUSEL_THEMES[0];
  const isDark = !(theme.isLight ?? (themeId === 'paper' || themeId === 'slate'));
  const W = 1080;
  const H = aspect === '1:1' ? 1080 : 1350;
  const padX = 72;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ساخت تصویر در این مرورگر پشتیبانی نمی‌شود.');

  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  const photo = await loadImage(slide.imageUrl);

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top brand bar (+ optional double rule for broadsheet/bulletin themes)
  ctx.fillStyle = brand.accentColor;
  ctx.fillRect(0, 0, W, 12);
  if (theme.doubleRule && !(slide.layout === 'cover' && photo)) {
    ctx.fillStyle = theme.border;
    ctx.fillRect(0, 18, W, 2);
  }

  if (slide.layout === 'cover' && photo) {
    drawImageCover(ctx, photo, 0, 12, W, H - 12);
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, 'rgba(10,12,17,0.72)');
    scrim.addColorStop(0.45, 'rgba(10,12,17,0.32)');
    scrim.addColorStop(0.75, 'rgba(10,12,17,0.85)');
    scrim.addColorStop(1, 'rgba(10,12,17,0.96)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 12, W, H - 12);

    await drawBrandHeader(ctx, brand, W, 56, padX, true, undefined, FONT_FAMILY);

    let y = H - 520;
    ctx.fillStyle = brand.accentColor;
    ctx.fillRect(W - padX - 130, y, 130, 6);
    y += 28;
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(slide.kicker || 'پرونده ویژه', W - padX, y);
    y += 54;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 62px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, slide.headline, W - padX * 2, 3);
    y = drawLines(ctx, hl, W - padX, y, 92, 'right');
    y += 24;

    ctx.fillStyle = 'rgba(241,245,249,0.86)';
    ctx.font = `400 32px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, slide.body, W - padX * 2, 2);
    drawLines(ctx, bl, W - padX, y, 52, 'right');
  } else {
    await drawBrandHeader(ctx, brand, W, 56, padX, isDark, undefined, FONT_FAMILY);

    let y = 190;

    if (slide.layout === 'body' && photo) {
      const photoH = aspect === '1:1' ? 320 : 420;
      ctx.save();
      drawRoundedRect(ctx, padX, y, W - padX * 2, photoH, 20);
      ctx.clip();
      drawImageCover(ctx, photo, padX, y, W - padX * 2, photoH);
      ctx.restore();
      y += photoH + 46;
    }

    if (slide.layout === 'stat') {
      ctx.fillStyle = brand.accentColor;
      ctx.font = `700 28px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(slide.kicker || 'روایت آمار', W - padX, y + 40);

      ctx.fillStyle = theme.text;
      ctx.font = `900 170px ${FONT_FAMILY}`;
      ctx.fillText(slide.statValue || '۳۲٪', W - padX, y + 110);

      ctx.fillStyle = brand.accentColor;
      ctx.fillRect(W - padX - 180, y + 335, 180, 6);

      ctx.fillStyle = theme.muted;
      ctx.font = `600 34px ${FONT_FAMILY}`;
      const sl = wrapLines(ctx, slide.statLabel, W - padX * 2, 2);
      y = drawLines(ctx, sl, W - padX, y + 372, 54, 'right');
      y += 40;
    } else if (slide.layout === 'quote') {
      ctx.fillStyle = brand.accentColor;
      ctx.font = `900 150px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText('«', W - padX, y + 40);
      y += 170;
    } else {
      ctx.fillStyle = brand.accentColor;
      ctx.font = `700 28px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(slide.kicker || 'تحلیل', W - padX, y);
      y += 54;
    }

    ctx.fillStyle = theme.text;
    ctx.font = slide.layout === 'cta' ? `900 58px ${FONT_FAMILY}` : `800 50px ${FONT_FAMILY}`;
    const hl = wrapLines(ctx, slide.headline, W - padX * 2, 4);
    y = drawLines(ctx, hl, W - padX, y, 80, 'right');
    y += 28;

    ctx.fillStyle = theme.muted;
    ctx.font = `400 34px ${FONT_FAMILY}`;
    const bl = wrapLines(ctx, slide.body, W - padX * 2, 6);
    drawLines(ctx, bl, W - padX, y, 58, 'right');
  }

  // Footer with slide index & handle
  const footerLineColor = slide.layout === 'cover' && photo ? 'rgba(255,255,255,0.18)' : theme.border;
  const footerTextColor = slide.layout === 'cover' && photo ? 'rgba(255,255,255,0.78)' : theme.muted;
  ctx.fillStyle = footerLineColor;
  ctx.fillRect(padX, H - 108, W - padX * 2, 2);

  ctx.fillStyle = footerTextColor;
  ctx.font = `600 24px ${FONT_FAMILY}`;
  ctx.textAlign = 'right';
  const counterText = `${toPersianDigits(index + 1)} / ${toPersianDigits(total)}`;
  ctx.fillText(counterText, W - padX, H - 80);

  ctx.textAlign = 'left';
  const ctaHint = index < total - 1 ? 'ورق بزنید ←' : brand.website || brand.handle;
  ctx.fillText(ctaHint, padX, H - 80);

  triggerDownload(canvas, `carousel-slide-${index + 1}-${Date.now()}.png`);
}
