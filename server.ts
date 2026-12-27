import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DAHL_BASE_URL = 'https://inference.dahl.global/v1';
const DEFAULT_DAHL_MODEL = process.env.DAHL_MODEL?.trim() || 'MiniMaxAI/MiniMax-M2.7';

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

async function resolveFallbackModel(): Promise<string | null> {
  try {
    const res = await fetch(`${DAHL_BASE_URL}/models`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const firstId = data.data?.find((m) => typeof m.id === 'string' && m.id.trim())?.id;
    return firstId ?? null;
  } catch {
    return null;
  }
}

async function callDahlChatCompletion(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: boolean; status: number; text: string; error?: string }> {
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
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    return { ok: false, status: response.status, text: '', error: errBody };
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? '';
  return { ok: true, status: response.status, text: content };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/write-news', async (req, res) => {
    const body = req.body as {
      summary?: unknown;
      tone?: unknown;
      format?: unknown;
      mediaName?: unknown;
      slideCount?: unknown;
      sourceHint?: unknown;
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
  "caption": "متن مکمل کوتاه برای اشتراک‌گذاری"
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
      let result = await callDahlChatCompletion(
        apiKey,
        DEFAULT_DAHL_MODEL,
        HUMAN_JOURNALIST_SYSTEM,
        userPrompt,
      );

      // If configured model isn't found on Dahl, discover an active model automatically
      if (!result.ok && result.status === 404) {
        const fallbackModel = await resolveFallbackModel();
        if (fallbackModel && fallbackModel !== DEFAULT_DAHL_MODEL) {
          result = await callDahlChatCompletion(
            apiKey,
            fallbackModel,
            HUMAN_JOURNALIST_SYSTEM,
            userPrompt,
          );
        }
      }

      if (!result.ok) {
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

      const parsed = stripThinkingAndExtractJson(result.text);
      res.json({ format, result: parsed });
    } catch (error) {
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
