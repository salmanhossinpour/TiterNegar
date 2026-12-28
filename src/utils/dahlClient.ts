import type { AICarouselResult, AIStoryResult, WriterTone } from '../types';

export const DAHL_BASE_URL = 'https://inference.dahl.global/v1';

export interface DahlModelInfo {
  id: string;
  shortName: string;
  context: string;
  noteFa: string;
  status: 'active' | 'soon' | 'retired';
}

export const DAHL_MODEL_CATALOG: DahlModelInfo[] = [
  {
    id: 'zai-org/GLM-5.3-Flash',
    shortName: 'GLM-5.3-Flash',
    context: '400K',
    noteFa: 'سریع و عمومی با استدلال (پیشنهادی)',
    status: 'active',
  },
  {
    id: 'deepseek-ai/DeepSeek-V4-Flash-0731',
    shortName: 'DeepSeek-V4-Flash',
    context: '400K',
    noteFa: 'سریع با استدلال و تحلیل',
    status: 'active',
  },
  {
    id: 'MiniMaxAI/MiniMax-M2.7',
    shortName: 'MiniMax-M2.7',
    context: '180K',
    noteFa: 'پیش‌فرض Dahl — گفت‌وگو و کدنویسی',
    status: 'active',
  },
  {
    id: 'Qwen/Qwen3.8-Flash-Next',
    shortName: 'Qwen3.8-Flash-Next',
    context: '256K',
    noteFa: 'به‌زودی — هنوز فعال نشده',
    status: 'soon',
  },
  {
    id: 'moonshotai/Kimi-K2.6',
    shortName: 'Kimi-K2.6',
    context: '256K',
    noteFa: 'غیرفعال‌شده روی Dahl',
    status: 'retired',
  },
  {
    id: 'zai-org/GLM-5.2-FP8',
    shortName: 'GLM-5.2-FP8',
    context: '1.0M',
    noteFa: 'غیرفعال‌شده روی Dahl',
    status: 'retired',
  },
];

const MODEL_META_BY_ID = new Map(DAHL_MODEL_CATALOG.map((m) => [m.id, m]));

export const DEFAULT_DAHL_MODELS: string[] = DAHL_MODEL_CATALOG
  .filter((m) => m.status === 'active')
  .map((m) => m.id);

export function getDahlModelLabel(modelId: string): string {
  const info = MODEL_META_BY_ID.get(modelId);
  if (!info) return modelId;
  if (info.status === 'soon') return `${info.shortName} (به‌زودی)`;
  if (info.status === 'retired') return `${info.shortName} (غیرفعال)`;
  if (info.id === 'zai-org/GLM-5.3-Flash') return `${info.shortName} (سریع و پیشنهادی)`;
  if (info.id === 'deepseek-ai/DeepSeek-V4-Flash-0731') return `${info.shortName} (سریع و تحلیلی)`;
  return info.shortName;
}

export function getDahlModelInfo(modelId: string): DahlModelInfo | undefined {
  return MODEL_META_BY_ID.get(modelId);
}

export function isDahlModelAvailable(modelId: string): boolean {
  const info = MODEL_META_BY_ID.get(modelId);
  return !info || info.status === 'active';
}

export const DAHL_STORAGE_KEYS = {
  apiKey: 'titrnegar_dahl_api_key_v1',
  model: 'titrnegar_dahl_model_v1',
};

export const DAHL_ATTEMPT_TIMEOUT_MS = 35_000;

const TONE_LABELS: Record<WriterTone, string> = {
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

export function isTimeoutError(error: unknown): boolean {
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

export function pickFallbackModel(
  availableModels: string[],
  attemptedModels: string[],
): string | null {
  const attempted = new Set(attemptedModels.map((m) => m.trim()));
  const next = availableModels.find((m) => {
    const id = m.trim();
    return Boolean(id) && !attempted.has(id) && isDahlModelAvailable(id);
  });
  return next ? next.trim() : null;
}

export function extractMessageText(content: unknown): string {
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

export function stripThinkingAndExtractJson(raw: string): Record<string, unknown> {
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fencedMatch = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : withoutThink;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  const slice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? candidate.slice(firstBrace, lastBrace + 1)
      : candidate;
  try {
    return JSON.parse(slice) as Record<string, unknown>;
  } catch {
    throw new Error('پاسخ دریافت‌شده از مدل قابل خواندن نبود. دوباره تلاش کنید یا مدل دیگری انتخاب کنید.');
  }
}

export function buildDahlRequestBody(params: {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  format: 'story' | 'carousel';
}): Record<string, unknown> {
  return {
    model: params.model.trim() || DEFAULT_DAHL_MODELS[0],
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
    temperature: 0.65,
    max_tokens: params.format === 'carousel' ? 2200 : 1200,
    stream: false,
  };
}

export function getTimeoutFriendlyMessage(): string {
  return 'پاسخ‌دهی مدل‌های سرویس Dahl بیش از حد طول کشید. لطفاً چند لحظه بعد دوباره امتحان کنید یا مدل دیگری از لیست انتخاب کنید.';
}

export async function fetchDahlModels(): Promise<string[]> {
  try {
    const res = await fetch(`${DAHL_BASE_URL}/models`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return DEFAULT_DAHL_MODELS;
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const ids = (data.data ?? [])
      .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
      .filter((id) => Boolean(id) && MODEL_META_BY_ID.get(id)?.status !== 'retired');
    if (ids.length === 0) return DEFAULT_DAHL_MODELS;
    // Prioritize known active models in recommended order, keeping any new live models after them
    const orderedKnown = DEFAULT_DAHL_MODELS.filter((id) => ids.includes(id));
    const extras = ids.filter((id) => !orderedKnown.includes(id));
    return [...orderedKnown, ...extras];
  } catch {
    return DEFAULT_DAHL_MODELS;
  }
}

export interface DirectDahlParams {
  apiKey: string;
  model: string;
  availableModels?: string[];
  summary: string;
  sourceHint: string;
  tone: WriterTone;
  format: 'story' | 'carousel';
  mediaName: string;
  slideCount: number;
}

type AttemptResult =
  | { ok: true; text: string; modelUsed: string }
  | { ok: false; status: number; timedOut: boolean };

async function callSingleDahlModel(
  apiKey: string,
  model: string,
  userPrompt: string,
  format: 'story' | 'carousel',
): Promise<AttemptResult> {
  try {
    const response = await fetch(`${DAHL_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify(
        buildDahlRequestBody({
          model,
          systemPrompt: HUMAN_JOURNALIST_SYSTEM,
          userPrompt,
          format,
        }),
      ),
      signal: AbortSignal.timeout(DAHL_ATTEMPT_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { ok: false, status: response.status, timedOut: false };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = extractMessageText(data.choices?.[0]?.message?.content);
    return { ok: true, text: content, modelUsed: model };
  } catch (err) {
    if (isTimeoutError(err)) {
      return { ok: false, status: 504, timedOut: true };
    }
    throw err;
  }
}

export async function generateNewsWithDahl(
  params: DirectDahlParams,
): Promise<AIStoryResult | AICarouselResult> {
  const toneInstruction = TONE_LABELS[params.tone] || TONE_LABELS.editorial;
  const mediaName = params.mediaName.trim() || 'رسانه خبری';

  const userPrompt =
    params.format === 'story'
      ? `
رسانه: ${mediaName}
لحن درخواستی: ${toneInstruction}
${params.sourceHint ? `منبع یادداشت: ${params.sourceHint}` : ''}
یادداشت خام کاربر:
«${params.summary}»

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
تعداد اسلاید: دقیقاً ${params.slideCount} اسلاید
${params.sourceHint ? `منبع یادداشت: ${params.sourceHint}` : ''}
یادداشت خام کاربر:
«${params.summary}»

بر اساس این یادداشت، یک پست کاروسل خبری حرفه‌ای دقیقاً در ${params.slideCount} اسلاید طراحی کن:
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

  const primaryModel = params.model.trim() || DEFAULT_DAHL_MODELS[0];
  let result = await callSingleDahlModel(params.apiKey, primaryModel, userPrompt, params.format);

  // Retry once on another available model if the first model timed out, is missing, or returned 5xx
  if (!result.ok && (result.timedOut || result.status === 404 || result.status >= 500)) {
    const candidates =
      params.availableModels && params.availableModels.length > 0
        ? params.availableModels
        : await fetchDahlModels();
    const fallbackModel = pickFallbackModel(
      candidates.length > 0 ? candidates : DEFAULT_DAHL_MODELS,
      [primaryModel],
    );
    if (fallbackModel) {
      result = await callSingleDahlModel(params.apiKey, fallbackModel, userPrompt, params.format);
    }
  }

  if (!result.ok) {
    if (result.timedOut) {
      throw new Error(getTimeoutFriendlyMessage());
    }
    if (result.status === 401 || result.status === 403) {
      throw new Error('کلید API واردشده معتبر نیست یا دسترسی ندارد. کلید Dahl خود را بررسی کنید.');
    }
    if (result.status === 402 || result.status === 429) {
      throw new Error(
        'موجودی توکن این کلید تمام شده یا محدودیت درخواست فعال است. در پنل inference.dahl.global/account توکن به کلید تخصیص دهید.',
      );
    }
    if (result.status === 404) {
      throw new Error('مدل انتخاب‌شده در دسترس نیست. لطفاً مدل دیگری از لیست انتخاب کنید.');
    }
    throw new Error('سرویس هوشمند Dahl پاسخ معتبری برنگرداند. لطفاً دوباره امتحان کنید.');
  }

  if (!result.text.trim()) {
    throw new Error('پاسخی از مدل دریافت نشد. دوباره تلاش کنید یا مدل دیگری انتخاب کنید.');
  }

  return stripThinkingAndExtractJson(result.text) as unknown as AIStoryResult | AICarouselResult;
}
