import React from 'react';
import { Type } from 'lucide-react';
import {
  DEFAULT_FONT_ID,
  FONTBAZ_CATEGORIES,
  FONTBAZ_FONTS,
} from '../data/fontbazFonts';
import { ensureFontLoaded } from '../utils/fontLoader';
import { toPersianDigits } from '../utils/newsLogic';

interface FontQuickSelectProps {
  id: string;
  value?: string;
  onChange: (fontId: string) => void;
}

export const FontQuickSelect: React.FC<FontQuickSelectProps> = ({
  id,
  value,
  onChange,
}) => {
  const activeId = value || DEFAULT_FONT_ID;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-neutral-100">
      <label
        htmlFor={id}
        className="text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 whitespace-nowrap"
      >
        <Type className="w-3.5 h-3.5 text-[#5B6270]" aria-hidden="true" />
        فونت قالب ({toPersianDigits(FONTBAZ_FONTS.length)} فونت فونت‌باز)
      </label>
      <select
        id={id}
        value={activeId}
        onChange={(e) => {
          const next = e.target.value;
          void ensureFontLoaded(next);
          onChange(next);
        }}
        className="h-10 sm:w-64 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-[#111318] focus:border-[#111318] focus:outline-none cursor-pointer"
      >
        {FONTBAZ_CATEGORIES.map((cat) => (
          <optgroup key={cat} label={cat}>
            {FONTBAZ_FONTS.filter((f) => f.category === cat).map((f) => (
              <option key={f.id} value={f.id}>
                {f.nameFa} ({f.nameEn})
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
};
