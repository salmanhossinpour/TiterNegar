import React, { useEffect, useState } from 'react';
import { ChevronLeft, ImageOff } from 'lucide-react';
import type { BrandKit, CarouselAspect, CarouselSlide, CarouselThemeId } from '../types';
import { CAROUSEL_THEMES } from '../data/presets';
import { getMediaMonogram, toPersianDigits } from '../utils/newsLogic';
import { getFontCssFamily } from '../utils/fontLoader';

interface CarouselCanvasProps {
  slide: CarouselSlide;
  index: number;
  total: number;
  themeId: CarouselThemeId;
  aspect: CarouselAspect;
  brand: BrandKit;
  compact?: boolean;
}

export const CarouselCanvas: React.FC<CarouselCanvasProps> = ({
  slide,
  index,
  total,
  themeId,
  aspect,
  brand,
  compact = false,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [slide.imageUrl]);

  const theme = CAROUSEL_THEMES.find((t) => t.id === themeId) ?? CAROUSEL_THEMES[0];
  const isLightTheme = theme.isLight ?? (themeId === 'paper' || themeId === 'slate');
  const hasPhoto = Boolean(slide.imageUrl) && !imgError;
  const isCoverPhoto = slide.layout === 'cover' && hasPhoto;

  const isDarkText = isLightTheme && !isCoverPhoto;
  const fgColor = isCoverPhoto ? '#FFFFFF' : theme.text;
  const mutedColor = isCoverPhoto ? 'rgba(255,255,255,0.82)' : theme.muted;
  const borderColor = isCoverPhoto ? 'rgba(255,255,255,0.22)' : theme.border;

  return (
    <div
      data-testid="carousel-canvas-preview"
      className={`relative w-full overflow-hidden rounded-xl border border-neutral-200 select-none shadow-sm ${
        aspect === '1:1' ? 'aspect-square' : 'aspect-[4/5]'
      }`}
      style={{
        backgroundColor: theme.bg,
        color: fgColor,
        fontFamily: getFontCssFamily(brand.fontFamily),
      }}
    >
      <div className="h-1.5 w-full relative z-20" style={{ backgroundColor: brand.accentColor }} />
      {theme.doubleRule && !isCoverPhoto && (
        <div
          className="h-[1px] w-full relative z-20 mt-[3px]"
          style={{ backgroundColor: theme.border }}
        />
      )}

      {isCoverPhoto && (
        <>
          <img
            src={slide.imageUrl}
            alt={slide.headline}
            className="absolute inset-0 h-full w-full object-cover"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/30 to-black/95" />
        </>
      )}

      <div className={`relative z-10 ${theme.doubleRule && !isCoverPhoto ? 'h-[calc(100%-10px)]' : 'h-[calc(100%-6px)]'} flex flex-col justify-between ${compact ? 'p-3' : 'p-5'}`}>
        {/* Brand header */}
        <div
          className={`flex items-center justify-between gap-2 ${
            brand.logoPosition === 'top-left' ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {brand.showLogo && (
              <div
                className={`${compact ? 'w-5 h-5 text-[9px]' : 'w-7 h-7 text-xs'} rounded-md overflow-hidden shrink-0 flex items-center justify-center font-extrabold text-white`}
                style={{ backgroundColor: brand.logoDataUrl ? '#ffffff' : brand.accentColor }}
              >
                {brand.logoDataUrl ? (
                  <img
                    src={brand.logoDataUrl}
                    alt={brand.mediaName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  getMediaMonogram(brand.mediaName)
                )}
              </div>
            )}
            <div className="min-w-0 leading-tight">
              <div className={`${compact ? 'text-[9px]' : 'text-xs'} font-extrabold truncate`}>
                {brand.mediaName || 'رسانه خبری'}
              </div>
              {brand.showHandle && brand.handle && !compact && (
                <div dir="ltr" className="text-[10px] truncate text-right" style={{ color: mutedColor }}>
                  {brand.handle}
                </div>
              )}
            </div>
          </div>
          {!compact && (
            <span className="text-[11px] font-semibold tabular-nums shrink-0" style={{ color: mutedColor }}>
              {toPersianDigits(index + 1)} / {toPersianDigits(total)}
            </span>
          )}
        </div>

        {/* Slide main content */}
        <div className={`my-auto flex flex-col ${compact ? 'gap-1.5' : 'gap-3'}`}>
          {slide.layout === 'body' && slide.imageUrl && !compact && (
            <div className={`relative w-full overflow-hidden rounded-lg bg-neutral-800/30 ${aspect === '1:1' ? 'h-28' : 'h-36'}`}>
              {hasPhoto ? (
                <img
                  src={slide.imageUrl}
                  alt={slide.headline}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-neutral-400">
                  <ImageOff className="w-6 h-6" aria-hidden="true" />
                </div>
              )}
            </div>
          )}

          {slide.layout === 'stat' ? (
            <>
              <div className={`${compact ? 'text-[8px]' : 'text-xs'} font-bold`} style={{ color: brand.accentColor }}>
                {slide.kicker || 'روایت آمار'}
              </div>
              <div className={`${compact ? 'text-2xl' : 'text-5xl'} font-black tabular-nums leading-none`}>
                {slide.statValue || '۳۲٪'}
              </div>
              <div className="w-12 h-1" style={{ backgroundColor: brand.accentColor }} />
              <div className={`${compact ? 'text-[9px]' : 'text-sm'} font-bold`}>
                {slide.statLabel}
              </div>
              {!compact && (
                <p className="text-[12.5px] leading-[1.7] line-clamp-3" style={{ color: mutedColor }}>
                  {slide.body}
                </p>
              )}
            </>
          ) : slide.layout === 'quote' ? (
            <>
              <div
                className={`${compact ? 'text-2xl leading-none' : 'text-5xl leading-none'} font-black`}
                style={{ color: brand.accentColor }}
                aria-hidden="true"
              >
                «
              </div>
              <h2 className={`${compact ? 'text-[10px]' : 'text-[18px]'} font-extrabold leading-[1.5] [text-wrap:balance]`}>
                {slide.headline}
              </h2>
              {!compact && (
                <p className="text-xs font-semibold" style={{ color: mutedColor }}>
                  {slide.body}
                </p>
              )}
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                {isCoverPhoto && <div className="w-10 h-1" style={{ backgroundColor: brand.accentColor }} />}
                <div
                  className={`${compact ? 'text-[8px]' : 'text-xs'} font-bold`}
                  style={{ color: isCoverPhoto ? '#FFFFFF' : brand.accentColor }}
                >
                  {slide.kicker || (slide.layout === 'cover' ? 'پرونده ویژه' : 'تحلیل')}
                </div>
              </div>
              <h2
                className={`${
                  compact
                    ? 'text-[10px] leading-snug'
                    : slide.layout === 'cover'
                      ? 'text-[22px] leading-[1.35]'
                      : 'text-[19px] leading-[1.42]'
                } font-black [text-wrap:balance]`}
              >
                {slide.headline}
              </h2>
              {!compact && (
                <p
                  className={`${slide.layout === 'cover' ? 'text-[12px]' : 'text-[12.5px]'} leading-[1.72] line-clamp-5`}
                  style={{ color: isDarkText ? '#374151' : mutedColor }}
                >
                  {slide.body}
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div
          className={`pt-2 border-t flex items-center justify-between gap-2 ${compact ? 'text-[8px]' : 'text-[11px] font-medium'}`}
          style={{ borderColor, color: mutedColor }}
        >
          <span className="truncate tabular-nums">
            {index < total - 1 ? `اسلاید ${toPersianDigits(index + 1)} از ${toPersianDigits(total)}` : brand.website || brand.handle}
          </span>
          {index < total - 1 && (
            <span className="inline-flex items-center gap-0.5 shrink-0 whitespace-nowrap">
              ورق بزنید
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
