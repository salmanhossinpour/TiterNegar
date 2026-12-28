import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

const APP_STORAGE_KEYS = [
  'titrnegar_brand_v1',
  'titrnegar_story_v1',
  'titrnegar_story_drafts_v1',
  'titrnegar_carousel_v1',
  'titrnegar_carousel_drafts_v1',
  'titrnegar_tour_dismissed_v1',
];

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('TitrNegar render error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      for (const key of APP_STORAGE_KEYS) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#F6F6F7] text-[#111318] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full bg-white border border-neutral-200 rounded-2xl p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#C81E2B]/10 text-[#C81E2B] mx-auto flex items-center justify-center">
            <RotateCcw className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-black">بارگذاری صفحه با خطا مواجه شد</h1>
          <p className="text-xs leading-6 text-[#5B6270]">
            ممکن است اطلاعات ذخیره‌شده قبلی در مرورگر با نسخه جدید سازگار نباشد. می‌توانید صفحه را دوباره بارگذاری کنید یا تنظیمات موقت مرورگر را بازنشانی کنید.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full sm:w-auto h-10 px-4 rounded-xl bg-[#111318] hover:bg-black text-white text-xs font-bold cursor-pointer"
            >
              بارگذاری مجدد
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="w-full sm:w-auto h-10 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-[#111318] text-xs font-bold cursor-pointer"
            >
              بازنشانی داده‌های ذخیره‌شده
            </button>
          </div>
        </div>
      </div>
    );
  }
}
