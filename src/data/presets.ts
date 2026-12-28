import type {
  BrandKit,
  CarouselDeck,
  CarouselThemeMeta,
  StoryDraft,
  StoryTemplateMeta,
} from '../types';
import { getTodayPersianLabel } from '../utils/newsLogic';
import urbanEconomyImg from '../assets/images/news_urban_economy_1798388631847.jpg';
import techSummitImg from '../assets/images/news_tech_summit_1798388631489.jpg';
import portTradeImg from '../assets/images/news_port_trade_1798388632593.jpg';
import cityTransitImg from '../assets/images/news_city_transit_1798388632647.jpg';

export const EDITORIAL_PHOTOS = [
  {
    id: 'economy',
    label: 'منطقه مالی',
    url: urbanEconomyImg,
  },
  {
    id: 'tech',
    label: 'نشست فناوری',
    url: techSummitImg,
  },
  {
    id: 'port',
    label: 'تجارت بندری',
    url: portTradeImg,
  },
  {
    id: 'transit',
    label: 'حمل‌ونقل شهری',
    url: cityTransitImg,
  },
];

export const BRAND_COLOR_PRESETS = [
  { label: 'قرمز تحریریه', hex: '#C81E2B' },
  { label: 'سرمه‌ای خبری', hex: '#1B3A5C' },
  { label: 'سبز اقتصاد', hex: '#15604A' },
  { label: 'کهربایی تیره', hex: '#B45309' },
  { label: 'ذغالی کلاسیک', hex: '#1F2937' },
  { label: 'لاجوردی رسانه', hex: '#2B4C7E' },
];

export const STORY_TEMPLATES: StoryTemplateMeta[] = [
  { id: 'breaking', name: 'خبر فوری', subtitle: 'تصویر تمام‌صفحه با تیتر پرقدرت' },
  { id: 'urgent', name: 'فوری و زنده', subtitle: 'نوار هشدار تحریریه و کادر پرکنتراست' },
  { id: 'editorial', name: 'گزارش تصویری', subtitle: 'کادر سفید کلاسیک تحریریه' },
  { id: 'broadsheet', name: 'صفحه اول', subtitle: 'حس روزنامه چاپی با خطوط دوگانه' },
  { id: 'split', name: 'گزارش ویژه', subtitle: 'قاب‌بندی دوگانه عکس و متن برجسته' },
  { id: 'stat', name: 'آمار و داده', subtitle: 'برجسته‌سازی یک عدد یا درصد کلیدی' },
  { id: 'quote', name: 'نقل قول', subtitle: 'مناسب اظهارنظر کارشناسان و مسئولان' },
  { id: 'digest', name: 'مرور تیترها', subtitle: 'جمع‌بندی سه خبر مهم روز در یک قاب' },
  { id: 'timeline', name: 'گاه‌شمار خبر', subtitle: 'روایت مرحله‌به‌مرحله تحولات یک پرونده' },
];

export const CAROUSEL_THEMES: CarouselThemeMeta[] = [
  {
    id: 'obsidian',
    name: 'تحریریه تیره',
    subtitle: 'کنتراست بالا برای اخبار مهم',
    bg: '#12151C',
    text: '#F8FAFC',
    muted: '#9CA3AF',
    border: '#262B36',
    surface: '#1A1F29',
    isLight: false,
  },
  {
    id: 'paper',
    name: 'روزنامه روشن',
    subtitle: 'تمیز و خوانا شبیه چاپ مدرن',
    bg: '#FFFFFF',
    text: '#111318',
    muted: '#5B6270',
    border: '#E5E7EB',
    surface: '#F6F6F7',
    isLight: true,
  },
  {
    id: 'broadsheet',
    name: 'صفحه کلاسیک',
    subtitle: 'کاغذ گرم روزنامه با خطوط ظریف',
    bg: '#FBF9F5',
    text: '#1C1917',
    muted: '#57534E',
    border: '#D6CEBE',
    surface: '#F2ECE3',
    isLight: true,
    doubleRule: true,
  },
  {
    id: 'diplomatic',
    name: 'سیاسی و رسمی',
    subtitle: 'سرمه‌ای عمیق ویژه اخبار بین‌الملل',
    bg: '#0E1B2E',
    text: '#F8FAFC',
    muted: '#B6C4D6',
    border: '#223552',
    surface: '#14243D',
    isLight: false,
  },
  {
    id: 'economy',
    name: 'بازار و اقتصاد',
    subtitle: 'سبز یشمی تیره ویژه گزارش‌های مالی',
    bg: '#0D1F1B',
    text: '#F4F7F5',
    muted: '#A7BEB7',
    border: '#1E3A33',
    surface: '#132C26',
    isLight: false,
  },
  {
    id: 'crimson',
    name: 'سرمقاله رسمی',
    subtitle: 'کاور تیره با تاکید رنگ برند',
    bg: '#181316',
    text: '#FAF8F8',
    muted: '#B8AEB2',
    border: '#352A2F',
    surface: '#241C20',
    isLight: false,
  },
  {
    id: 'slate',
    name: 'اقتصاد و تحلیل',
    subtitle: 'خنثی، دقیق و مناسب داده',
    bg: '#F1F3F5',
    text: '#111827',
    muted: '#4B5563',
    border: '#D6DBE1',
    surface: '#FFFFFF',
    isLight: true,
  },
  {
    id: 'bulletin',
    name: 'بولتن خبری',
    subtitle: 'سفید خنثی و فشرده شبیه تلکس خبری',
    bg: '#F3F5F8',
    text: '#0F172A',
    muted: '#475569',
    border: '#CBD5E1',
    surface: '#FFFFFF',
    isLight: true,
    doubleRule: true,
  },
];

export const DEFAULT_BRAND_KIT: BrandKit = {
  mediaName: 'روزنامه امروز',
  handle: '@emrooz.news',
  tagline: 'تحلیل بی‌طرف و گزارش سریع',
  website: 'emrooznews.ir',
  accentColor: '#C81E2B',
  secondaryColor: '#111318',
  logoDataUrl: null,
  logoPosition: 'top-right',
  showLogo: true,
  showHandle: true,
  showDate: true,
  fontFamily: 'vazirmatn',
};

export const DEFAULT_STORY_DRAFT: StoryDraft = {
  templateId: 'breaking',
  kicker: 'اقتصاد کلان',
  headline: 'چرا صادرات غیرنفتی از مسیر بنادر جنوبی رکورد تازه‌ای ثبت کرد؟',
  body: 'گزارش‌های گمرک نشان می‌دهد رشد ترانزیت ریلی به اسکله‌ها، زمان انتظار کشتی‌های باری را نزدیک به یک‌سوم کاهش داده است.',
  source: 'گزارش تحریریه امروز',
  statValue: '۲۸٪',
  statLabel: 'رشد حجم ترانزیت کانتینری در فصل پاییز',
  dateText: getTodayPersianLabel(),
  imageUrl: EDITORIAL_PHOTOS[0].url,
  digestItems: [
    'توافق تازه بر سر تعرفه حمل‌ونقل ریلی در کریدور شمال به جنوب',
    'افت چهار درصدی مصرف برق صنعتی پس از اصلاح زمان‌بندی تولید',
    'اعلام جزییات بسته حمایتی از استارتاپ‌های هوش مصنوعی داخلی',
  ],
  caption: 'جزییات بیشتر درباره تغییر مسیرهای صادراتی را در گزارش اصلی بخوانید.',
};

export const DEFAULT_CAROUSEL_DECK: CarouselDeck = {
  title: 'پنج تغییر مهم در تجارت دریایی و بازار کالا',
  themeId: 'obsidian',
  aspect: '4:5',
  caption:
    'در این گزارش تصویری بررسی کرده‌ایم که کوتاه‌شدن زمان تخلیه در بنادر جنوبی دقیقاً چه اثری بر هزینه تمام‌شده کالاهای وارداتی و سرعت صادرات می‌گذارد. برای مرور دوباره این ارقام، پست را ذخیره کنید.',
  slides: [
    {
      id: 'slide-1',
      layout: 'cover',
      kicker: 'پرونده ویژه',
      headline: 'پشت صحنه رکوردشکنی جدید بنادر جنوبی چه می‌گذرد؟',
      body: 'چهار عدد و نکته کلیدی که نشان می‌دهد نقشه تجارت کالا در حال تغییر است.',
      statValue: '',
      statLabel: '',
      imageUrl: EDITORIAL_PHOTOS[2].url,
    },
    {
      id: 'slide-2',
      layout: 'body',
      kicker: 'نقطه عطف',
      headline: 'تغییر سرعت از اسکله تا انبار',
      body: 'تا سال گذشته بخش بزرگی از تاخیر کالا نه در دریا، بلکه در گلوگاه خروج از محوطه بندری رخ می‌داد. اتصال خطوط جدید ریلی به محوطه کانتینری باعث شد نوبت‌دهی کامیون‌ها به شکل محسوسی سبک‌تر شود.',
      statValue: '',
      statLabel: '',
      imageUrl: EDITORIAL_PHOTOS[3].url,
    },
    {
      id: 'slide-3',
      layout: 'stat',
      kicker: 'روایت آمار',
      headline: 'کاهش ملموس زمان خواب کشتی‌ها',
      body: 'میانگین توقف هر کشتی کانتینری برای تخلیه و بارگیری نسبت به مدت مشابه پارسال افت قابل‌توجهی داشته و هزینه دموراژ را پایین آورده است.',
      statValue: '۳۲٪',
      statLabel: 'کاهش زمان توقف کشتی‌ها در شش ماه گذشته',
      imageUrl: '',
    },
    {
      id: 'slide-4',
      layout: 'quote',
      kicker: 'دیدگاه کارشناس',
      headline: '«اگر زنجیره سرد و ترخیص دیجیتال هم‌زمان تکمیل نشود، این مزیت قیمتی خیلی زود از دست می‌رود.»',
      body: 'رضا کاظمی، پژوهشگر اقتصاد حمل‌ونقل',
      statValue: '',
      statLabel: '',
      imageUrl: '',
    },
    {
      id: 'slide-5',
      layout: 'cta',
      kicker: 'جمع‌بندی',
      headline: 'گلوگاه بعدی کدام بخش از زنجیره تامین است؟',
      body: 'اگر در حوزه صادرات یا واردات فعال هستید، بزرگ‌ترین مانع امروز خود را در کامنت‌ها بنویسید. نسخه کامل این پرونده را در استوری‌های امروز قرار داده‌ایم.',
      statValue: '',
      statLabel: '',
      imageUrl: '',
    },
  ],
};

export const TONE_OPTIONS = [
  { id: 'editorial' as const, label: 'رسمی تحریریه', desc: 'پخته، دقیق و خبرگزاری‌طور' },
  { id: 'breaking' as const, label: 'خبر فوری', desc: 'کوتاه، مستقیم و کوبنده' },
  { id: 'analytical' as const, label: 'تحلیلی و عمیق', desc: 'زاویه‌دار و نکته‌سنج' },
  { id: 'conversational' as const, label: 'مناسب شبکه‌های اجتماعی', desc: 'روان و صمیمی بدون زردنویسی' },
];

export const AI_SAMPLE_NOTES = [
  'وزارت راه اعلام کرد ظرفیت حمل بار ریلی از بندرعباس ۲۸ درصد رشد کرده و زمان معطلی کشتی‌ها از ۵ روز به ۳.۴ روز رسیده. هدف جدید اتصال مستقیم دو ترمینال دیگه تا پایان سال هست.',
  'شورای رقابت دیروز سقف قیمت جدید سرویس‌های اینترنت ثابت رو بررسی کرد. شرکت‌ها میگن هزینه تجهیزات وارداتی ۴۰ درصد بالا رفته و درخواست تعدیل دارن، ولی تصمیم نهایی هفته آینده میاد.',
];
