import type { WebImageResult } from '../types';

const BLOCKED_STOCK_HOSTS = [
  'shutterstock.com',
  'dreamstime.com',
  'istockphoto.com',
  'gettyimages.com',
  'alamy.com',
  '123rf.com',
  'depositphotos.com',
  'vecteezy.com',
  'stockcake.com',
  'ftcdn.net',
  'stock.adobe.com',
  'bigstockphoto.com',
  'canstockphoto.com',
  'dreamstime',
  'istock',
];

export function isSafeImageUrl(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isBlockedStockHost(raw: string): boolean {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return BLOCKED_STOCK_HOSTS.some((blocked) => host.includes(blocked));
  } catch {
    return true;
  }
}

export function buildImageSearchQuery(candidates: Array<string | undefined | null>): string {
  for (const raw of candidates) {
    const cleaned = (raw ?? '')
      .replace(/[«»"'`.,!?؟،؛:()[\]{}]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length >= 3) {
      return cleaned.split(' ').slice(0, 6).join(' ');
    }
  }
  return '';
}

export function dedupeImageResults(items: WebImageResult[], limit = 8): WebImageResult[] {
  const seen = new Set<string>();
  const out: WebImageResult[] = [];
  for (const item of items) {
    if (!isSafeImageUrl(item.imageUrl) || isBlockedStockHost(item.imageUrl)) continue;
    const key = item.imageUrl.split('?')[0].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ...item,
      thumbUrl: isSafeImageUrl(item.thumbUrl) ? item.thumbUrl : item.imageUrl,
    });
    if (out.length >= limit) break;
  }
  return out;
}

export function getProxiedImageUrl(rawUrl: string): string {
  if (!isSafeImageUrl(rawUrl)) return rawUrl;
  return `/api/images/proxy?url=${encodeURIComponent(rawUrl)}`;
}

async function searchWikipediaDirect(
  query: string,
  lang: 'fa' | 'en',
  limit: number,
): Promise<WebImageResult[]> {
  const endpoint =
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
    `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${Math.min(12, limit * 2)}` +
    `&prop=pageimages&piprop=thumbnail|original&pithumbsize=1200`;

  const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid?: number;
          title?: string;
          thumbnail?: { source?: string; width?: number; height?: number };
          original?: { source?: string; width?: number; height?: number };
        }
      >;
    };
  };

  const pages = Object.values(data.query?.pages ?? {});
  const out: WebImageResult[] = [];
  for (const p of pages) {
    const thumb = p.thumbnail?.source || '';
    const orig = p.original?.source || '';
    const url = orig && !orig.toLowerCase().endsWith('.svg') ? orig : thumb;
    if (!url || url.toLowerCase().endsWith('.svg')) continue;
    if (url.toLowerCase().includes('placeholder') || url.toLowerCase().includes('logo')) continue;
    out.push({
      id: `wiki-${lang}-${p.pageid ?? out.length}`,
      title: p.title || query,
      imageUrl: url,
      thumbUrl: thumb && !thumb.toLowerCase().endsWith('.svg') ? thumb : url,
      source: lang === 'fa' ? 'ویکی‌پدیا فارسی' : 'ویکی‌پدیا',
      width: p.thumbnail?.width || p.original?.width,
      height: p.thumbnail?.height || p.original?.height,
    });
  }
  return out;
}

export async function searchNewsImages(query: string, limit = 6): Promise<WebImageResult[]> {
  const cleaned = buildImageSearchQuery([query]);
  if (!cleaned) return [];

  // Primary path: keyless backend web search (DuckDuckGo + Wikipedia + Openverse)
  try {
    const apiBase = import.meta.env.VITE_AI_API_URL
      ? import.meta.env.VITE_AI_API_URL.replace(/\/api\/ai\/write-news\/?$/, '')
      : '';
    const endpoint = `${apiBase}/api/images/search?q=${encodeURIComponent(cleaned)}&limit=${limit}`;
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(12000) });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { results?: WebImageResult[] };
      if (Array.isArray(data.results) && data.results.length > 0) {
        return dedupeImageResults(data.results, limit);
      }
    }
  } catch {
    // Static hosting (GitHub Pages) or backend unavailable — fall back to CORS-enabled Wikipedia search
  }

  const hasPersian = /[\u0600-\u06FF]/.test(cleaned);
  try {
    const [primary, secondary] = await Promise.all([
      searchWikipediaDirect(cleaned, hasPersian ? 'fa' : 'en', limit),
      searchWikipediaDirect(cleaned, hasPersian ? 'en' : 'fa', Math.max(3, Math.ceil(limit / 2))),
    ]);
    return dedupeImageResults([...primary, ...secondary], limit);
  } catch {
    return [];
  }
}
