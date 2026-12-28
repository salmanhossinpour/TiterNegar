import React, { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, Loader2, PenLine, RefreshCw, Search, Trash2, X } from 'lucide-react';
import type { AICarouselResult, AIStoryResult, WebImageResult, WriterTone } from '../types';
import { AI_SAMPLE_NOTES, TONE_OPTIONS } from '../data/presets';
import { toPersianDigits } from '../utils/newsLogic';
import { buildImageSearchQuery, searchNewsImages } from '../utils/imageSearch';
import {
  DAHL_STORAGE_KEYS,
  DEFAULT_DAHL_MODELS,
  fetchDahlModels,
  generateNewsWithDahl,
  getDahlModelInfo,
  getDahlModelLabel,
  getTimeoutFriendlyMessage,
  isDahlModelAvailable,
  isTimeoutError,
} from '../utils/dahlClient';

interface AIWriterModalProps {
  open: boolean;
  mode: 'story' | 'carousel';
  mediaName: string;
  onClose: () => void;
  onApplyStory?: (result: AIStoryResult) => void;
  onApplyCarousel?: (result: AICarouselResult) => void;
}

function readLocal(key: string, fallback = ''): string {
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export const AIWriterModal: React.FC<AIWriterModalProps> = ({
  open,
  mode,
  mediaName,
  onClose,
  onApplyStory,
  onApplyCarousel,
}) => {
  const [summary, setSummary] = useState('');
  const [sourceHint, setSourceHint] = useState('');
  const [tone, setTone] = useState<WriterTone>('editorial');
  const [slideCount, setSlideCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storyResult, setStoryResult] = useState<AIStoryResult | null>(null);
  const [carouselResult, setCarouselResult] = useState<AICarouselResult | null>(null);
  const [autoFindImage, setAutoFindImage] = useState(true);
  const [searchingImages, setSearchingImages] = useState(false);
  const [suggestedImages, setSuggestedImages] = useState<WebImageResult[]>([]);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>('');
  const [imageSearchQuery, setImageSearchQuery] = useState<string>('');

  const [apiKey, setApiKey] = useState<string>(() => readLocal(DAHL_STORAGE_KEYS.apiKey));
  const [showKey, setShowKey] = useState(false);
  const [models, setModels] = useState<string[]>(DEFAULT_DAHL_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>(
    () => readLocal(DAHL_STORAGE_KEYS.model, DEFAULT_DAHL_MODELS[0]),
  );
  const [loadingModels, setLoadingModels] = useState(false);
  const [showSettings, setShowSettings] = useState<boolean>(
    () => !readLocal(DAHL_STORAGE_KEYS.apiKey),
  );

  const loadModels = async () => {
    setLoadingModels(true);
    try {
      const list = await fetchDahlModels();
      setModels(list);
      const activeList = list.filter(isDahlModelAvailable);
      if (activeList.length > 0 && !activeList.includes(selectedModel)) {
        setSelectedModel(activeList[0]);
      }
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setError(null);
    void loadModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleApiKeyChange = (next: string) => {
    setApiKey(next);
    try {
      if (next.trim()) {
        window.localStorage.setItem(DAHL_STORAGE_KEYS.apiKey, next.trim());
      } else {
        window.localStorage.removeItem(DAHL_STORAGE_KEYS.apiKey);
      }
    } catch {
      // Ignore storage error
    }
  };

  const handleModelChange = (next: string) => {
    setSelectedModel(next);
    try {
      window.localStorage.setItem(DAHL_STORAGE_KEYS.model, next);
    } catch {
      // Ignore storage error
    }
  };

  if (!open) return null;

  const runImageLookup = async (candidates: Array<string | undefined>) => {
    const q = buildImageSearchQuery(candidates);
    if (!q) return;
    setImageSearchQuery(q);
    setSearchingImages(true);
    try {
      const items = await searchNewsImages(q, 6);
      setSuggestedImages(items);
      if (items.length > 0) {
        setSelectedImageUrl(items[0].imageUrl);
      }
    } finally {
      setSearchingImages(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.trim().length < 10) {
      setError('لطفاً خلاصه یا نکات خام خبر را حداقل در یک جمله (۱۰ کاراکتر) وارد کنید.');
      return;
    }

    setLoading(true);
    setError(null);
    setStoryResult(null);
    setCarouselResult(null);
    setSuggestedImages([]);
    setSelectedImageUrl('');

    try {
      const trimmedKey = apiKey.trim();
      if (trimmedKey) {
        const directResult = await generateNewsWithDahl({
          apiKey: trimmedKey,
          model: selectedModel,
          availableModels: models,
          summary: summary.trim(),
          sourceHint: sourceHint.trim(),
          tone,
          format: mode,
          mediaName,
          slideCount,
        });
        if (mode === 'story') {
          const s = directResult as AIStoryResult;
          setStoryResult(s);
          if (autoFindImage) {
            void runImageLookup([s.imageQuery, s.kicker, s.headline]);
          }
        } else {
          const c = directResult as AICarouselResult;
          setCarouselResult(c);
          if (autoFindImage) {
            void runImageLookup([c.imageQuery, c.kicker, c.slides?.[0]?.headline]);
          }
        }
        return;
      }

      const endpoint = import.meta.env.VITE_AI_API_URL?.trim() || '/api/ai/write-news';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: summary.trim(),
          sourceHint: sourceHint.trim(),
          tone,
          format: mode,
          mediaName,
          slideCount,
          model: selectedModel,
        }),
        signal: AbortSignal.timeout(80_000),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setShowSettings(true);
        throw new Error(
          'برای استفاده از نویسنده هوشمند در این نسخه، کلید API خود را از بخش «تنظیمات کلید و مدل Dahl» در بالا وارد کنید.',
        );
      }

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 503 || response.status === 504) setShowSettings(true);
        throw new Error(data.error || 'خطا در تولید متن خبری.');
      }

      if (mode === 'story') {
        const s = data.result as AIStoryResult;
        setStoryResult(s);
        if (autoFindImage) {
          void runImageLookup([s.imageQuery, s.kicker, s.headline]);
        }
      } else {
        const c = data.result as AICarouselResult;
        setCarouselResult(c);
        if (autoFindImage) {
          void runImageLookup([c.imageQuery, c.kicker, c.slides?.[0]?.headline]);
        }
      }
    } catch (err) {
      if (isTimeoutError(err)) {
        setShowSettings(true);
        setError(getTimeoutFriendlyMessage());
      } else {
        setError(err instanceof Error ? err.message : 'ارتباط با سرور برقرار نشد.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (mode === 'story' && storyResult && onApplyStory) {
      onApplyStory({
        ...storyResult,
        imageUrl: selectedImageUrl || storyResult.imageUrl,
      });
      onClose();
    } else if (mode === 'carousel' && carouselResult && onApplyCarousel) {
      const orderedUrls = selectedImageUrl
        ? [
            selectedImageUrl,
            ...suggestedImages
              .map((img) => img.imageUrl)
              .filter((u) => u !== selectedImageUrl),
          ].slice(0, 2)
        : undefined;
      onApplyCarousel({
        ...carouselResult,
        imageUrls: orderedUrls,
      });
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-writer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-t-2xl md:rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-neutral-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#111318] text-white flex items-center justify-center shrink-0">
              <PenLine className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ai-writer-title" className="text-base font-extrabold text-[#111318]">
                {mode === 'story' ? 'نویسنده هوشمند استوری خبری' : 'نویسنده هوشمند اسلایدهای کاروسل'}
              </h2>
              <p className="text-xs text-[#5B6270]">
                خلاصه را بنویسید تا با لحن طبیعی و کاملاً انسانی تحریریه تکمیل شود
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره نویسنده هوشمند"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#5B6270] hover:bg-neutral-100 hover:text-[#111318] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Collapsible User API Key & Dahl Model Picker */}
          <div className="rounded-xl border border-neutral-200 bg-[#F6F6F7]">
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#111318] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <KeyRound className="w-4 h-4 text-[#C81E2B] shrink-0" aria-hidden="true" />
                <span className="truncate">تنظیمات کلید و مدل Dahl</span>
                <span className="text-[11px] font-medium text-[#5B6270] truncate" dir="ltr">
                  {apiKey.trim() ? 'کلید شخصی فعال' : 'بدون کلید شخصی'}
                </span>
              </span>
              <span className="text-[11px] text-[#5B6270] shrink-0">
                {showSettings ? 'بستن' : 'تغییر'}
              </span>
            </button>

            {showSettings && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-neutral-200 space-y-3 bg-white rounded-b-xl">
                <div className="space-y-1.5">
                  <label htmlFor="dahl-api-key-input" className="block text-xs font-bold text-[#111318]">
                    کلید API اختصاصی Dahl (فقط روی مرورگر خودتان ذخیره می‌شود)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="dahl-api-key-input"
                      type={showKey ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete="off"
                      value={apiKey}
                      onChange={(e) => handleApiKeyChange(e.target.value)}
                      placeholder="dahl_..."
                      className="flex-1 h-10 rounded-lg border border-neutral-300 px-3 text-xs text-left text-[#111318] focus:border-[#111318] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? 'مخفی کردن کلید' : 'نمایش کلید'}
                      className="w-10 h-10 rounded-lg border border-neutral-200 text-[#5B6270] hover:bg-neutral-50 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {apiKey && (
                      <button
                        type="button"
                        onClick={() => handleApiKeyChange('')}
                        aria-label="حذف کلید ذخیره‌شده"
                        className="w-10 h-10 rounded-lg border border-neutral-200 text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5B6270]">
                    کلید را از حساب کاربری خود در سرویس Dahl دریافت کنید. این کلید فقط در حافظه محلی دستگاه شما می‌ماند.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="dahl-model-select" className="text-xs font-bold text-[#111318]">
                      انتخاب مدل Dahl
                    </label>
                    <button
                      type="button"
                      onClick={() => void loadModels()}
                      disabled={loadingModels}
                      className="text-[11px] font-semibold text-[#5B6270] hover:text-[#111318] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingModels ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      به‌روزرسانی لیست مدل‌ها
                    </button>
                  </div>
                  <select
                    id="dahl-model-select"
                    dir="rtl"
                    value={selectedModel}
                    onChange={(e) => handleModelChange(e.target.value)}
                    className="w-full h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs text-right font-medium text-[#111318] focus:border-[#111318] focus:outline-none cursor-pointer"
                  >
                    {models.map((m) => (
                      <option key={m} value={m} disabled={!isDahlModelAvailable(m)}>
                        {getDahlModelLabel(m)}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const info = getDahlModelInfo(selectedModel);
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#5B6270]">
                        <span>{info ? info.noteFa : 'مدل فعال سرویس Dahl'}</span>
                        <span className="font-mono" dir="ltr">
                          {selectedModel}
                          {info ? ` · ${info.context}` : ''}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          <form id="ai-writer-form" onSubmit={handleGenerate} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ai-summary-input" className="text-sm font-bold text-[#111318]">
                  خلاصه یا یادداشت خام خبر
                </label>
                <div className="flex items-center gap-3 text-xs text-[#5B6270]">
                  <button
                    type="button"
                    onClick={() => setSummary(AI_SAMPLE_NOTES[0])}
                    className="hover:text-[#111318] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    نمونه اقتصادی
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummary(AI_SAMPLE_NOTES[1])}
                    className="hover:text-[#111318] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    نمونه فناوری
                  </button>
                </div>
              </div>
              <textarea
                id="ai-summary-input"
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  if (error) setError(null);
                }}
                rows={4}
                placeholder="مثلاً: وزارت راه اعلام کرد ظرفیت حمل بار ریلی از بندرعباس ۲۸ درصد بالا رفته و زمان انتظار کشتی‌ها کم شده..."
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-3 text-sm leading-7 text-[#111318] placeholder:text-neutral-400 focus:border-[#111318] focus:outline-none focus:ring-2 focus:ring-[#111318]/10 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="ai-tone-select" className="text-xs font-bold text-[#111318]">
                  لحن نگارش
                </label>
                <select
                  id="ai-tone-select"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as WriterTone)}
                  className="w-full h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none"
                >
                  {TONE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} — {opt.desc}
                    </option>
                  ))}
                </select>
              </div>

              {mode === 'carousel' ? (
                <div className="space-y-2">
                  <label htmlFor="ai-slide-count" className="text-xs font-bold text-[#111318]">
                    تعداد اسلاید کاروسل
                  </label>
                  <select
                    id="ai-slide-count"
                    value={slideCount}
                    onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="w-full h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm text-[#111318] focus:border-[#111318] focus:outline-none tabular-nums"
                  >
                    {[3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>
                        {toPersianDigits(n)} اسلاید کامل
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="ai-source-hint" className="text-xs font-bold text-[#111318]">
                    منبع خبر (اختیاری)
                  </label>
                  <input
                    id="ai-source-hint"
                    type="text"
                    value={sourceHint}
                    onChange={(e) => setSourceHint(e.target.value)}
                    placeholder="مثلاً: گزارش گمرک یا ایسنا"
                    className="w-full h-11 rounded-lg border border-neutral-300 px-3 text-sm text-[#111318] placeholder:text-neutral-400 focus:border-[#111318] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#374151] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoFindImage}
                onChange={(e) => setAutoFindImage(e.target.checked)}
                className="w-4 h-4 accent-[#C81E2B] rounded cursor-pointer"
              />
              جستجوی خودکار عکس خبری مرتبط از وب هنگام ساخت متن
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#C81E2B] hover:bg-[#A91823] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  در حال بازنویسی و تکمیل خبر...
                </>
              ) : (
                <>
                  <PenLine className="w-4 h-4" aria-hidden="true" />
                  تکمیل حرفه‌ای متن خبر
                </>
              )}
            </button>
          </form>

          {/* Generated Result Preview */}
          {mode === 'story' && storyResult && (
            <div className="pt-4 border-t border-neutral-200 space-y-3">
              <div className="text-xs font-bold text-[#5B6270]">پیش‌نویس پیشنهادی تحریریه</div>
              <div className="rounded-xl border border-neutral-200 bg-[#F6F6F7] p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#C81E2B]">{storyResult.kicker}</div>
                <h3 className="text-base font-extrabold text-[#111318] leading-snug">
                  {storyResult.headline}
                </h3>
                <p className="text-sm text-[#374151] leading-7">{storyResult.body}</p>
                {storyResult.statValue && (
                  <div className="pt-2 border-t border-neutral-200 text-xs text-[#5B6270] tabular-nums">
                    عدد کلیدی: <strong className="text-[#111318]">{storyResult.statValue}</strong> — {storyResult.statLabel}
                  </div>
                )}
                <div className="pt-2 border-t border-neutral-200 text-xs text-[#5B6270]">
                  منبع: {storyResult.source}
                </div>
              </div>
            </div>
          )}

          {mode === 'carousel' && carouselResult && (
            <div className="pt-4 border-t border-neutral-200 space-y-3">
              <div className="text-xs font-bold text-[#5B6270]">
                {toPersianDigits(carouselResult.slides.length)} اسلاید آماده برای درج در کاروسل
              </div>
              <div className="space-y-2.5">
                {carouselResult.slides.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-neutral-200 bg-[#F6F6F7] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#5B6270]">
                      <span className="font-bold text-[#111318] tabular-nums">
                        اسلاید {toPersianDigits(idx + 1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{s.kicker}</span>
                    </div>
                    <div className="text-sm font-extrabold text-[#111318]">{s.headline}</div>
                    <p className="text-xs text-[#374151] leading-6">{s.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Auto-found Web News Photos Preview */}
          {(storyResult || carouselResult) && autoFindImage && (
            <div className="pt-3 border-t border-neutral-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#111318] inline-flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-[#C81E2B]" aria-hidden="true" />
                  تصویر پیشنهادی از وب
                  {imageSearchQuery ? ` (${imageSearchQuery})` : ''}
                </span>
                <button
                  type="button"
                  disabled={searchingImages}
                  onClick={() =>
                    void runImageLookup([
                      imageSearchQuery,
                      storyResult?.imageQuery ?? carouselResult?.imageQuery,
                      storyResult?.kicker ?? carouselResult?.kicker,
                    ])
                  }
                  className="text-[11px] font-semibold text-[#5B6270] hover:text-[#111318] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${searchingImages ? 'animate-spin' : ''}`} aria-hidden="true" />
                  جستجوی مجدد
                </button>
              </div>
              {searchingImages ? (
                <div className="flex items-center gap-2 text-xs text-[#5B6270] py-2">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  در حال پیدا کردن عکس مرتبط با موضوع خبر...
                </div>
              ) : suggestedImages.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {suggestedImages.map((img) => {
                    const active = selectedImageUrl === img.imageUrl;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setSelectedImageUrl(img.imageUrl)}
                        title={`${img.title} (${img.source})`}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 bg-neutral-100 cursor-pointer ${
                          active ? 'border-[#C81E2B]' : 'border-transparent hover:border-neutral-300'
                        }`}
                      >
                        <img
                          src={img.thumbUrl}
                          alt={img.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1 py-0.5 text-[9px] text-white truncate text-right">
                          {img.source}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-[#5B6270]">
                  عکس مناسبی پیدا نشد؛ تصویر فعلی قالب حفظ می‌شود و بعداً می‌توانید از بخش تصویر جستجو کنید.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer apply action */}
        {(storyResult || carouselResult) && (
          <div className="px-5 py-3.5 border-t border-neutral-200 bg-white flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-lg text-sm font-semibold text-[#5B6270] hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="h-11 px-5 rounded-lg bg-[#111318] hover:bg-black text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              اعمال در قالب فعلی
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
