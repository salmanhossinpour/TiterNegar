import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Copy,
  Download,
  ImagePlus,
  PenLine,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AICarouselResult,
  BrandKit,
  CarouselAspect,
  CarouselDeck,
  CarouselLayout,
  CarouselSlide,
  CarouselThemeId,
  SavedCarouselDraft,
} from '../types';
import { CAROUSEL_THEMES, EDITORIAL_PHOTOS } from '../data/presets';
import { CarouselCanvas } from './CarouselCanvas';
import { FontQuickSelect } from './FontQuickSelect';
import { WebImageSearch } from './WebImageSearch';
import { compressImageFile } from '../utils/imageCompress';
import {
  addCarouselSlide,
  deleteCarouselSlide,
  duplicateCarouselSlide,
  moveCarouselSlide,
  toPersianDigits,
} from '../utils/newsLogic';

type CarouselMobileMode = 'edit' | 'preview';
type CarouselMobileSection = 'edit' | 'slides' | 'style' | 'export';

interface CarouselStudioProps {
  deck: CarouselDeck;
  brand: BrandKit;
  savedDrafts: SavedCarouselDraft[];
  onChange: (next: CarouselDeck) => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedCarouselDraft) => void;
  onDeleteDraft: (id: string) => void;
  onOpenAI: () => void;
  onExportCurrent: (slideIndex: number) => void;
  onExportAll: () => void;
  exporting: boolean;
  onNotify: (msg: string) => void;
  onFontChange?: (fontId: string) => void;
}

const LAYOUT_LABELS: Array<{ id: CarouselLayout; label: string }> = [
  { id: 'cover', label: 'کاور اصلی' },
  { id: 'body', label: 'محتوای خبری' },
  { id: 'stat', label: 'عدد و آمار' },
  { id: 'quote', label: 'نقل قول' },
  { id: 'cta', label: 'اسلاید پایانی' },
];

export const CarouselStudio: React.FC<CarouselStudioProps> = ({
  deck,
  brand,
  savedDrafts,
  onChange,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onOpenAI,
  onExportCurrent,
  onExportAll,
  exporting,
  onNotify,
  onFontChange,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileMode, setMobileMode] = useState<CarouselMobileMode>('preview');
  const [mobileSection, setMobileSection] = useState<CarouselMobileSection>('edit');
  const touchStartX = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, deck.slides.length - 1));
  const currentSlide = deck.slides[safeIndex];

  const updateSlide = <K extends keyof CarouselSlide>(key: K, value: CarouselSlide[K]) => {
    const nextSlides = deck.slides.map((s, idx) => (idx === safeIndex ? { ...s, [key]: value } : s));
    onChange({ ...deck, slides: nextSlides });
  };

  const handleAddSlide = () => {
    if (deck.slides.length >= 10) {
      onNotify('حداکثر ۱۰ اسلاید برای هر کاروسل مجاز است.');
      return;
    }
    const newSlide: CarouselSlide = {
      id: `slide-${Date.now()}`,
      layout: 'body',
      kicker: 'نکته بعدی',
      headline: 'تیتر اسلاید جدید',
      body: 'توضیح کوتاه و دقیق درباره این بخش از خبر را اینجا بنویسید تا مخاطب به‌راحتی با روایت همراه شود.',
      statValue: '',
      statLabel: '',
      imageUrl: '',
    };
    const nextSlides = addCarouselSlide(deck.slides, newSlide);
    onChange({ ...deck, slides: nextSlides });
    setActiveIndex(nextSlides.length - 1);
  };

  const handleDuplicate = () => {
    if (deck.slides.length >= 10) {
      onNotify('حداکثر ۱۰ اسلاید برای هر کاروسل مجاز است.');
      return;
    }
    const cloneId = `slide-${Date.now()}`;
    const nextSlides = duplicateCarouselSlide(deck.slides, currentSlide.id, cloneId);
    onChange({ ...deck, slides: nextSlides });
    setActiveIndex(safeIndex + 1);
  };

  const handleMove = (direction: 'prev' | 'next') => {
    const nextSlides = moveCarouselSlide(deck.slides, currentSlide.id, direction);
    onChange({ ...deck, slides: nextSlides });
    const newIdx = nextSlides.findIndex((s) => s.id === currentSlide.id);
    if (newIdx !== -1) setActiveIndex(newIdx);
  };

  const handleDelete = () => {
    if (deck.slides.length <= 1) {
      onNotify('هر کاروسل باید حداقل یک اسلاید داشته باشد.');
      return;
    }
    const nextSlides = deleteCarouselSlide(deck.slides, currentSlide.id);
    onChange({ ...deck, slides: nextSlides });
    setActiveIndex(Math.max(0, safeIndex - 1));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageFile(file, {
        maxSide: 1080,
        quality: 0.82,
        preserveTransparency: false,
      });
      updateSlide('imageUrl', compressed);
      onNotify('تصویر این اسلاید جایگزین و ذخیره شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در بارگذاری تصویر.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(deck.caption);
      onNotify('کپشن پست کاروسل کپی شد.');
    } catch {
      onNotify('کپی کپشن انجام نشد.');
    }
  };

  // RTL swipe handling: swipe right -> next slide, swipe left -> prev slide
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0 && safeIndex < deck.slides.length - 1) {
      setActiveIndex(safeIndex + 1);
    } else if (delta < 0 && safeIndex > 0) {
      setActiveIndex(safeIndex - 1);
    }
  };

  const showSection = (sec: CarouselMobileSection) =>
    mobileSection === sec ? 'block' : 'hidden lg:block';

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Clean 2-tab mobile switcher */}
      <div className="flex lg:hidden items-center gap-1 p-1 bg-neutral-200/80 rounded-xl">
        <button
          type="button"
          onClick={() => setMobileMode('preview')}
          className={`flex-1 h-11 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            mobileMode === 'preview' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#5B6270]'
          }`}
        >
          پیش‌نمایش ({toPersianDigits(safeIndex + 1)}/{toPersianDigits(deck.slides.length)})
        </button>
        <button
          type="button"
          onClick={() => setMobileMode('edit')}
          className={`flex-1 h-11 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
            mobileMode === 'edit' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#5B6270]'
          }`}
        >
          ویرایش اسلایدها
        </button>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_410px] xl:grid-cols-[minmax(0,1fr)_450px] gap-6 items-start">
        {/* Editor panel */}
        <section
          aria-label="ویرایشگر پست کاروسل"
          className={`${mobileMode === 'edit' ? 'block' : 'hidden'} lg:block bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 md:p-6 space-y-5 lg:space-y-6`}
        >
          {/* Mobile AI + Section tabs inside Edit mode */}
          <div className="lg:hidden space-y-3">
            <button
              type="button"
              onClick={onOpenAI}
              className="w-full h-11 rounded-xl bg-[#C81E2B] hover:bg-[#A91823] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PenLine className="w-4 h-4" aria-hidden="true" />
              ساخت کاروسل با هوش مصنوعی
            </button>
            <div
              role="tablist"
              aria-label="بخش‌های ویرایش کاروسل"
              className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto no-scrollbar"
            >
              {(
                [
                  { id: 'edit', label: 'متن اسلاید' },
                  { id: 'slides', label: `اسلاید (${toPersianDigits(deck.slides.length)})` },
                  { id: 'style', label: 'قالب' },
                  { id: 'export', label: 'کپشن و ذخیره' },
                ] as Array<{ id: CarouselMobileSection; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={mobileSection === tab.id}
                  onClick={() => setMobileSection(tab.id)}
                  className={`flex-1 min-w-[70px] h-10 px-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer tabular-nums ${
                    mobileSection === tab.id
                      ? 'bg-white text-[#111318] shadow-sm'
                      : 'text-[#5B6270]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop Title & AI button */}
          <div className="hidden lg:flex items-center justify-between gap-3 pb-4 border-b border-neutral-200">
            <div>
              <h1 className="text-xl font-black text-[#111318]">پست‌ساز کاروسل</h1>
              <p className="text-xs text-[#5B6270] mt-0.5 tabular-nums">
                {toPersianDigits(deck.slides.length)} اسلاید · نسبت {deck.aspect === '4:5' ? '۴:۵ عمودی' : '۱:۱ مربعی'} · ذخیره خودکار در مرورگر
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAI}
                className="h-11 px-4 rounded-xl bg-[#C81E2B] hover:bg-[#A91823] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PenLine className="w-4 h-4" aria-hidden="true" />
                ساخت کاروسل با هوش مصنوعی
              </button>
              <button
                type="button"
                onClick={onSaveDraft}
                aria-label="ذخیره پیش‌نویس کاروسل"
                title="ذخیره کاروسل در دستگاه"
                className="h-11 w-11 rounded-xl border border-neutral-200 text-[#111318] hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Theme + Aspect bar */}
          <div className={`${showSection('style')} space-y-4`}>
            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#111318]">قالب بصری کاروسل</span>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {CAROUSEL_THEMES.map((theme) => {
                  const active = deck.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onChange({ ...deck, themeId: theme.id as CarouselThemeId })}
                      className={`h-11 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#111318] bg-[#111318] text-white'
                          : 'border-neutral-200 bg-white text-[#374151] hover:border-neutral-400'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-black/20 shrink-0"
                        style={{ backgroundColor: theme.bg }}
                        aria-hidden="true"
                      />
                      {theme.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-bold text-[#111318]">نسبت تصویر اسلایدها</span>
              <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl">
                {(['4:5', '1:1'] as CarouselAspect[]).map((asp) => (
                  <button
                    key={asp}
                    type="button"
                    onClick={() => onChange({ ...deck, aspect: asp })}
                    className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      deck.aspect === asp ? 'bg-white text-[#111318] shadow-sm' : 'text-[#5B6270]'
                    }`}
                  >
                    {asp === '4:5' ? '۴:۵ عمودی' : '۱:۱ مربعی'}
                  </button>
                ))}
              </div>
            </div>
            {onFontChange && (
              <FontQuickSelect
                id="carousel-font-select"
                value={brand.fontFamily}
                onChange={onFontChange}
              />
            )}
          </div>

          {/* Slide Strip */}
          <div className={`${showSection('slides')} space-y-3 lg:pt-4 lg:border-t lg:border-neutral-200`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#111318]">مدیریت اسلایدها</span>
              <button
                type="button"
                onClick={handleAddSlide}
                className="h-10 px-3 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[#111318] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                افزودن اسلاید
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {deck.slides.map((s, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setMobileSection('edit');
                    }}
                    className={`min-w-[88px] h-14 px-3 rounded-xl border text-right transition-colors shrink-0 cursor-pointer flex flex-col justify-center ${
                      selected
                        ? 'border-[#C81E2B] bg-[#C81E2B]/5 text-[#111318]'
                        : 'border-neutral-200 bg-white text-[#5B6270] hover:border-neutral-400'
                    }`}
                  >
                    <span className="text-[11px] font-black tabular-nums">
                      اسلاید {toPersianDigits(idx + 1)}
                    </span>
                    <span className="text-[10px] truncate max-w-[90px]">{s.kicker || 'بدون عنوان'}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMove('prev')}
                  disabled={safeIndex === 0}
                  aria-label="جابه‌جایی اسلاید به قبل"
                  className="h-10 px-3 rounded-lg border border-neutral-200 text-xs font-semibold text-[#111318] disabled:opacity-40 hover:bg-neutral-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  جلوتر
                </button>
                <button
                  type="button"
                  onClick={() => handleMove('next')}
                  disabled={safeIndex === deck.slides.length - 1}
                  aria-label="جابه‌جایی اسلاید به بعد"
                  className="h-10 px-3 rounded-lg border border-neutral-200 text-xs font-semibold text-[#111318] disabled:opacity-40 hover:bg-neutral-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  عقب‌تر
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDuplicate}
                  className="h-10 px-3 rounded-lg border border-neutral-200 text-xs font-semibold text-[#111318] hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                >
                  کپی اسلاید
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  aria-label="حذف اسلاید فعلی"
                  className="h-10 w-10 rounded-lg border border-neutral-200 text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Slide text editor */}
          <div className={`${showSection('edit')} space-y-4 lg:pt-4 lg:border-t lg:border-neutral-200`}>
            <div className="flex lg:hidden items-center justify-between gap-2 pb-2 border-b border-neutral-100">
              <button
                type="button"
                onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="h-9 px-3 rounded-lg border border-neutral-200 text-xs font-bold text-[#111318] disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                اسلاید قبل
              </button>
              <span className="text-xs font-black text-[#111318] tabular-nums">
                اسلاید {toPersianDigits(safeIndex + 1)} / {toPersianDigits(deck.slides.length)}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex(Math.min(deck.slides.length - 1, safeIndex + 1))}
                disabled={safeIndex === deck.slides.length - 1}
                className="h-9 px-3 rounded-lg border border-neutral-200 text-xs font-bold text-[#111318] disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
              >
                اسلاید بعد
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="space-y-1.5">
                <label htmlFor="slide-layout" className="block text-xs font-bold text-[#111318]">
                  چیدمان اسلاید {toPersianDigits(safeIndex + 1)}
                </label>
                <select
                  id="slide-layout"
                  value={currentSlide.layout}
                  onChange={(e) => updateSlide('layout', e.target.value as CarouselLayout)}
                  className="w-full h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                >
                  {LAYOUT_LABELS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="slide-kicker" className="block text-xs font-bold text-[#111318]">
                  روتیتر اسلاید
                </label>
                <input
                  id="slide-kicker"
                  type="text"
                  value={currentSlide.kicker}
                  onChange={(e) => updateSlide('kicker', e.target.value)}
                  className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                />
              </div>
            </div>

            {currentSlide.layout === 'stat' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="slide-stat-val" className="block text-xs font-bold text-[#111318]">
                    مقدار عددی
                  </label>
                  <input
                    id="slide-stat-val"
                    type="text"
                    value={currentSlide.statValue}
                    onChange={(e) => updateSlide('statValue', e.target.value)}
                    placeholder="مثلاً: ۳۲٪"
                    className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm font-bold text-[#111318] focus:border-[#111318] focus:outline-none tabular-nums"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="slide-stat-label" className="block text-xs font-bold text-[#111318]">
                    توضیح آمار
                  </label>
                  <input
                    id="slide-stat-label"
                    type="text"
                    value={currentSlide.statLabel}
                    onChange={(e) => updateSlide('statLabel', e.target.value)}
                    className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="slide-headline" className="block text-xs font-bold text-[#111318]">
                {currentSlide.layout === 'quote' ? 'متن نقل قول' : 'تیتر اسلاید'}
              </label>
              <textarea
                id="slide-headline"
                rows={2}
                value={currentSlide.headline}
                onChange={(e) => updateSlide('headline', e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm leading-7 text-[#111318] focus:border-[#111318] focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="slide-body" className="block text-xs font-bold text-[#111318]">
                {currentSlide.layout === 'quote' ? 'نام و عنوان گوینده' : 'متن اسلاید'}
              </label>
              <textarea
                id="slide-body"
                rows={3}
                value={currentSlide.body}
                onChange={(e) => updateSlide('body', e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm leading-7 text-[#111318] focus:border-[#111318] focus:outline-none resize-none"
              />
            </div>

            {(currentSlide.layout === 'cover' || currentSlide.layout === 'body') && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111318]">تصویر این اسلاید</span>
                  <div className="flex items-center gap-2">
                    {currentSlide.imageUrl && (
                      <button
                        type="button"
                        onClick={() => updateSlide('imageUrl', '')}
                        className="text-xs text-[#5B6270] hover:text-red-600 cursor-pointer"
                      >
                        حذف تصویر
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-9 px-3 rounded-lg border border-neutral-300 text-xs font-bold text-[#111318] hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      آپلود
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {EDITORIAL_PHOTOS.map((photo) => {
                    const selected = currentSlide.imageUrl === photo.url;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => updateSlide('imageUrl', photo.url)}
                        aria-label={`انتخاب تصویر ${photo.label}`}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          selected ? 'border-[#C81E2B]' : 'border-transparent hover:border-neutral-300'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt={photo.label}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                    );
                  })}
                </div>
                <WebImageSearch
                  defaultQuery={currentSlide.kicker || currentSlide.headline}
                  selectedUrl={currentSlide.imageUrl}
                  onSelect={(url) => {
                    updateSlide('imageUrl', url);
                    onNotify('تصویر انتخاب‌شده از وب روی این اسلاید اعمال شد.');
                  }}
                  compact
                />
              </div>
            )}
          </div>

          {/* Caption, Drafts & Export */}
          <div className={`${showSection('export')} space-y-4 lg:pt-4 lg:border-t lg:border-neutral-200`}>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="carousel-caption" className="text-xs font-bold text-[#111318]">
                  کپشن پست اینستاگرام
                </label>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="text-xs font-semibold text-[#111318] hover:text-[#C81E2B] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  کپی کپشن
                </button>
              </div>
              <textarea
                id="carousel-caption"
                rows={3}
                value={deck.caption}
                onChange={(e) => onChange({ ...deck, caption: e.target.value })}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm leading-6 text-[#111318] focus:border-[#111318] focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#111318]">
                  کاروسل‌های ذخیره‌شده ({toPersianDigits(savedDrafts.length)})
                </span>
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="h-9 px-3 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[#111318] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  ذخیره کاروسل فعلی
                </button>
              </div>
              {savedDrafts.length > 0 && (
                <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl overflow-hidden">
                  {savedDrafts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white hover:bg-neutral-50"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onLoadDraft(item);
                          setActiveIndex(0);
                          setMobileMode('preview');
                        }}
                        className="flex-1 min-w-0 text-right cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#111318] truncate">
                          {item.deck.title}
                        </div>
                        <div className="text-[11px] text-[#5B6270] tabular-nums">
                          {toPersianDigits(item.deck.slides.length)} اسلاید · {item.savedAt}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(item.id)}
                        aria-label={`حذف کاروسل ${item.deck.title}`}
                        className="w-9 h-9 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onExportAll}
                disabled={exporting}
                className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-[#111318] hover:bg-black disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {exporting ? 'در حال خروجی...' : `دانلود همه (${toPersianDigits(deck.slides.length)} اسلاید)`}
              </button>
              <button
                type="button"
                onClick={() => onExportCurrent(safeIndex)}
                disabled={exporting}
                className="h-11 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-[#111318] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                دانلود همین اسلاید
              </button>
            </div>
          </div>
        </section>

        {/* Full Crisp Live Slide Preview (touch-swipeable on mobile!) */}
        <aside
          aria-label="پیش‌نمایش زنده اسلاید کاروسل"
          className={`${mobileMode === 'preview' ? 'flex' : 'hidden'} lg:flex flex-col items-center lg:sticky lg:top-24`}
        >
          <div className="w-full max-w-[360px] lg:max-w-full space-y-3.5">
            <div
              data-tour="carousel-preview"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <CarouselCanvas
                slide={currentSlide}
                index={safeIndex}
                total={deck.slides.length}
                themeId={deck.themeId}
                aspect={deck.aspect}
                brand={brand}
              />
            </div>

            {/* Slide Navigation & Dots */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="h-10 px-3.5 rounded-xl bg-white border border-neutral-200 text-xs font-bold text-[#111318] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                قبلی
              </button>
              <div className="flex items-center gap-1.5" aria-label="نشانگر اسلایدها">
                {deck.slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`رفتن به اسلاید ${idx + 1}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex ? 'w-5 bg-[#C81E2B]' : 'w-2 bg-neutral-300'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(Math.min(deck.slides.length - 1, safeIndex + 1))}
                disabled={safeIndex === deck.slides.length - 1}
                className="h-10 px-3.5 rounded-xl bg-white border border-neutral-200 text-xs font-bold text-[#111318] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                بعدی
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile inline theme switcher + direct download */}
            <div className="lg:hidden space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {CAROUSEL_THEMES.map((theme) => {
                  const active = deck.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onChange({ ...deck, themeId: theme.id as CarouselThemeId })}
                      className={`h-9 px-3 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#111318] text-white border-[#111318]'
                          : 'bg-white text-[#374151] border-neutral-200'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-black/20"
                        style={{ backgroundColor: theme.bg }}
                        aria-hidden="true"
                      />
                      {theme.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportAll}
                  disabled={exporting}
                  className="h-11 rounded-xl bg-[#111318] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {exporting ? 'در حال ساخت...' : `دانلود همه (${toPersianDigits(deck.slides.length)})`}
                </button>
                <button
                  type="button"
                  onClick={onOpenAI}
                  className="h-11 rounded-xl bg-[#C81E2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PenLine className="w-4 h-4" aria-hidden="true" />
                  ساخت هوشمند
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export function applyAICarouselToDeck(current: CarouselDeck, result: AICarouselResult): CarouselDeck {
  const aiImages = Array.isArray(result.imageUrls) ? result.imageUrls.filter(Boolean) : [];
  const newSlides: CarouselSlide[] = result.slides.map((s, idx) => ({
    id: `ai-slide-${Date.now()}-${idx}`,
    layout: s.layout,
    kicker: s.kicker || result.kicker || 'تحلیل',
    headline: s.headline,
    body: s.body,
    statValue: s.statValue || '',
    statLabel: s.statLabel || '',
    imageUrl:
      idx === 0
        ? aiImages[0] || EDITORIAL_PHOTOS[2].url
        : idx === 1
          ? aiImages[1] || aiImages[0] || EDITORIAL_PHOTOS[3].url
          : '',
  }));

  return {
    ...current,
    title: newSlides[0]?.headline || current.title,
    caption: result.caption || current.caption,
    slides: newSlides.length > 0 ? newSlides : current.slides,
  };
}
