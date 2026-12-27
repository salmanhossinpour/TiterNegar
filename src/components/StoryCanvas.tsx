import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { BrandKit, StoryDraft } from '../types';
import { getMediaMonogram, toPersianDigits } from '../utils/newsLogic';
import { getFontCssFamily } from '../utils/fontLoader';

interface StoryCanvasProps {
  story: StoryDraft;
  brand: BrandKit;
  compact?: boolean;
}

function BrandHeader({
  brand,
  dark,
  dateText,
  compact,
}: {
  brand: BrandKit;
  dark: boolean;
  dateText: string;
  compact?: boolean;
}) {
  const alignLeft = brand.logoPosition === 'top-left';
  return (
    <div
      className={`flex items-center justify-between gap-2 ${alignLeft ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <div className={`flex items-center gap-2 min-w-0 ${alignLeft ? 'flex-row-reverse text-left' : 'flex-row text-right'}`}>
        {brand.showLogo && (
          <div
            className={`${compact ? 'w-6 h-6 text-[10px]' : 'w-8 h-8 text-xs'} rounded-md overflow-hidden shrink-0 flex items-center justify-center font-extrabold text-white`}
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
          <div
            className={`${compact ? 'text-[10px]' : 'text-xs'} font-extrabold truncate ${dark ? 'text-white' : 'text-[#111318]'}`}
          >
            {brand.mediaName || 'رسانه خبری'}
          </div>
          {brand.showHandle && brand.handle && (
            <div
              dir="ltr"
              className={`${compact ? 'text-[8px]' : 'text-[10px]'} truncate ${dark ? 'text-white/70' : 'text-[#5B6270]'} ${alignLeft ? 'text-left' : 'text-right'}`}
            >
              {brand.handle}
            </div>
          )}
        </div>
      </div>

      {brand.showDate && dateText && !compact && (
        <span className={`text-[10px] shrink-0 whitespace-nowrap ${dark ? 'text-white/75' : 'text-[#5B6270]'}`}>
          {dateText}
        </span>
      )}
    </div>
  );
}

export const StoryCanvas: React.FC<StoryCanvasProps> = ({ story, brand, compact = false }) => {
  const [imgError, setImgError] = useState(false);

  const hasPhoto = Boolean(story.imageUrl) && !imgError;

  const renderPhoto = (className: string) =>
    hasPhoto ? (
      <img
        src={story.imageUrl}
        alt={story.headline}
        className={className}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
      />
    ) : (
      <div
        className={`${className} flex items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950 text-white/40`}
      >
        <ImageOff className="w-8 h-8" aria-hidden="true" />
      </div>
    );

  return (
    <div
      data-testid="story-canvas-preview"
      className="relative aspect-[9/16] w-full overflow-hidden rounded-xl border border-neutral-200 bg-[#111318] select-none shadow-sm"
      style={{ fontFamily: getFontCssFamily(brand.fontFamily) }}
    >
      {story.templateId === 'breaking' && (
        <div className="relative h-full w-full flex flex-col justify-between">
          {renderPhoto('absolute inset-0 h-full w-full object-cover')}
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/95" />
          <div className={`relative z-10 ${compact ? 'p-3' : 'p-5'}`}>
            <BrandHeader brand={brand} dark dateText={story.dateText} compact={compact} />
          </div>
          <div className={`relative z-10 ${compact ? 'p-3' : 'p-5'} space-y-2.5`}>
            <div className="space-y-1.5">
              <div
                className={`${compact ? 'w-8 h-0.5' : 'w-12 h-1'}`}
                style={{ backgroundColor: brand.accentColor }}
              />
              <div className={`${compact ? 'text-[9px]' : 'text-xs'} font-bold text-white/95`}>
                {story.kicker || 'خبر فوری'}
              </div>
            </div>
            <h2
              className={`${compact ? 'text-xs leading-snug' : 'text-[22px] leading-[1.38]'} font-black text-white [text-wrap:balance]`}
            >
              {story.headline}
            </h2>
            {!compact && (
              <p className="text-[12px] leading-[1.7] text-white/85 line-clamp-4">
                {story.body}
              </p>
            )}
            <div className={`pt-2.5 border-t border-white/20 flex items-center justify-between gap-2 ${compact ? 'text-[8px]' : 'text-[10px]'} text-white/75`}>
              <span className="truncate">{story.source || brand.mediaName}</span>
              {brand.website && !compact && (
                <span dir="ltr" className="shrink-0">{brand.website}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {story.templateId === 'editorial' && (
        <div className="relative h-full w-full flex flex-col bg-white text-[#111318]">
          <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: brand.accentColor }} />
          <div className={`${compact ? 'p-3' : 'p-5'} flex-1 flex flex-col gap-3 min-h-0`}>
            <BrandHeader brand={brand} dark={false} dateText={story.dateText} compact={compact} />
            <div className="relative w-full aspect-[4/3] overflow-hidden rounded-lg bg-neutral-100 shrink-0">
              {renderPhoto('h-full w-full object-cover')}
            </div>
            <div className="flex-1 flex flex-col justify-between min-h-0 gap-2">
              <div className="space-y-2">
                <div
                  className={`${compact ? 'text-[9px]' : 'text-xs'} font-bold`}
                  style={{ color: brand.accentColor }}
                >
                  {story.kicker || 'گزارش تصویری'}
                </div>
                <h2
                  className={`${compact ? 'text-xs leading-snug' : 'text-[19px] leading-[1.42]'} font-extrabold text-[#111318] [text-wrap:balance]`}
                >
                  {story.headline}
                </h2>
                {!compact && (
                  <p className="text-[12px] leading-[1.7] text-[#374151] line-clamp-4">
                    {story.body}
                  </p>
                )}
              </div>
              <div className={`pt-2 border-t border-neutral-200 flex items-center justify-between ${compact ? 'text-[8px]' : 'text-[10px]'} text-[#5B6270]`}>
                <span className="truncate">{story.source || brand.mediaName}</span>
                {brand.website && !compact && <span dir="ltr">{brand.website}</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {story.templateId === 'stat' && (
        <div className="relative h-full w-full flex flex-col justify-between bg-[#111318] text-white">
          {hasPhoto && (
            <img
              src={story.imageUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-15"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
            />
          )}
          <div className="relative z-10 h-1.5 w-full shrink-0" style={{ backgroundColor: brand.accentColor }} />
          <div className={`relative z-10 flex-1 flex flex-col justify-between ${compact ? 'p-3' : 'p-5'}`}>
            <BrandHeader brand={brand} dark dateText={story.dateText} compact={compact} />
            <div className="space-y-3 my-auto">
              <div className={`${compact ? 'text-[9px]' : 'text-xs'} font-bold text-white/75`}>
                {story.kicker || 'آمار و داده'}
              </div>
              <div className={`${compact ? 'text-3xl' : 'text-6xl'} font-black tracking-tight text-white tabular-nums`}>
                {story.statValue || '۲۸٪'}
              </div>
              <div className="w-16 h-1" style={{ backgroundColor: brand.accentColor }} />
              <div className={`${compact ? 'text-[10px]' : 'text-[15px]'} font-bold text-white/95 leading-snug`}>
                {story.statLabel}
              </div>
              {!compact && (
                <>
                  <h2 className="text-[17px] font-extrabold leading-[1.45] text-white pt-1 [text-wrap:balance]">
                    {story.headline}
                  </h2>
                  <p className="text-[12px] leading-[1.7] text-white/75 line-clamp-3">
                    {story.body}
                  </p>
                </>
              )}
            </div>
            <div className={`pt-2 border-t border-white/15 flex items-center justify-between ${compact ? 'text-[8px]' : 'text-[10px]'} text-white/70`}>
              <span className="truncate">{story.source || brand.mediaName}</span>
            </div>
          </div>
        </div>
      )}

      {story.templateId === 'quote' && (
        <div className="relative h-full w-full flex flex-col bg-[#F7F7F8] text-[#111318]">
          <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: brand.accentColor }} />
          <div className={`flex-1 flex flex-col justify-between ${compact ? 'p-3' : 'p-5'}`}>
            <BrandHeader brand={brand} dark={false} dateText={story.dateText} compact={compact} />
            <div className="space-y-3 my-auto">
              <div
                className={`${compact ? 'text-3xl leading-none' : 'text-6xl leading-none'} font-black`}
                style={{ color: brand.accentColor }}
                aria-hidden="true"
              >
                «
              </div>
              <h2
                className={`${compact ? 'text-xs leading-snug' : 'text-[20px] leading-[1.55]'} font-extrabold text-[#111318] [text-wrap:balance]`}
              >
                {story.headline}
              </h2>
              <div className="w-12 h-1" style={{ backgroundColor: brand.accentColor }} />
              {!compact && (
                <p className="text-[13px] font-semibold text-[#374151] leading-relaxed">
                  {story.body}
                </p>
              )}
            </div>
            <div className={`pt-2 border-t border-neutral-200 flex items-center justify-between ${compact ? 'text-[8px]' : 'text-[10px]'} text-[#5B6270]`}>
              <span className="truncate">{story.source || brand.mediaName}</span>
            </div>
          </div>
        </div>
      )}

      {story.templateId === 'digest' && (
        <div className="relative h-full w-full flex flex-col bg-[#111318] text-white">
          <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: brand.accentColor }} />
          <div className={`flex-1 flex flex-col justify-between ${compact ? 'p-3' : 'p-5'}`}>
            <BrandHeader brand={brand} dark dateText={story.dateText} compact={compact} />
            <div className="space-y-3 my-auto">
              <div className="space-y-1">
                <div
                  className={`${compact ? 'text-[9px]' : 'text-xs'} font-bold`}
                  style={{ color: brand.accentColor }}
                >
                  {story.kicker || 'مرور تیترها'}
                </div>
                <h2 className={`${compact ? 'text-xs' : 'text-[19px]'} font-black leading-[1.38] text-white [text-wrap:balance]`}>
                  {story.headline}
                </h2>
              </div>
              <div className="divide-y divide-white/15 border-t border-white/15">
                {story.digestItems
                  .filter((item) => item.trim())
                  .slice(0, compact ? 2 : 4)
                  .map((item, idx) => (
                    <div key={idx} className={`flex items-start gap-2.5 ${compact ? 'py-1.5' : 'py-3'}`}>
                      <span
                        className={`${compact ? 'text-[10px]' : 'text-sm'} font-black tabular-nums shrink-0`}
                        style={{ color: brand.accentColor }}
                      >
                        {toPersianDigits(`۰${idx + 1}`)}
                      </span>
                      <span className={`${compact ? 'text-[9px] leading-snug' : 'text-[13px] leading-[1.6]'} font-medium text-white/95`}>
                        {item}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
            <div className={`pt-2 border-t border-white/15 flex items-center justify-between ${compact ? 'text-[8px]' : 'text-[10px]'} text-white/70`}>
              <span className="truncate">{story.source || brand.mediaName}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
