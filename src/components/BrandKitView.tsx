import React, { useRef, useState } from 'react';
import { Check, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { BrandKit, CarouselDeck, MediaLogoPosition, StoryDraft } from '../types';
import { BRAND_COLOR_PRESETS } from '../data/presets';
import { getMediaMonogram } from '../utils/newsLogic';
import { compressImageFile } from '../utils/imageCompress';
import { StoryCanvas } from './StoryCanvas';
import { CarouselCanvas } from './CarouselCanvas';
import { FontPicker } from './FontPicker';
import { DEFAULT_FONT_ID } from '../data/fontbazFonts';

interface BrandKitViewProps {
  brand: BrandKit;
  storySample: StoryDraft;
  carouselSample: CarouselDeck;
  onChange: (next: BrandKit) => void;
  onSaveExplicit: () => void;
  onReset: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onNotify: (msg: string) => void;
}

export const BrandKitView: React.FC<BrandKitViewProps> = ({
  brand,
  storySample,
  carouselSample,
  onChange,
  onSaveExplicit,
  onReset,
  onExportBackup,
  onImportBackup,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [savingLogo, setSavingLogo] = useState(false);

  const update = <K extends keyof BrandKit>(key: K, value: BrandKit[K]) => {
    onChange({ ...brand, [key]: value });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('لطفاً فایل لوگو با فرمت تصویر (PNG یا JPG یا SVG) انتخاب کنید.');
      return;
    }
    setSavingLogo(true);
    try {
      const compressed = await compressImageFile(file, {
        maxSide: 320,
        quality: 0.9,
        preserveTransparency: true,
      });
      update('logoDataUrl', compressed);
      onNotify('لوگوی رسانه بهینه و در حافظه مرورگر ذخیره شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در ذخیره لوگو.');
    } finally {
      setSavingLogo(false);
      e.target.value = '';
    }
  };

  const handleBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onImportBackup(file);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] gap-6 items-start">
      {/* Brand Kit Editor */}
      <section className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 md:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <h1 className="text-xl font-black text-[#111318]">برند کیت رسانه</h1>
            <p className="text-xs md:text-sm text-[#5B6270] mt-1">
              تمام تغییرات برند کیت به‌صورت خودکار در حافظه مرورگر ذخیره می‌شوند و روی همه قالب‌ها اعمال می‌گردند
            </p>
          </div>
          <button
            type="button"
            onClick={onSaveExplicit}
            className="h-11 px-4 rounded-xl bg-[#111318] hover:bg-black text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            ذخیره در مرورگر
          </button>
        </div>

        {/* Logo Upload */}
        <div className="space-y-3">
          <span className="text-sm font-bold text-[#111318]">لوگوی رسانه</span>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div
              className="w-20 h-20 rounded-2xl border border-neutral-200 overflow-hidden flex items-center justify-center shrink-0 text-2xl font-black text-white"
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
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingLogo}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-11 px-4 rounded-xl bg-[#111318] hover:bg-black disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  {savingLogo ? 'در حال ذخیره‌سازی...' : 'بارگذاری فایل لوگو'}
                </button>
                {brand.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      update('logoDataUrl', null);
                      onNotify('لوگو حذف شد و نشان حرفی نمایش داده می‌شود.');
                    }}
                    className="h-11 px-3.5 rounded-xl border border-neutral-300 text-red-600 hover:bg-red-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    حذف لوگو
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#5B6270] leading-relaxed">
                لوگو برای نگهداری مطمئن در حافظه محلی مرورگر به‌صورت خودکار بهینه‌سازی می‌شود تا با بستن یا رفرش صفحه از بین نرود.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </div>
          </div>
        </div>

        {/* Media Identity Fields */}
        <div
          data-tour="brand-identity"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-200"
        >
          <div className="space-y-1.5">
            <label htmlFor="brand-name" className="block text-xs font-bold text-[#111318]">
              نام رسانه
            </label>
            <input
              id="brand-name"
              type="text"
              value={brand.mediaName}
              onChange={(e) => update('mediaName', e.target.value)}
              placeholder="مثلاً: روزنامه امروز"
              className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="brand-handle" className="block text-xs font-bold text-[#111318]">
              آیدی شبکه‌های اجتماعی
            </label>
            <input
              id="brand-handle"
              type="text"
              dir="ltr"
              value={brand.handle}
              onChange={(e) => update('handle', e.target.value)}
              placeholder="@yourmedia"
              className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-left text-[#111318] focus:border-[#111318] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="brand-website" className="block text-xs font-bold text-[#111318]">
              آدرس وب‌سایت
            </label>
            <input
              id="brand-website"
              type="text"
              dir="ltr"
              value={brand.website}
              onChange={(e) => update('website', e.target.value)}
              placeholder="example.ir"
              className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-left text-[#111318] focus:border-[#111318] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="brand-tagline" className="block text-xs font-bold text-[#111318]">
              شعار یا معرفی کوتاه رسانه
            </label>
            <input
              id="brand-tagline"
              type="text"
              value={brand.tagline}
              onChange={(e) => update('tagline', e.target.value)}
              placeholder="تحلیل دقیق و خبر موثق"
              className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
            />
          </div>
        </div>

        {/* Accent Color */}
        <div className="space-y-3 pt-4 border-t border-neutral-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#111318]">رنگ شاخص رسانه</span>
            <label className="inline-flex items-center gap-2 text-xs text-[#5B6270] cursor-pointer">
              <span>انتخاب دقیق:</span>
              <input
                type="color"
                aria-label="انتخاب رنگ دلخواه برند"
                value={brand.accentColor}
                onChange={(e) => update('accentColor', e.target.value)}
                className="w-8 h-8 rounded cursor-pointer border border-neutral-200"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {BRAND_COLOR_PRESETS.map((preset) => {
              const selected = brand.accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => update('accentColor', preset.hex)}
                  className={`h-11 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'border-[#111318] bg-neutral-50 text-[#111318]'
                      : 'border-neutral-200 bg-white text-[#5B6270] hover:border-neutral-400'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-sm shrink-0"
                    style={{ backgroundColor: preset.hex }}
                    aria-hidden="true"
                  />
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* FontBaz Persian Fonts Selector */}
        <div className="pt-4 border-t border-neutral-200">
          <FontPicker
            value={brand.fontFamily || DEFAULT_FONT_ID}
            onChange={(fontId) => update('fontFamily', fontId)}
          />
        </div>

        {/* Logo Placement & Visibility */}
        <div className="space-y-4 pt-4 border-t border-neutral-200">
          <span className="text-sm font-bold text-[#111318]">چیدمان و نمایش هویت بصری</span>

          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl w-fit">
            {(
              [
                { id: 'top-right', label: 'بالا راست' },
                { id: 'top-left', label: 'بالا چپ' },
              ] as Array<{ id: MediaLogoPosition; label: string }>
            ).map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => update('logoPosition', pos.id)}
                className={`h-10 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  brand.logoPosition === pos.id
                    ? 'bg-white text-[#111318] shadow-sm'
                    : 'text-[#5B6270]'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-2.5 h-12 px-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-neutral-50">
              <input
                type="checkbox"
                checked={brand.showLogo}
                onChange={(e) => update('showLogo', e.target.checked)}
                className="w-4 h-4 accent-[#111318]"
              />
              <span className="text-xs font-bold text-[#111318]">نمایش لوگو</span>
            </label>
            <label className="flex items-center gap-2.5 h-12 px-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-neutral-50">
              <input
                type="checkbox"
                checked={brand.showHandle}
                onChange={(e) => update('showHandle', e.target.checked)}
                className="w-4 h-4 accent-[#111318]"
              />
              <span className="text-xs font-bold text-[#111318]">نمایش آیدی</span>
            </label>
            <label className="flex items-center gap-2.5 h-12 px-3.5 rounded-xl border border-neutral-200 cursor-pointer hover:bg-neutral-50">
              <input
                type="checkbox"
                checked={brand.showDate}
                onChange={(e) => update('showDate', e.target.checked)}
                className="w-4 h-4 accent-[#111318]"
              />
              <span className="text-xs font-bold text-[#111318]">نمایش تاریخ</span>
            </label>
          </div>
        </div>

        {/* Local Storage Backup & Transfer */}
        <div data-tour="brand-backup" className="space-y-3 pt-4 border-t border-neutral-200">
          <div>
            <span className="text-sm font-bold text-[#111318]">پشتیبان‌گیری از داده‌های محلی</span>
            <p className="text-[11px] text-[#5B6270] mt-0.5">
              برند کیت و پیش‌نویس‌های استوری و کاروسل همگی روی همین دستگاه ذخیره هستند. می‌توانید فایل بکاپ بگیرید و در گوشی یا سیستم دیگری بازیابی کنید.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExportBackup}
              className="h-10 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              دانلود فایل بکاپ
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="h-10 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              بازیابی از بکاپ
            </button>
            <button
              type="button"
              onClick={onReset}
              className="h-10 px-3.5 rounded-xl text-xs font-semibold text-[#5B6270] hover:text-red-600 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              بازگردانی پیش‌فرض
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleBackupFile}
              className="sr-only"
            />
          </div>
        </div>
      </section>

      {/* Live Brand Previews */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="text-sm font-extrabold text-[#111318]">
          پیش‌نمایش زنده روی قالب‌ها
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <StoryCanvas story={storySample} brand={brand} compact />
            <div className="text-[11px] font-semibold text-[#5B6270] text-center">استوری</div>
          </div>
          <div className="space-y-1.5">
            <CarouselCanvas
              slide={carouselSample.slides[0]}
              index={0}
              total={carouselSample.slides.length}
              themeId={carouselSample.themeId}
              aspect={carouselSample.aspect}
              brand={brand}
              compact
            />
            <div className="text-[11px] font-semibold text-[#5B6270] text-center">کاروسل</div>
          </div>
        </div>
      </aside>
    </div>
  );
};
