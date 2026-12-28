import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import type { WebImageResult } from '../types';
import { searchNewsImages } from '../utils/imageSearch';

interface WebImageSearchProps {
  defaultQuery: string;
  selectedUrl: string;
  onSelect: (url: string) => void;
  compact?: boolean;
}

export const WebImageSearch: React.FC<WebImageSearchProps> = ({
  defaultQuery,
  selectedUrl,
  onSelect,
  compact = false,
}) => {
  const [query, setQuery] = useState(defaultQuery);
  const [results, setResults] = useState<WebImageResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = (query || defaultQuery).trim();
    if (trimmed.length < 2) {
      setError('عبارت جستجو را حداقل در ۲ حرف بنویسید.');
      return;
    }
    if (!query.trim() && defaultQuery.trim()) {
      setQuery(defaultQuery.trim());
    }
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const items = await searchNewsImages(trimmed, 6);
      setResults(items);
    } catch {
      setError('جستجوی تصویر در این لحظه انجام نشد. دوباره تلاش کنید.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2.5 pt-2 border-t border-neutral-100">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleSearch();
            }
          }}
          placeholder="جستجوی عکس خبری در وب (مثلاً: بندر شهید رجایی یا cargo ship)..."
          aria-label="جستجوی عکس خبری در وب"
          className="flex-1 min-w-0 h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs text-[#111318] placeholder:text-neutral-400 focus:border-[#111318] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void handleSearch()}
          disabled={loading}
          className="h-10 px-3.5 rounded-lg bg-[#111318] hover:bg-black disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          جستجوی وب
        </button>
      </div>

      {error && <p className="text-[11px] text-red-600">{error}</p>}

      {!loading && searched && results.length === 0 && !error && (
        <p className="text-[11px] text-[#5B6270]">
          تصویر مرتبطی پیدا نشد؛ یک عبارت کوتاه‌تر یا انگلیسی امتحان کنید.
        </p>
      )}

      {results.length > 0 && (
        <div className={`grid ${compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6'} gap-2`}>
          {results.map((item) => {
            const active = selectedUrl === item.imageUrl;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.imageUrl)}
                title={`${item.title} (${item.source})`}
                className={`group relative aspect-[4/3] rounded-lg overflow-hidden border-2 bg-neutral-100 cursor-pointer transition-all ${
                  active ? 'border-[#C81E2B]' : 'border-transparent hover:border-neutral-300'
                }`}
              >
                <img
                  src={item.thumbUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1 py-0.5 text-[9px] text-white/95 truncate text-right">
                  {item.source}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
