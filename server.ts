import 'dotenv/config';
import dns from 'node:dns/promises';
import express from 'express';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DAHL_BASE_URL = 'https://inference.dahl.global/v1';
const FALLBACK_MODEL_LIST = [
  'zai-org/GLM-5.3-Flash',
  'deepseek-ai/DeepSeek-V4-Flash-0731',
  'MiniMaxAI/MiniMax-M2.7',
];
const UNAVAILABLE_MODELS = new Set([
  'Qwen/Qwen3.8-Flash-Next',
  'moonshotai/Kimi-K2.6',
  'zai-org/GLM-5.2-FP8',
]);
const DEFAULT_DAHL_MODEL = process.env.DAHL_MODEL?.trim() || FALLBACK_MODEL_LIST[0];
const DAHL_ATTEMPT_TIMEOUT_MS = 35_000;

const TONE_LABELS: Record<string, string> = {
  breaking: 'خبر فوری، کوتاه، کوبنده و دقیق بدون اغراق زرد',
  editorial: 'رسمی و حرفه‌ای مثل تحریریه خبرگزاری‌های معتبر',
  analytical: 'تحلیلی، عمیق و نکته‌سنج با نگاه اقتصادی و اجتماعی',
  conversational: 'صمیمی اما معتبر، مناسب مخاطب اینستاگرام و شبکه‌های اجتماعی',
};

const HUMAN_JOURNALIST_SYSTEM = `
شما یک سردبیر ارشد باسابقه در یک تحریریه معتبر فارسی‌زبان هستید.
وظیفه شما تبدیل یادداشت یا خلاصه خام کاربر به متن خبری حرفه‌ای، دقیق، خوش‌خوان و کاملاً طبیعی است؛ به‌طوری که هیچ مخاطبی حس نکند متن را هوش مصنوعی نوشته است.

قوانین طلایی لحن انسانی (بسیار مهم):
1. مطلقاً از کلیشه‌های تکراری و ماشینی مثل «در دنیای امروز»، «شایان ذکر است»، «لازم به ذکر است»، «در نهایت»، «به طور خلاصه»، «نقش بسزایی»، «چشم‌انداز»، «تحولی شگرف»، «در راستای»، «گامی مهم»، «با توجه به اینکه» استفاده نکنید.
2. جمله‌ها کوتاه، مستقیم، با فعل‌های دقیق و ریتم طبیعی باشند (ترکیب جمله کوتاه و متوسط، مثل نوشته‌های روزنامه‌نگاران واقعی).
3. به جای صفت‌های تبلیغاتی و کلی، از عدد، نسبت، زاویه خبری مشخص و فعل‌های کنشی استفاده کنید. اگر در یادداشت کاربر عدد یا آمار دقیقی نیامده، عدد خیالی اختراع نکنید؛ بلکه زاویه خبری، پیامد یا پرسش کلیدی را دقیق بنویسید.
4. علائم نگارشی فارسی (نیم‌فاصله درست، گیومه «»، ویرگول فارسی ،) را دقیق رعایت کنید.
5. از هشتگ‌های شلوغ یا ایموجی در متن تیتر و بدنه پرهیز کنید.
6. تیتر باید کنجکاوی‌برانگیز اما بدون زردنویسی باشد و در نگاه اول روی تصویر گوشی خوانا بماند.
7. برای کاروسل، هر اسلاید یک ایده مستقل و پیوسته داشته باشد تا مخاطب ترغیب شود ورق بزند.
8. فقط یک شیء JSON معتبر برگردانید و هیچ توضیح اضافه‌ای بیرون از JSON ننویسید.
`.trim();

function isTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: unknown; message?: unknown; cause?: { name?: unknown; message?: unknown } };
  const name = typeof err.name === 'string' ? err.name : '';
  const message = typeof err.message === 'string' ? err.message : '';
  const causeName = typeof err.cause?.name === 'string' ? err.cause.name : '';
  const causeMessage = typeof err.cause?.message === 'string' ? err.cause.message : '';
  if (name === 'TimeoutError' || name === 'AbortError' || causeName === 'TimeoutError' || causeName === 'AbortError') {
    return true;
  }
  return /timed?\s*out|aborted due to timeout|operation was aborted/i.test(`${message} ${causeMessage}`);
}

function extractMessageText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') {
          return part.text;
        }
        return '';
      })
      .join('');
  }
  return '';
}

function stripThinkingAndExtractJson(raw: string): Record<string, unknown> {
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fencedMatch = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : withoutThink;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  const slice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? candidate.slice(firstBrace, lastBrace + 1)
      : candidate;
  return JSON.parse(slice) as Record<string, unknown>;
}

async function resolveAvailableModels(): Promise<string[]> {
  try {
    const res = await fetch(`${DAHL_BASE_URL}/models`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return FALLBACK_MODEL_LIST;
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const ids = (data.data ?? [])
      .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
      .filter((id) => Boolean(id) && !UNAVAILABLE_MODELS.has(id));
    return ids.length > 0 ? ids : FALLBACK_MODEL_LIST;
  } catch {
    return FALLBACK_MODEL_LIST;
  }
}

async function callDahlChatCompletion(
  apiKey: string,
  model: string,
  format: 'story' | 'carousel',
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: boolean; status: number; text: string; timedOut?: boolean; error?: string }> {
  try {
    const response = await fetch(`${DAHL_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.65,
        max_tokens: format === 'carousel' ? 2200 : 1200,
        stream: false,
      }),
      signal: AbortSignal.timeout(DAHL_ATTEMPT_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      return { ok: false, status: response.status, text: '', error: errBody };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = extractMessageText(data.choices?.[0]?.message?.content);
    return { ok: true, status: response.status, text: content };
  } catch (err) {
    if (isTimeoutError(err)) {
      return { ok: false, status: 504, text: '', timedOut: true, error: 'timeout' };
    }
    throw err;
  }
}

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
];

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    return (
      normalized === '::1' ||
      normalized === '::' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80') ||
      normalized.startsWith('::ffff:127.') ||
      normalized.startsWith('::ffff:10.') ||
      normalized.startsWith('::ffff:192.168.') ||
      normalized.startsWith('::ffff:169.254.')
    );
  }
  return true;
}

function isBlockedHostName(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!lower || lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  if (net.isIP(lower)) return isPrivateOrLocalIp(lower);
  return false;
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && !isBlockedHostName(u.hostname);
  } catch {
    return false;
  }
}

function isBlockedStockHost(raw: string): boolean {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return BLOCKED_STOCK_HOSTS.some((b) => host.includes(b));
  } catch {
    return true;
  }
}

interface ServerImageResult {
  id: string;
  title: string;
  imageUrl: string;
  thumbUrl: string;
  source: string;
  width?: number;
  height?: number;
}

async function searchDuckDuckGoImages(query: string, limit: number): Promise<ServerImageResult[]> {
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
  try {
    const landing = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`,
      { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(7000) },
    );
    if (!landing.ok) return [];
    const html = await landing.text();
    const match = html.match(/vqd=['"]?([0-9-]+)['"]?/);
    if (!match?.[1]) return [];
    const vqd = match[1];

    const res = await fetch(
      `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${encodeURIComponent(vqd)}&f=,,,&p=1`,
      {
        headers: { 'User-Agent': ua, Referer: 'https://duckduckgo.com/' },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        title?: string;
        image?: string;
        thumbnail?: string;
        source?: string;
        width?: number;
        height?: number;
      }>;
    };
    const out: ServerImageResult[] = [];
    for (const [idx, item] of (data.results ?? []).entries()) {
      const img = item.image?.trim() || '';
      if (!isSafeHttpsUrl(img) || isBlockedStockHost(img)) continue;
      if (/\.(svg|gif)(\?|$)/i.test(img)) continue;
      out.push({
        id: `ddg-${idx}-${img.slice(-12)}`,
        title: (item.title || query).trim(),
        imageUrl: img,
        thumbUrl: isSafeHttpsUrl(item.thumbnail || '') ? String(item.thumbnail) : img,
        source: 'جستجوی وب',
        width: item.width,
        height: item.height,
      });
      if (out.length >= limit * 2) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function searchWikipediaImagesServer(
  query: string,
  lang: 'fa' | 'en',
  limit: number,
): Promise<ServerImageResult[]> {
  try {
    const endpoint =
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json` +
      `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${Math.min(10, limit * 2)}` +
      `&prop=pageimages&piprop=thumbnail|original&pithumbsize=1200`;
    const res = await fetch(endpoint, {
      headers: { 'User-Agent': 'TitrNegarNewsStudio/1.0 (editorial image search)' },
      signal: AbortSignal.timeout(7000),
    });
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
    const out: ServerImageResult[] = [];
    for (const p of Object.values(data.query?.pages ?? {})) {
      const thumb = p.thumbnail?.source || '';
      const orig = p.original?.source || '';
      const url = orig && !/\.svg(\?|$)/i.test(orig) ? orig : thumb;
      if (!isSafeHttpsUrl(url) || /\.svg(\?|$)/i.test(url)) continue;
      if (/placeholder|logo|icon|flag_of/i.test(url)) continue;
      out.push({
        id: `wiki-${lang}-${p.pageid ?? out.length}`,
        title: p.title || query,
        imageUrl: url,
        thumbUrl: isSafeHttpsUrl(thumb) && !/\.svg(\?|$)/i.test(thumb) ? thumb : url,
        source: lang === 'fa' ? 'ویکی‌پدیا فارسی' : 'ویکی‌پدیا',
        width: p.thumbnail?.width || p.original?.width,
        height: p.thumbnail?.height || p.original?.height,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function searchOpenverseImagesServer(query: string, limit: number): Promise<ServerImageResult[]> {
  try {
    const res = await fetch(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${Math.min(10, limit)}`,
      { signal: AbortSignal.timeout(7000) },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        id?: string;
        title?: string;
        url?: string;
        thumbnail?: string;
        source?: string;
        width?: number;
        height?: number;
      }>;
    };
    return (data.results ?? [])
      .filter((r) => isSafeHttpsUrl(r.url || '') && !isBlockedStockHost(r.url || ''))
      .map((r, idx) => ({
        id: `ov-${r.id ?? idx}`,
        title: (r.title || query).trim(),
        imageUrl: String(r.url),
        thumbUrl: isSafeHttpsUrl(r.thumbnail || '') ? String(r.thumbnail) : String(r.url),
        source: 'اوپن‌ورس',
        width: r.width,
        height: r.height,
      }));
  } catch {
    return [];
  }
}

function dedupeServerImages(items: ServerImageResult[], limit: number): ServerImageResult[] {
  const seen = new Set<string>();
  const out: ServerImageResult[] = [];
  for (const item of items) {
    const key = item.imageUrl.split('?')[0].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/images/search', async (req, res) => {
    const qRaw = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw) ? Math.min(12, Math.max(1, Math.round(limitRaw))) : 6;
    const query = qRaw.replace(/[«»"'`]/g, ' ').replace(/\s+/g, ' ').trim();

    if (query.length < 2) {
      res.status(400).json({ error: 'عبارت جستجوی تصویر خیلی کوتاه است.', results: [] });
      return;
    }

    const hasPersian = /[\u0600-\u06FF]/.test(query);
    const [ddgResults, wikiResults] = await Promise.all([
      searchDuckDuckGoImages(query, limit),
      searchWikipediaImagesServer(query, hasPersian ? 'fa' : 'en', limit),
    ]);

    let combined = dedupeServerImages([...ddgResults, ...wikiResults], limit);
    if (combined.length < Math.min(3, limit)) {
      const ovResults = await searchOpenverseImagesServer(query, limit);
      combined = dedupeServerImages([...combined, ...ovResults], limit);
    }

    res.json({ query, results: combined });
  });

  app.get('/api/images/proxy', async (req, res) => {
    const targetRaw = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!isSafeHttpsUrl(targetRaw)) {
      res.status(400).json({ error: 'آدرس تصویر معتبر نیست.' });
      return;
    }
    try {
      const parsed = new URL(targetRaw);
      const resolved = await dns.lookup(parsed.hostname, { all: true });
      if (resolved.length === 0 || resolved.some((entry) => isPrivateOrLocalIp(entry.address))) {
        res.status(403).json({ error: 'دسترسی به این نشانی مجاز نیست.' });
        return;
      }

      const upstream = await fetch(targetRaw, {
        headers: { 'User-Agent': 'TitrNegarNewsStudio/1.0' },
        redirect: 'manual',
        signal: AbortSignal.timeout(10_000),
      });
      if (!upstream.ok) {
        res.status(502).json({ error: 'دریافت تصویر ناموفق بود.' });
        return;
      }
      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/') || contentType.includes('svg')) {
        res.status(415).json({ error: 'فرمت فایل تصویری مجاز نیست.' });
        return;
      }
      const len = Number(upstream.headers.get('content-length') || 0);
      if (len > 8 * 1024 * 1024) {
        res.status(413).json({ error: 'حجم تصویر بیشتر از حد مجاز است.' });
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.length > 8 * 1024 * 1024) {
        res.status(413).json({ error: 'حجم تصویر بیشتر از حد مجاز است.' });
        return;
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buffer);
    } catch {
      res.status(502).json({ error: 'دریافت تصویر با خطا مواجه شد.' });
    }
  });

  app.post('/api/ai/write-news', async (req, res) => {
    const body = req.body as {
      summary?: unknown;
      tone?: unknown;
      format?: unknown;
      mediaName?: unknown;
      slideCount?: unknown;
      sourceHint?: unknown;
      model?: unknown;
    };

    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    const toneKey = typeof body.tone === 'string' && TONE_LABELS[body.tone] ? body.tone : 'editorial';
    const format = body.format === 'carousel' ? 'carousel' : 'story';
    const mediaName =
      typeof body.mediaName === 'string' && body.mediaName.trim() ? body.mediaName.trim() : 'رسانه خبری';
    const slideCountRaw = Number(body.slideCount);
    const slideCount = Number.isFinite(slideCountRaw)
      ? Math.min(7, Math.max(3, Math.round(slideCountRaw)))
      : 5;
    const sourceHint = typeof body.sourceHint === 'string' ? body.sourceHint.trim() : '';
    const requestedModel =
      typeof body.model === 'string' && body.model.trim() ? body.model.trim() : DEFAULT_DAHL_MODEL;

    if (summary.length < 10) {
      res.status(400).json({
        error: 'لطفاً خلاصه یا سرنخ خبر را حداقل در یک جمله کامل (حداقل ۱۰ کاراکتر) بنویسید.',
      });
      return;
    }

    const apiKey = process.env.DAHL_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'کلید DAHL_API_KEY در تنظیمات Secrets تعریف نشده است. لطفاً آن را اضافه کنید.',
      });
      return;
    }

    const toneInstruction = TONE_LABELS[toneKey];

    const userPrompt =
      format === 'story'
        ? `
رسانه: ${mediaName}
لحن درخواستی: ${toneInstruction}
${sourceHint ? `منبع یادداشت: ${sourceHint}` : ''}
یادداشت خام کاربر:
«${summary}»

بر اساس این یادداشت، متن کامل و حرفه‌ای برای یک استوری خبری عمودی (۹:۱۶) بنویس و فقط یک شیء JSON دقیقاً با این کلیدها برگردان:
{
  "kicker": "روتیتر کوتاه ۲ تا ۴ کلمه‌ای",
  "headline": "تیتر اصلی قوی و خوانا بین ۶ تا ۱۳ کلمه",
  "body": "توضیح مکمل کوتاه و پخته بین ۲۰ تا ۴۲ کلمه با لحن کاملاً انسانی",
  "statValue": "اگر عددی یا درصدی در یادداشت هست همان را کوتاه بنویس، وگرنه رشته خالی",
  "statLabel": "توضیح بسیار کوتاه برای عدد بالا، وگرنه رشته خالی",
  "source": "منبع پیشنهادی کوتاه",
  "caption": "متن مکمل کوتاه برای اشتراک‌گذاری",
  "imageQuery": "2 to 4 concise English keywords for finding a real editorial news photo of this topic"
}
`.trim()
        : `
رسانه: ${mediaName}
لحن درخواستی: ${toneInstruction}
تعداد اسلاید: دقیقاً ${slideCount} اسلاید
${sourceHint ? `منبع یادداشت: ${sourceHint}` : ''}
یادداشت خام کاربر:
«${summary}»

بر اساس این یادداشت، یک پست کاروسل خبری حرفه‌ای دقیقاً در ${slideCount} اسلاید طراحی کن:
- اسلاید اول حتماً layout: "cover" باشد.
- اسلایدهای میانی ترکیبی از "body" و در صورت نیاز "stat" یا "quote" باشند.
- اسلاید آخر حتماً layout: "cta" باشد با جمع‌بندی کوتاه و دعوت محترمانه به خواندن یا گفت‌وگو.
فقط یک شیء JSON دقیقاً با این ساختار برگردان:
{
  "kicker": "موضوع اصلی پرونده",
  "caption": "کپشن طبیعی و کوتاه برای اینستاگرام",
  "imageQuery": "2 to 4 concise English keywords for finding a real editorial news photo of this topic",
  "slides": [
    {
      "layout": "cover",
      "kicker": "روتیتر کوتاه",
      "headline": "تیتر اسلاید",
      "body": "متن کوتاه و خوش‌خوان اسلاید",
      "statValue": "",
      "statLabel": ""
    }
  ]
}
`.trim();

    try {
      const initialModel = UNAVAILABLE_MODELS.has(requestedModel)
        ? DEFAULT_DAHL_MODEL
        : requestedModel;
      let modelUsed = initialModel;

      let result = await callDahlChatCompletion(
        apiKey,
        initialModel,
        format,
        HUMAN_JOURNALIST_SYSTEM,
        userPrompt,
      );

      // If requested model timed out, wasn't found, or returned 5xx, try one other active model
      if (!result.ok && (result.timedOut || result.status === 404 || result.status >= 500)) {
        const availableModels = await resolveAvailableModels();
        const fallbackModel = availableModels.find((m) => m !== initialModel) ?? null;
        if (fallbackModel) {
          console.warn(
            `Dahl model ${initialModel} failed (${result.timedOut ? 'timeout' : result.status}); retrying with ${fallbackModel}`,
          );
          modelUsed = fallbackModel;
          result = await callDahlChatCompletion(
            apiKey,
            fallbackModel,
            format,
            HUMAN_JOURNALIST_SYSTEM,
            userPrompt,
          );
        }
      }

      if (!result.ok) {
        if (result.timedOut) {
          console.warn(`Dahl API timed out on ${modelUsed}`);
          res.status(504).json({
            error:
              'پاسخ‌دهی مدل‌های سرویس Dahl بیش از حد طول کشید. لطفاً چند لحظه بعد دوباره امتحان کنید یا مدل دیگری مثل GLM-5.3-Flash یا DeepSeek-V4-Flash انتخاب کنید.',
          });
          return;
        }
        console.error('Dahl API error:', result.status, result.error?.slice(0, 300));
        if (result.status === 401 || result.status === 403) {
          res.status(result.status).json({
            error: 'کلید دسترسی Dahl معتبر نیست یا دسترسی ندارد. لطفاً DAHL_API_KEY را در Secrets بررسی کنید.',
          });
          return;
        }
        if (result.status === 402 || result.status === 429) {
          res.status(result.status).json({
            error: 'موجودی توکن کلید Dahl تمام شده یا محدودیت درخواست فعال است. در پنل inference.dahl.global/account توکن به کلید تخصیص دهید.',
          });
          return;
        }
        res.status(502).json({
          error: 'سرویس هوشمند Dahl پاسخ معتبری برنگرداند. لطفاً چند لحظه بعد دوباره امتحان کنید.',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = stripThinkingAndExtractJson(result.text);
      } catch {
        res.status(502).json({
          error: 'پاسخ دریافت‌شده از مدل قابل خواندن نبود. دوباره تلاش کنید یا مدل دیگری انتخاب کنید.',
        });
        return;
      }

      res.json({ format, modelUsed, result: parsed });
    } catch (error) {
      if (isTimeoutError(error)) {
        console.warn('Dahl API timed out (outer handler)');
        res.status(504).json({
          error:
            'پاسخ‌دهی مدل‌های سرویس Dahl بیش از حد طول کشید. لطفاً چند لحظه بعد دوباره امتحان کنید یا مدل دیگری انتخاب کنید.',
        });
        return;
      }
      const message = error instanceof Error ? error.message : 'خطای نامشخص در ارتباط با سرویس هوش مصنوعی';
      console.error('AI writer error:', message);
      res.status(500).json({
        error: 'در حال حاضر پردازش پاسخ نویسنده هوشمند با خطا مواجه شد. دوباره تلاش کنید.',
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TitrNegar server listening on http://localhost:${PORT}`);
  });
}

startServer();
