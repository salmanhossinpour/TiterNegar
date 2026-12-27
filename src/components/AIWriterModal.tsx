import React, { useEffect, useState } from 'react';
import { Check, Loader2, PenLine, X } from 'lucide-react';
import type { AICarouselResult, AIStoryResult, WriterTone } from '../types';
import { AI_SAMPLE_NOTES, TONE_OPTIONS } from '../data/presets';
import { toPersianDigits } from '../utils/newsLogic';

interface AIWriterModalProps {
  open: boolean;
  mode: 'story' | 'carousel';
  mediaName: string;
  onClose: () => void;
  onApplyStory?: (result: AIStoryResult) => void;
  onApplyCarousel?: (result: AICarouselResult) => void;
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

  useEffect(() => {
    if (!open) return;
    setError(null);
  }, [open]);

  if (!open) return null;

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

    try {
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
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'در نسخه استاتیک GitHub Pages سرور هوش مصنوعی اجرا نمی‌شود. برای فعال‌سازی نویسنده هوشمند، یک سرور یا پروکسی امن برای /api/ai/write-news متصل کنید.',
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'خطا در تولید متن خبری.');
      }

      if (mode === 'story') {
        setStoryResult(data.result as AIStoryResult);
      } else {
        setCarouselResult(data.result as AICarouselResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (mode === 'story' && storyResult && onApplyStory) {
      onApplyStory(storyResult);
      onClose();
    } else if (mode === 'carousel' && carouselResult && onApplyCarousel) {
      onApplyCarousel(carouselResult);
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
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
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
