import { useEffect, useState } from 'react';
import {
  Compass,
  Download,
  Layers,
  Palette,
  Smartphone,
} from 'lucide-react';
import type {
  AICarouselResult,
  AIStoryResult,
  AppTab,
  BrandKit,
  CarouselDeck,
  SavedCarouselDraft,
  SavedStoryDraft,
  StoryDraft,
} from './types';
import {
  DEFAULT_BRAND_KIT,
  DEFAULT_CAROUSEL_DECK,
  DEFAULT_STORY_DRAFT,
} from './data/presets';
import { exportCarouselSlidePng, exportStoryPng } from './utils/canvasExport';
import { getTodayPersianLabel } from './utils/newsLogic';
import { ensureFontLoaded } from './utils/fontLoader';
import {
  sanitizeBrandKit,
  sanitizeCarouselDeck,
  sanitizeSavedCarouselDrafts,
  sanitizeSavedStoryDrafts,
  sanitizeStoryDraft,
} from './utils/storageSanitize';
import { StoryStudio, applyAIStoryToDraft } from './components/StoryStudio';
import { CarouselStudio, applyAICarouselToDeck } from './components/CarouselStudio';
import { BrandKitView } from './components/BrandKitView';
import { AIWriterModal } from './components/AIWriterModal';
import { GuidedTour } from './components/GuidedTour';

const STORAGE_KEYS = {
  brand: 'titrnegar_brand_v1',
  story: 'titrnegar_story_v1',
  storyDrafts: 'titrnegar_story_drafts_v1',
  carousel: 'titrnegar_carousel_v1',
  carouselDrafts: 'titrnegar_carousel_drafts_v1',
  tourDismissed: 'titrnegar_tour_dismissed_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Smartphone }> = [
  { id: 'story', label: 'استوری‌ساز', icon: Smartphone },
  { id: 'carousel', label: 'کاروسل‌ساز', icon: Layers },
  { id: 'brand', label: 'برند کیت', icon: Palette },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('story');
  const [brand, setBrand] = useState<BrandKit>(() =>
    sanitizeBrandKit(readStorage<unknown>(STORAGE_KEYS.brand, DEFAULT_BRAND_KIT), DEFAULT_BRAND_KIT),
  );
  const [story, setStory] = useState<StoryDraft>(() =>
    sanitizeStoryDraft(
      readStorage<unknown>(STORAGE_KEYS.story, DEFAULT_STORY_DRAFT),
      DEFAULT_STORY_DRAFT,
    ),
  );
  const [storyDrafts, setStoryDrafts] = useState<SavedStoryDraft[]>(() =>
    sanitizeSavedStoryDrafts(readStorage<unknown>(STORAGE_KEYS.storyDrafts, []), DEFAULT_STORY_DRAFT),
  );
  const [carousel, setCarousel] = useState<CarouselDeck>(() =>
    sanitizeCarouselDeck(
      readStorage<unknown>(STORAGE_KEYS.carousel, DEFAULT_CAROUSEL_DECK),
      DEFAULT_CAROUSEL_DECK,
    ),
  );
  const [carouselDrafts, setCarouselDrafts] = useState<SavedCarouselDraft[]>(() =>
    sanitizeSavedCarouselDrafts(
      readStorage<unknown>(STORAGE_KEYS.carouselDrafts, []),
      DEFAULT_CAROUSEL_DECK,
    ),
  );

  const [aiModalMode, setAiModalMode] = useState<'story' | 'carousel' | null>(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [tourBannerDismissed, setTourBannerDismissed] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.tourDismissed, false),
  );

  const dismissTourBanner = () => {
    setTourBannerDismissed(true);
    writeStorage(STORAGE_KEYS.tourDismissed, true);
  };

  const handleStartTour = () => {
    setTourStep(0);
    setTourOpen(true);
  };

  const handleCloseTour = () => {
    setTourOpen(false);
    dismissTourBanner();
  };

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    if (!writeStorage(STORAGE_KEYS.brand, brand)) {
      notify('فضای ذخیره مرورگر پر است؛ لطفاً لوگوی سبک‌تری انتخاب کنید.');
    }
  }, [brand]);

  useEffect(() => {
    void ensureFontLoaded(brand.fontFamily);
  }, [brand.fontFamily]);

  useEffect(() => {
    if (!writeStorage(STORAGE_KEYS.story, story)) {
      notify('فضای ذخیره مرورگر برای تصویر استوری کافی نیست.');
    }
  }, [story]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.storyDrafts, storyDrafts);
  }, [storyDrafts]);

  useEffect(() => {
    if (!writeStorage(STORAGE_KEYS.carousel, carousel)) {
      notify('فضای ذخیره مرورگر برای ذخیره کاروسل کافی نیست.');
    }
  }, [carousel]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.carouselDrafts, carouselDrafts);
  }, [carouselDrafts]);

  const handleExportStory = async () => {
    setExporting(true);
    try {
      await exportStoryPng(story, brand);
      notify('تصویر استوری با کیفیت اصلی دانلود شد.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در خروجی استوری.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCarouselSlide = async (index: number) => {
    setExporting(true);
    try {
      const slide = carousel.slides[index];
      if (!slide) return;
      await exportCarouselSlidePng(
        slide,
        index,
        carousel.slides.length,
        carousel.themeId,
        carousel.aspect,
        brand,
      );
      notify(`اسلاید ${index + 1} دانلود شد.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در خروجی اسلاید.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCarouselAll = async () => {
    setExporting(true);
    try {
      for (let i = 0; i < carousel.slides.length; i++) {
        await exportCarouselSlidePng(
          carousel.slides[i],
          i,
          carousel.slides.length,
          carousel.themeId,
          carousel.aspect,
          brand,
        );
        await new Promise((r) => window.setTimeout(r, 180));
      }
      notify('تمام اسلایدهای کاروسل با موفقیت دانلود شدند.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطا در خروجی دسته‌ای کاروسل.');
    } finally {
      setExporting(false);
    }
  };

  const handleHeaderAction = () => {
    if (activeTab === 'story') {
      void handleExportStory();
    } else if (activeTab === 'carousel') {
      void handleExportCarouselAll();
    } else {
      setActiveTab('story');
    }
  };

  const handleSaveStoryDraft = () => {
    const newDraft: SavedStoryDraft = {
      id: `story-draft-${Date.now()}`,
      savedAt: getTodayPersianLabel(),
      draft: { ...story, digestItems: [...story.digestItems] },
    };
    setStoryDrafts((prev) => [newDraft, ...prev].slice(0, 12));
    notify('پیش‌نویس استوری در حافظه دستگاه ذخیره شد.');
  };

  const handleSaveCarouselDraft = () => {
    const newDraft: SavedCarouselDraft = {
      id: `car-draft-${Date.now()}`,
      savedAt: getTodayPersianLabel(),
      deck: {
        ...carousel,
        slides: carousel.slides.map((s) => ({ ...s })),
      },
    };
    setCarouselDrafts((prev) => [newDraft, ...prev].slice(0, 10));
    notify('کاروسل در حافظه دستگاه ذخیره شد.');
  };

  const handleExportBackup = () => {
    try {
      const payload = {
        app: 'titrnegar',
        version: 2,
        exportedAt: new Date().toISOString(),
        brand,
        story,
        storyDrafts,
        carousel,
        carouselDrafts,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `titrnegar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('فایل پشتیبان برند کیت و پیش‌نویس‌ها دانلود شد.');
    } catch {
      notify('ساخت فایل پشتیبان انجام نشد.');
    }
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Record<string, unknown>;
        if (parsed.app !== 'titrnegar') {
          notify('این فایل مربوط به بکاپ تیترنگار نیست.');
          return;
        }
        if (parsed.brand) setBrand(sanitizeBrandKit(parsed.brand, DEFAULT_BRAND_KIT));
        if (parsed.story) setStory(sanitizeStoryDraft(parsed.story, DEFAULT_STORY_DRAFT));
        if (Array.isArray(parsed.storyDrafts)) {
          setStoryDrafts(sanitizeSavedStoryDrafts(parsed.storyDrafts, DEFAULT_STORY_DRAFT));
        }
        if (parsed.carousel) setCarousel(sanitizeCarouselDeck(parsed.carousel, DEFAULT_CAROUSEL_DECK));
        if (Array.isArray(parsed.carouselDrafts)) {
          setCarouselDrafts(
            sanitizeSavedCarouselDrafts(parsed.carouselDrafts, DEFAULT_CAROUSEL_DECK),
          );
        }
        notify('برند کیت و پیش‌نویس‌ها با موفقیت بازیابی شدند.');
      } catch {
        notify('فایل پشتیبان معتبر نیست یا آسیب دیده است.');
      }
    };
    reader.readAsText(file);
  };

  const handleApplyAIStory = (result: AIStoryResult) => {
    setStory((prev) => applyAIStoryToDraft(prev, result));
    notify('متن خبری جدید با لحن تحریریه روی استوری اعمال شد.');
  };

  const handleApplyAICarousel = (result: AICarouselResult) => {
    setCarousel((prev) => applyAICarouselToDeck(prev, result));
    notify('اسلایدهای جدید کاروسل جایگزین و آماده شدند.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F7] text-[#111318]">
      {/* Strict 3-zone Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-white/95 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('story')}
            className="text-lg md:text-xl font-black tracking-tight text-[#111318] whitespace-nowrap shrink-0 cursor-pointer"
          >
            تیترنگار
          </button>

          <nav
            aria-label="بخش‌های اصلی"
            className="hidden md:flex items-center gap-8 text-sm font-semibold"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#111318] border-[#C81E2B]'
                      : 'text-[#5B6270] border-transparent hover:text-[#111318]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            data-tour="header-export"
            onClick={handleHeaderAction}
            disabled={exporting}
            className="h-9 md:h-10 px-3.5 md:px-4 rounded-lg bg-[#111318] hover:bg-black disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {activeTab === 'story' || activeTab === 'carousel'
              ? exporting
                ? 'در حال خروجی...'
                : 'خروجی تصویر'
              : 'ساخت استوری'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-4 md:px-6 pt-4 md:pt-7 pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-12">
        {!tourBannerDismissed && !tourOpen && (
          <div
            role="region"
            aria-label="راهنمای اختیاری شروع کار"
            className="mb-4 md:mb-5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-white border border-neutral-200 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2 text-xs sm:text-[13px] text-[#374151] min-w-0">
              <Compass className="w-4 h-4 text-[#C81E2B] shrink-0" aria-hidden="true" />
              <span className="leading-relaxed">
                اولین بار است که با تیترنگار کار می‌کنید؟ می‌توانید با یک تور کوتاه بخش‌ها را ببینید.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={dismissTourBanner}
                className="h-9 px-3 rounded-lg text-xs font-semibold text-[#5B6270] hover:bg-neutral-100 hover:text-[#111318] transition-colors whitespace-nowrap cursor-pointer"
              >
                الان نه
              </button>
              <button
                type="button"
                onClick={handleStartTour}
                className="h-9 px-3.5 rounded-lg bg-[#111318] hover:bg-black text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                شروع راهنما
              </button>
            </div>
          </div>
        )}

        {activeTab === 'story' && (
          <StoryStudio
            story={story}
            brand={brand}
            savedDrafts={storyDrafts}
            onChange={setStory}
            onSaveDraft={handleSaveStoryDraft}
            onLoadDraft={(item) => {
              setStory(sanitizeStoryDraft(item.draft, DEFAULT_STORY_DRAFT));
              notify('پیش‌نویس استوری بارگذاری شد.');
            }}
            onDeleteDraft={(id) => {
              setStoryDrafts((prev) => prev.filter((d) => d.id !== id));
              notify('پیش‌نویس استوری حذف شد.');
            }}
            onOpenAI={() => setAiModalMode('story')}
            onExport={() => void handleExportStory()}
            exporting={exporting}
            onReset={() => {
              setStory(DEFAULT_STORY_DRAFT);
              notify('قالب استوری به نمونه پیش‌فرض بازگردانده شد.');
            }}
            onNotify={notify}
            onFontChange={(fontId) => setBrand((prev) => ({ ...prev, fontFamily: fontId }))}
          />
        )}

        {activeTab === 'carousel' && (
          <CarouselStudio
            deck={carousel}
            brand={brand}
            savedDrafts={carouselDrafts}
            onChange={setCarousel}
            onSaveDraft={handleSaveCarouselDraft}
            onLoadDraft={(item) => {
              setCarousel(sanitizeCarouselDeck(item.deck, DEFAULT_CAROUSEL_DECK));
              notify('کاروسل ذخیره‌شده بارگذاری شد.');
            }}
            onDeleteDraft={(id) => {
              setCarouselDrafts((prev) => prev.filter((d) => d.id !== id));
              notify('کاروسل ذخیره‌شده حذف شد.');
            }}
            onOpenAI={() => setAiModalMode('carousel')}
            onExportCurrent={(idx) => void handleExportCarouselSlide(idx)}
            onExportAll={() => void handleExportCarouselAll()}
            exporting={exporting}
            onNotify={notify}
            onFontChange={(fontId) => setBrand((prev) => ({ ...prev, fontFamily: fontId }))}
          />
        )}

        {activeTab === 'brand' && (
          <BrandKitView
            brand={brand}
            storySample={story}
            carouselSample={carousel}
            onChange={setBrand}
            onSaveExplicit={() => {
              const ok = writeStorage(STORAGE_KEYS.brand, brand);
              notify(
                ok
                  ? 'برند کیت با موفقیت در حافظه مرورگر ذخیره شد.'
                  : 'خطا در ذخیره‌سازی؛ احتمالاً فضای مرورگر پر شده است.',
              );
            }}
            onReset={() => {
              setBrand(DEFAULT_BRAND_KIT);
              notify('برند کیت به حالت پیش‌فرض بازگردانده شد.');
            }}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onNotify={notify}
          />
        )}

        {/* Quiet always-available tour restart trigger */}
        <div className="mt-8 pt-4 border-t border-neutral-200/80 flex items-center justify-center sm:justify-between gap-3 text-xs text-[#5B6270]">
          <span className="hidden sm:inline">همه تنظیمات و پیش‌نویس‌ها به‌صورت خودکار روی دستگاه شما ذخیره می‌شوند.</span>
          <button
            type="button"
            onClick={handleStartTour}
            className="min-h-[40px] px-3 rounded-lg hover:bg-white hover:text-[#111318] border border-transparent hover:border-neutral-200 inline-flex items-center gap-1.5 font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#C81E2B]" aria-hidden="true" />
            راهنمای قدم‌به‌قدم
          </button>
        </div>
      </main>

      {/* Mobile bottom tab bar — clean 3 tabs */}
      <nav
        aria-label="ناوبری موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[62px] bg-white/95 backdrop-blur-md border-t border-neutral-200 grid grid-cols-3 items-center px-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[#C81E2B]' : 'text-[#5B6270]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-bold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* AI Writer Modal */}
      <AIWriterModal
        open={aiModalMode !== null}
        mode={aiModalMode ?? 'story'}
        mediaName={brand.mediaName}
        onClose={() => setAiModalMode(null)}
        onApplyStory={handleApplyAIStory}
        onApplyCarousel={handleApplyAICarousel}
      />

      {/* Optional Interactive Guided Tour */}
      <GuidedTour
        open={tourOpen}
        stepIndex={tourStep}
        onStepChange={setTourStep}
        onEnsureTab={setActiveTab}
        onClose={handleCloseTour}
      />

      {/* Quiet Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-xl bg-[#111318] text-white text-xs font-semibold shadow-lg text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
