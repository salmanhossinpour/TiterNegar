import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AppTab } from '../types';
import { toPersianDigits } from '../utils/newsLogic';

export interface TourStep {
  id: string;
  tab: AppTab;
  targetSelector?: string;
  title: string;
  description: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'story-preview',
    tab: 'story',
    targetSelector: '[data-tour="story-preview"]',
    title: 'پیش‌نمایش زنده استوری خبری',
    description:
      'همه تغییرات متن، عکس و قالب به‌صورت لحظه‌ای اینجا دیده می‌شوند. در موبایل هم با دو تب «پیش‌نمایش» و «ویرایش» راحت بین طراحی و تنظیمات جابه‌جا شوید.',
  },
  {
    id: 'story-ai',
    tab: 'story',
    targetSelector: '[data-tour="story-ai"]',
    title: 'نویسنده هوشمند با لحن طبیعی',
    description:
      'کافی است خلاصه خام خبر را بنویسید؛ سرویس هوشمند آن را با لحن حرفه‌ای تحریریه و بدون کلیشه‌های ماشینی برای استوری یا کل اسلایدهای کاروسل تکمیل می‌کند.',
  },
  {
    id: 'export-btn',
    tab: 'story',
    targetSelector: '[data-tour="header-export"]',
    title: 'خروجی تصویر با فونت وزیرمتن',
    description:
      'هر زمان طراحی آماده بود، از اینجا خروجی PNG باکیفیت بگیرید. روی موبایل هم دکمه دانلود مستقیماً زیر پیش‌نمایش قرار دارد.',
  },
  {
    id: 'carousel-studio',
    tab: 'carousel',
    targetSelector: '[data-tour="carousel-preview"]',
    title: 'پست‌ساز جداگانه کاروسل',
    description:
      'برای گزارش‌های چنداسلایدی (۴:۵ یا ۱:۱) اینجا کار کنید. در گوشی می‌توانید اسلایدها را با لمس ورق بزنید، قالب را عوض کنید و همه اسلایدها را یک‌جا دانلود کنید.',
  },
  {
    id: 'brand-identity',
    tab: 'brand',
    targetSelector: '[data-tour="brand-identity"]',
    title: 'برند کیت اختصاصی رسانه',
    description:
      'نام رسانه، آیدی، وب‌سایت، رنگ شاخص و لوگوی خود را یک‌بار وارد کنید تا خودکار روی همه قالب‌های استوری و کاروسل بنشیند.',
  },
  {
    id: 'brand-backup',
    tab: 'brand',
    targetSelector: '[data-tour="brand-backup"]',
    title: 'ذخیره خودکار و بکاپ محلی',
    description:
      'برند کیت و پیش‌نویس‌های شما خودکار در حافظه مرورگر ذخیره می‌شوند. هر زمان خواستید می‌توانید فایل بکاپ بگیرید و روی گوشی یا سیستم دیگری بازیابی کنید.',
  },
];

interface GuidedTourProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onEnsureTab: (tab: AppTab) => void;
  onClose: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(selector?: string): HTMLElement | null {
  if (!selector) return null;
  const nodes = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return el;
  }
  return null;
}

export const GuidedTour: React.FC<GuidedTourProps> = ({
  open,
  stepIndex,
  onStepChange,
  onEnsureTab,
  onClose,
}) => {
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  const step = TOUR_STEPS[Math.min(stepIndex, TOUR_STEPS.length - 1)];

  useEffect(() => {
    if (!open) return;
    onEnsureTab(step.tab);
  }, [open, step.tab, onEnsureTab]);

  useEffect(() => {
    if (!open) return;

    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    handleResize();

    const measure = () => {
      const el = findVisibleTarget(step.targetSelector);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const pad = 6;
      setTargetRect({
        top: Math.max(8, rect.top - pad),
        left: Math.max(8, rect.left - pad),
        width: Math.min(window.innerWidth - 16, rect.width + pad * 2),
        height: Math.min(window.innerHeight - 16, rect.height + pad * 2),
      });
    };

    const scrollTimer = window.setTimeout(() => {
      const el = findVisibleTarget(step.targetSelector);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top < 64 || rect.bottom > window.innerHeight - 120) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      measure();
    }, 120);

    const settleTimer = window.setTimeout(measure, 360);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && stepIndex < TOUR_STEPS.length - 1) {
        onStepChange(stepIndex + 1);
      }
      if (e.key === 'ArrowRight' && stepIndex > 0) {
        onStepChange(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, step, stepIndex, onClose, onStepChange]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const mobileDockTop =
    isMobile && targetRect && targetRect.top + targetRect.height / 2 > window.innerHeight * 0.55;

  // Smart desktop positioning: prefer side placement for tall previews, else below/above
  const cardStyle: React.CSSProperties | undefined = (() => {
    if (isMobile || !targetRect) return undefined;
    const cardWidth = 344;
    const cardHeight = 232;
    const gap = 18;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const spaceRight = vw - (targetRect.left + targetRect.width);
    const spaceLeft = targetRect.left;
    const spaceBelow = vh - (targetRect.top + targetRect.height);
    const spaceAbove = targetRect.top;

    // For tall vertical canvases (Story/Carousel previews), sit cleanly beside them
    if (targetRect.height > vh * 0.45 && (spaceRight >= cardWidth + gap + 12 || spaceLeft >= cardWidth + gap + 12)) {
      const left =
        spaceRight >= cardWidth + gap + 12
          ? targetRect.left + targetRect.width + gap
          : targetRect.left - cardWidth - gap;
      const top = Math.max(
        76,
        Math.min(vh - cardHeight - 24, targetRect.top + targetRect.height * 0.35 - cardHeight / 2),
      );
      return { top, left, width: cardWidth };
    }

    let top = targetRect.top + targetRect.height + gap;
    if (spaceBelow < cardHeight + 24 && spaceAbove > cardHeight + 24) {
      top = targetRect.top - cardHeight - gap;
    } else if (spaceBelow < cardHeight + 24) {
      top = Math.max(76, Math.min(vh - cardHeight - 24, targetRect.top + 16));
    }

    let left = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    left = Math.max(16, Math.min(vw - cardWidth - 16, left));

    return { top, left, width: cardWidth };
  })();

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-tour-title"
    >
      {/* Dimmed backdrop when no element spotlight is available */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-black/55 transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Spotlight highlight frame with cutout dim */}
      {targetRect && (
        <>
          <div
            className="fixed inset-0 bg-transparent"
            onClick={onClose}
            aria-hidden="true"
          />
          <div
            aria-hidden="true"
            className="fixed rounded-2xl pointer-events-none transition-all duration-200 border-2 border-[#C81E2B]"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              boxShadow: '0 0 0 9999px rgba(17, 19, 24, 0.56)',
            }}
          />
        </>
      )}

      {/* Tour Card: top- or bottom-docked on mobile to never cover spotlight, smartly placed near spotlight on desktop */}
      <div
        className={`fixed z-10 bg-white rounded-2xl border border-neutral-200 shadow-2xl p-4 sm:p-5 space-y-3.5 transition-all duration-200 ${
          isMobile || !targetRect
            ? mobileDockTop
              ? 'inset-x-3 top-[60px] md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[360px]'
              : 'inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] md:inset-auto md:bottom-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[360px]'
            : ''
        }`}
        style={cardStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#C81E2B] tabular-nums">
              قدم {toPersianDigits(stepIndex + 1)} از {toPersianDigits(TOUR_STEPS.length)}
            </div>
            <h2 id="guided-tour-title" className="text-base font-black text-[#111318] leading-snug">
              {step.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن راهنما"
            className="w-8 h-8 rounded-lg text-[#5B6270] hover:bg-neutral-100 hover:text-[#111318] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-[13px] leading-7 text-[#374151]">
          {step.description}
        </p>

        {/* Step dots */}
        <div className="flex items-center gap-1.5 pt-0.5" aria-hidden="true">
          {TOUR_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex ? 'w-5 bg-[#C81E2B]' : idx < stepIndex ? 'w-2 bg-[#111318]' : 'w-2 bg-neutral-200'
              }`}
            />
          ))}
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-3 rounded-lg text-xs font-semibold text-[#5B6270] hover:bg-neutral-100 cursor-pointer whitespace-nowrap"
          >
            بستن راهنما
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex - 1)}
                className="h-10 px-3 rounded-xl border border-neutral-300 text-xs font-bold text-[#111318] hover:bg-neutral-50 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                قبلی
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  onStepChange(stepIndex + 1);
                }
              }}
              className="h-10 px-4 rounded-xl bg-[#111318] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {isLast ? 'شروع کار' : 'مرحله بعد'}
              {!isLast && <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
