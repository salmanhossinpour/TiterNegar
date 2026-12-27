import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Search, X } from 'lucide-react';
import {
  FONTBAZ_CATEGORIES,
  FONTBAZ_FONTS,
  type FontBazEntry,
} from '../data/fontbazFonts';
import { ensureFontLoaded, getFontCssFamily, isFontLoaded } from '../utils/fontLoader';
import { toPersianDigits } from '../utils/newsLogic';

interface FontTileProps {
  font: FontBazEntry;
  selected: boolean;
  onSelect: (fontId: string) => void;
}

const FontTile: React.FC<FontTileProps> = ({ font, selected, onSelect }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [loaded, setLoaded] = useState(() => isFontLoaded(font.id));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (loaded || failed) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      ensureFontLoaded(font.id).then((ok) => {
        if (ok) setLoaded(true);
        else setFailed(true);
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          ensureFontLoaded(font.id).then((ok) => {
            if (ok) setLoaded(true);
            else setFailed(true);
          });
        }
      },
      { rootMargin: '120px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [font.id, loaded, failed]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onSelect(font.id)}
      className={`text-right rounded-xl border p-3 transition-colors cursor-pointer flex flex-col gap-1.5 min-h-[78px] ${
        selected
          ? 'border-[#111318] bg-neutral-50 ring-1 ring-[#111318]/15'
          : 'border-neutral-200 bg-white hover:border-neutral-400'
      }`}
    >
      <div className="flex items-center justify-between gap-2 w-full">
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="text-xs font-extrabold text-[#111318] truncate">
            {font.nameFa}
          </span>
          <span className="text-[10px] text-[#5B6270] shrink-0">
            {font.category}
          </span>
        </div>
        {selected ? (
          <Check className="w-4 h-4 text-[#C81E2B] shrink-0" aria-hidden="true" />
        ) : !loaded && !failed ? (
          <Loader2 className="w-3 h-3 text-neutral-300 animate-spin shrink-0" aria-hidden="true" />
        ) : null}
      </div>

      <div
        className="text-[15px] leading-snug text-[#111318] truncate w-full"
        style={{
          fontFamily: loaded ? getFontCssFamily(font.id) : undefined,
        }}
      >
        تیتر امروز رسانه
      </div>

      <div className="text-[10px] text-[#6B7280] truncate w-full" dir="ltr">
        {font.nameEn}
      </div>
    </button>
  );
};

interface FontPickerProps {
  value: string;
  onChange: (fontId: string) => void;
}

export const FontPicker: React.FC<FontPickerProps> = ({ value, onChange }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('همه');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FONTBAZ_FONTS.filter((f) => {
      if (category !== 'همه' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.nameFa.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const activeFont = FONTBAZ_FONTS.find((f) => f.id === value) ?? FONTBAZ_FONTS[0];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-sm font-bold text-[#111318]">
            فونت فارسی قالب‌ها ({toPersianDigits(FONTBAZ_FONTS.length)} فونت فونت‌باز)
          </span>
          <p className="text-[11px] text-[#5B6270] mt-0.5">
            فونت فعال: <strong className="text-[#111318]">{activeFont.nameFa}</strong> — روی پیش‌نمایش و فایل خروجی PNG اعمال می‌شود.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-[#5B6270] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجو بین ۸۳ فونت فارسی (مثلاً: شبنم، آراد، استعداد، تیتر...)"
          aria-label="جستجوی فونت فارسی"
          className="w-full h-11 rounded-xl border border-neutral-300 pr-9 pl-9 text-xs sm:text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="پاک کردن جستجو"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6270] hover:bg-neutral-100 absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {['همه', ...FONTBAZ_CATEGORIES].map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`h-9 px-3 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#111318] text-white border-[#111318]'
                  : 'bg-white text-[#5B6270] border-neutral-200 hover:border-neutral-400'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Lazy-loaded Font Grid */}
      <div
        className="max-h-[340px] overflow-y-auto rounded-xl border border-neutral-200 bg-neutral-50/60 p-2.5"
        role="listbox"
        aria-label="لیست فونت‌های فارسی"
      >
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#5B6270]">
            فونتی با این عبارت پیدا نشد.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filtered.map((font) => (
              <FontTile
                key={font.id}
                font={font}
                selected={font.id === value}
                onSelect={(id) => {
                  void ensureFontLoaded(id);
                  onChange(id);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
