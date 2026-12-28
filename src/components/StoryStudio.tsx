import React, { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Copy,
  Download,
  ImagePlus,
  PenLine,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  AIStoryResult,
  BrandKit,
  SavedStoryDraft,
  StoryDraft,
  StoryTemplateId,
} from '../types';
import { EDITORIAL_PHOTOS, STORY_TEMPLATES } from '../data/presets';
import { StoryCanvas } from './StoryCanvas';
import { FontQuickSelect } from './FontQuickSelect';
import { WebImageSearch } from './WebImageSearch';
import { compressImageFile } from '../utils/imageCompress';
import { countWords, toPersianDigits } from '../utils/newsLogic';

type StoryMobileMode = 'edit' | 'preview';
type StoryMobileSection = 'text' | 'template' | 'photo' | 'drafts';

interface StoryStudioProps {
  story: StoryDraft;
  brand: BrandKit;
  savedDrafts: SavedStoryDraft[];
  onChange: (next: StoryDraft) => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedStoryDraft) => void;
  onDeleteDraft: (id: string) => void;
  onOpenAI: () => void;
  onExport: () => void;
  exporting: boolean;
  onReset: () => void;
  onNotify: (msg: string) => void;
  onFontChange?: (fontId: string) => void;
}

export const StoryStudio: React.FC<StoryStudioProps> = ({
  story,
  brand,
  savedDrafts,
  onChange,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onOpenAI,
  onExport,
  exporting,
  onReset,
  onNotify,
  onFontChange,
}) => {
  const [mobileMode, setMobileMode] = useState<StoryMobileMode>('preview');
  const [mobileSection, setMobileSection] = useState<StoryMobileSection>('text');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof StoryDraft>(key: K, value: StoryDraft[K]) => {
    onChange({ ...story, [key]: value });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('لطفاً یک فایل تصویری معتبر انتخاب کنید.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, {
        maxSide: 1080,
        quality: 0.82,
        preserveTransparency: false,
      });
      update('imageUrl', compressed);
      onNotify('تصویر فشرده و روی استوری اعمال شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در بارگذاری تصویر.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(`${story.headline}\n\n${story.caption || story.body}`);
      onNotify('متن همراه استوری کپی شد.');
    } catch {
      onNotify('کپی متن در این مرورگر انجام نشد.');
    }
  };

  const headlineWords = countWords(story.headline);
  const isListTemplate = story.templateId === 'digest' || story.templateId === 'timeline';
  const hasPhotoSlot = story.templateId !== 'quote' && !isListTemplate;
  const currentTemplate = STORY_TEMPLATES.find((t) => t.id === story.templateId);

  const showSection = (sec: StoryMobileSection) =>
    mobileSection === sec ? 'block' : 'hidden lg:block';

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Clean 2-tab mobile switcher: Preview vs Edit */}
      <div className="flex lg:hidden items-center gap-1 p-1 bg-neutral-200/80 rounded-xl">
        <button
          type="button"
          onClick={() => setMobileMode('preview')}
          className={`flex-1 h-11 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
            mobileMode === 'preview' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#5B6270]'
          }`}
        >
          پیش‌نمایش استوری
        </button>
        <button
          type="button"
          onClick={() => setMobileMode('edit')}
          className={`flex-1 h-11 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
            mobileMode === 'edit' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#5B6270]'
          }`}
        >
          ویرایش متن و عکس
        </button>
      </div>

      {/* Main two-column workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-6 items-start">
        {/* Editor Panel */}
        <section
          aria-label="تنظیمات استوری"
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
              نوشتن متن با هوش مصنوعی
            </button>
            <div
              role="tablist"
              aria-label="بخش‌های ویرایش استوری"
              className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto no-scrollbar"
            >
              {(
                [
                  { id: 'text', label: 'متن خبر' },
                  { id: 'template', label: 'قالب' },
                  ...(hasPhotoSlot ? [{ id: 'photo' as const, label: 'تصویر' }] : []),
                  { id: 'drafts', label: `ذخیره (${toPersianDigits(savedDrafts.length)})` },
                ] as Array<{ id: StoryMobileSection; label: string }>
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

          {/* Desktop Header & AI button */}
          <div className="hidden lg:flex items-center justify-between gap-3 pb-4 border-b border-neutral-200">
            <div>
              <h1 className="text-xl font-black text-[#111318]">ساخت استوری خبری</h1>
              <p className="text-xs text-[#5B6270] mt-0.5">
                قالب عمودی ۹:۱۶ · خروجی ۱۰۸۰×۱۹۲۰ پیکسل · ذخیره خودکار در مرورگر
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-tour="story-ai"
                onClick={onOpenAI}
                className="h-11 px-4 rounded-xl bg-[#C81E2B] hover:bg-[#A91823] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PenLine className="w-4 h-4" aria-hidden="true" />
                نوشتن متن با هوش مصنوعی
              </button>
              <button
                type="button"
                onClick={onSaveDraft}
                aria-label="ذخیره پیش‌نویس استوری"
                title="ذخیره پیش‌نویس در دستگاه"
                className="h-11 w-11 rounded-xl border border-neutral-200 text-[#111318] hover:bg-neutral-100 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onReset}
                aria-label="بازگردانی استوری پیش‌فرض"
                title="بازگردانی نمونه پیش‌فرض"
                className="h-11 w-11 rounded-xl border border-neutral-200 text-[#5B6270] hover:bg-neutral-100 hover:text-[#111318] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Template picker */}
          <div className={`${showSection('template')} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#111318]">انتخاب قالب استوری</span>
              <span className="text-xs text-[#5B6270] truncate">{currentTemplate?.subtitle}</span>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              {STORY_TEMPLATES.map((tpl) => {
                const active = story.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => update('templateId', tpl.id as StoryTemplateId)}
                    className={`h-11 px-4 rounded-xl border text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111318] text-white border-[#111318]'
                        : 'bg-white text-[#374151] border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </div>
            {onFontChange && (
              <FontQuickSelect
                id="story-font-select"
                value={brand.fontFamily}
                onChange={onFontChange}
              />
            )}
          </div>

          {/* Text Fields */}
          <div className={`${showSection('text')} space-y-4`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="space-y-1.5">
                <label htmlFor="story-kicker" className="block text-xs font-bold text-[#111318]">
                  روتیتر / برچسب بخش
                </label>
                <input
                  id="story-kicker"
                  type="text"
                  value={story.kicker}
                  onChange={(e) => update('kicker', e.target.value)}
                  className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="story-source" className="block text-xs font-bold text-[#111318]">
                  منبع خبر
                </label>
                <input
                  id="story-source"
                  type="text"
                  value={story.source}
                  onChange={(e) => update('source', e.target.value)}
                  className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="story-headline" className="text-xs font-bold text-[#111318]">
                  {story.templateId === 'quote' ? 'متن نقل قول' : 'تیتر اصلی خبر'}
                </label>
                <span className="text-xs text-[#5B6270] tabular-nums">
                  {toPersianDigits(headlineWords)} کلمه
                </span>
              </div>
              <textarea
                id="story-headline"
                rows={2}
                value={story.headline}
                onChange={(e) => update('headline', e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm leading-7 text-[#111318] focus:border-[#111318] focus:outline-none resize-none"
              />
            </div>

            {story.templateId === 'stat' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="story-stat-value" className="block text-xs font-bold text-[#111318]">
                    عدد یا درصد کلیدی
                  </label>
                  <input
                    id="story-stat-value"
                    type="text"
                    value={story.statValue}
                    onChange={(e) => update('statValue', e.target.value)}
                    placeholder="مثلاً: ۲۸٪"
                    className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm font-bold text-[#111318] focus:border-[#111318] focus:outline-none tabular-nums"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="story-stat-label" className="block text-xs font-bold text-[#111318]">
                    توضیح کوتاه عدد
                  </label>
                  <input
                    id="story-stat-label"
                    type="text"
                    value={story.statLabel}
                    onChange={(e) => update('statLabel', e.target.value)}
                    className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {isListTemplate ? (
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-[#111318]">
                  {story.templateId === 'timeline' ? 'مراحل گاه‌شمار خبر' : 'تیترهای مرور روز'}
                </span>
                {story.digestItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-7 text-center text-xs font-black text-[#C81E2B] tabular-nums shrink-0">
                      {toPersianDigits(`۰${idx + 1}`)}
                    </span>
                    <input
                      type="text"
                      aria-label={`تیتر شماره ${idx + 1}`}
                      value={item}
                      onChange={(e) => {
                        const nextItems = [...story.digestItems];
                        nextItems[idx] = e.target.value;
                        update('digestItems', nextItems);
                      }}
                      className="flex-1 h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="story-body" className="block text-xs font-bold text-[#111318]">
                  {story.templateId === 'quote' ? 'نام و سمت گوینده' : 'توضیح کوتاه زیرتیتر'}
                </label>
                <textarea
                  id="story-body"
                  rows={3}
                  value={story.body}
                  onChange={(e) => update('body', e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm leading-7 text-[#111318] focus:border-[#111318] focus:outline-none resize-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="story-date" className="block text-xs font-bold text-[#111318]">
                تاریخ نمایشی
              </label>
              <input
                id="story-date"
                type="text"
                value={story.dateText}
                onChange={(e) => update('dateText', e.target.value)}
                className="block w-full sm:w-56 h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
              />
            </div>
          </div>

          {/* Background Photo */}
          {hasPhotoSlot && (
            <div className={`${showSection('photo')} space-y-3 lg:pt-4 lg:border-t lg:border-neutral-200`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#111318]">تصویر خبر</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 px-3.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  بارگذاری تصویر
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EDITORIAL_PHOTOS.map((photo) => {
                  const selected = story.imageUrl === photo.url;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => update('imageUrl', photo.url)}
                      aria-label={`انتخاب تصویر ${photo.label}`}
                      className={`group relative aspect-[3/4] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        selected ? 'border-[#C81E2B]' : 'border-transparent hover:border-neutral-300'
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 text-[10px] font-semibold text-white text-center truncate">
                        {photo.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <WebImageSearch
                defaultQuery={story.kicker || story.headline}
                selectedUrl={story.imageUrl}
                onSelect={(url) => {
                  update('imageUrl', url);
                  onNotify('تصویر انتخاب‌شده از وب روی استوری اعمال شد.');
                }}
              />
            </div>
          )}

          {/* Saved Drafts */}
          <div className={`${showSection('drafts')} space-y-3 lg:pt-4 lg:border-t lg:border-neutral-200`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#111318]">
                پیش‌نویس‌های ذخیره‌شده ({toPersianDigits(savedDrafts.length)})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="h-9 px-3 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[#111318] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  ذخیره استوری فعلی
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="lg:hidden h-9 w-9 rounded-lg border border-neutral-200 text-[#5B6270] flex items-center justify-center cursor-pointer"
                  aria-label="بازگردانی پیش‌فرض"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {savedDrafts.length === 0 ? (
              <p className="text-xs text-[#5B6270] py-2">
                استوری فعلی به‌طور خودکار در مرورگر ذخیره می‌شود. برای نگهداری چندین نسخه مختلف، دکمه «ذخیره استوری فعلی» را بزنید.
              </p>
            ) : (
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
                        setMobileMode('preview');
                      }}
                      className="flex-1 min-w-0 text-right cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#111318] truncate">
                        {item.draft.headline}
                      </div>
                      <div className="text-[11px] text-[#5B6270] tabular-nums">
                        {STORY_TEMPLATES.find((t) => t.id === item.draft.templateId)?.name} · {item.savedAt}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(item.id)}
                      aria-label={`حذف پیش‌نویس ${item.draft.headline}`}
                      className="w-9 h-9 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions footer */}
          <div className="pt-4 border-t border-neutral-200 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExport}
              disabled={exporting}
              className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-[#111318] hover:bg-black disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {exporting ? 'در حال آماده‌سازی...' : 'دانلود PNG استوری'}
            </button>
            <button
              type="button"
              onClick={handleCopyCaption}
              className="h-11 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-[#111318] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              کپی متن خبر
            </button>
          </div>
        </section>

        {/* Full Crisp Live Preview Column (full-width on mobile Preview tab, sticky side column on desktop) */}
        <aside
          aria-label="پیش‌نمایش زنده استوری"
          className={`${mobileMode === 'preview' ? 'flex' : 'hidden'} lg:flex flex-col items-center lg:sticky lg:top-24`}
        >
          <div className="w-full max-w-[330px] lg:max-w-full space-y-3.5">
            <div data-tour="story-preview">
              <StoryCanvas story={story} brand={brand} />
            </div>

            {/* Mobile inline template switcher right under the crisp full preview */}
            <div className="lg:hidden space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {STORY_TEMPLATES.map((tpl) => {
                  const active = story.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => update('templateId', tpl.id as StoryTemplateId)}
                      className={`h-9 px-3.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#111318] text-white border-[#111318]'
                          : 'bg-white text-[#374151] border-neutral-200'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExport}
                  disabled={exporting}
                  className="h-11 rounded-xl bg-[#111318] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {exporting ? 'در حال ساخت...' : 'دانلود PNG'}
                </button>
                <button
                  type="button"
                  data-tour="story-ai"
                  onClick={onOpenAI}
                  className="h-11 rounded-xl bg-[#C81E2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PenLine className="w-4 h-4" aria-hidden="true" />
                  نوشتن هوشمند
                </button>
              </div>
            </div>

            <div className="hidden lg:flex items-center justify-between text-xs text-[#5B6270] px-1">
              <span>{currentTemplate?.name}</span>
              <span className="tabular-nums">۱۰۸۰ × ۱۹۲۰ پیکسل</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export function applyAIStoryToDraft(current: StoryDraft, result: AIStoryResult): StoryDraft {
  return {
    ...current,
    kicker: result.kicker || current.kicker,
    headline: result.headline || current.headline,
    body: result.body || current.body,
    statValue: result.statValue || current.statValue,
    statLabel: result.statLabel || current.statLabel,
    source: result.source || current.source,
    caption: result.caption || current.caption,
    imageUrl: result.imageUrl || current.imageUrl,
  };
}
