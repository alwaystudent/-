import { DayPlan, KhatmahDay, MutashabihItem, SurahInfo } from '../types/plan';
import { buildDefaultBalancedPlanDays } from './quranIndex';

export const METHODOLOGY_RULES = [
  {
    id: 'yesterday',
    title: 'الأمس القريب (×5)',
    description: 'سرد أوجه الأمس الـ 6 غيباً 5 مرات بعد الفجر.',
  },
  {
    id: 'new',
    title: 'إتقان الجديد (×20)',
    description:
      'لكل وجهين في كل موعد: استماع (×1) + تفسير (×1) + تسجيل غيبي (×3) + تكرار كل وجه غيباً بلا أخطاء (×20).',
  },
  {
    id: 'far',
    title: 'البعيد (×1)',
    description:
      'مراجعة الأجزاء المتأخرة من المقرر (من الحجرات إلى الناس أولاً، ثم العودة لغافر - الفتح) بحيث لا يتعارض البعيد مع القريب.',
  },
  {
    id: 'near',
    title: 'الربط القريب (×1)',
    description: 'سرد تراكمي غيباً من بداية غافر (1) حتى نهاية ورد اليوم.',
  },
] as const;

export const SESSION_LABELS = {
  fajr: {
    title: 'الموعد الأول',
    subtitle: 'بعد الفجر',
    short: 'فجر',
    khatmahPages: 16,
  },
  dhuhr: {
    title: 'الموعد الثاني',
    subtitle: 'بعد الظهر / العصر',
    short: 'ظهر',
    khatmahPages: 15,
  },
  isha: {
    title: 'الموعد الثالث',
    subtitle: 'بعد العشاء',
    short: 'عشاء',
    khatmahPages: 15,
  },
} as const;

export const PLAN_DAYS: DayPlan[] = buildDefaultBalancedPlanDays();

export const MUTASHABIHAT_DATA: MutashabihItem[] = [
  {
    id: 'm1',
    title: 'فواتح الحواميم',
    scope: 'غافر - الجاثية - الأحقاف',
    surahs: ['غافر', 'الجاثية', 'الأحقاف'],
    verses: [
      {
        reference: 'غافر (2)',
        segments: [
          { text: 'تَنزِيلُ الْكِتَابِ مِنَ اللَّهِ الْعَزِيزِ ' },
          { text: 'الْعَلِيمِ', highlight: true },
        ],
      },
      {
        reference: 'الجاثية (2) والأحقاف (2)',
        segments: [
          { text: 'تَنزِيلُ الْكِتَابِ مِنَ اللَّهِ الْعَزِيزِ ' },
          { text: 'الْحَكِيمِ', highlight: true },
        ],
      },
    ],
    mnemonic: 'اربط حرف العين في (غافر) بحرف العين في (العليم)، أما الجاثية والأحقاف ففيهما (الحكيم).',
  },
  {
    id: 'm2',
    title: 'السير في الأرض',
    scope: 'داخل سورة غافر',
    surahs: ['غافر'],
    verses: [
      {
        reference: 'غافر (21)',
        segments: [
          { text: 'أَوَلَمْ يَسِيرُوا فِي الْأَرْضِ فَيَنظُرُوا كَيْفَ كَانَ عَاقِبَةُ الَّذِينَ ' },
          { text: 'كَانُوا', highlight: true },
          { text: ' مِن قَبْلِهِمْ ' },
          { text: 'كَانُوا', highlight: true },
          { text: ' هُمْ أَشَدَّ مِنْهُمْ قُوَّةً...' },
        ],
      },
      {
        reference: 'غافر (82)',
        segments: [
          { text: 'أَفَلَمْ يَسِيرُوا فِي الْأَرْضِ فَيَنظُرُوا كَيْفَ كَانَ عَاقِبَةُ الَّذِينَ مِن قَبْلِهِمْ ' },
          { text: 'كَانُوا أَكْثَرَ مِنْهُمْ', highlight: true },
          { text: ' وَأَشَدَّ قُوَّةً...' },
        ],
      },
    ],
    mnemonic: 'الموضع الأول (21) تكررت فيه "كانوا" مرتين وبلا "أكثر"، والموضع المتأخر (82) زاد "أكثر منهم".',
  },
  {
    id: 'm3',
    title: 'أكثر الناس لا...',
    scope: 'داخل سورة غافر',
    surahs: ['غافر'],
    verses: [
      {
        reference: 'غافر (57)',
        segments: [
          { text: 'لَخَلْقُ السَّمَاوَاتِ وَالْأَرْضِ أَكْبَرُ مِنْ خَلْقِ النَّاسِ وَلَٰكِنَّ أَكْثَرَ النَّاسِ ' },
          { text: 'لَا يَعْلَمُونَ', highlight: true },
        ],
      },
      {
        reference: 'غافر (59)',
        segments: [
          { text: 'إِنَّ السَّاعَةَ لَآتِيَةٌ لَّا رَيْبَ فِيهَا وَلَٰكِنَّ أَكْثَرَ النَّاسِ ' },
          { text: 'لَا يُؤْمِنُونَ', highlight: true },
        ],
      },
      {
        reference: 'غافر (61)',
        segments: [
          { text: '...إِنَّ اللَّهَ لَذُو فَضْلٍ عَلَى النَّاسِ وَلَٰكِنَّ أَكْثَرَ النَّاسِ ' },
          { text: 'لَا يَشْكُرُونَ', highlight: true },
        ],
      },
    ],
    mnemonic: 'الترتيب حسب السياق: العلم أولاً بالخلق (57)، ثم الإيمان بالساعة (59)، ثم الشكر على الفضل (61).',
  },
  {
    id: 'm4',
    title: 'ذوقوا / فذوقوا',
    scope: 'فصلت - الأحقاف',
    surahs: ['فصلت', 'الأحقاف'],
    verses: [
      {
        reference: 'فصلت (50)',
        segments: [
          { text: '...فَلَنُنَبِّئَنَّ الَّذِينَ كَفَرُوا بِمَا عَمِلُوا وَلَنُذِيقَنَّهُم مِّنْ عَذَابٍ غَلِيظٍ' },
        ],
      },
      {
        reference: 'الأحقاف (34)',
        segments: [
          { text: '...قَالُوا بَلَىٰ وَرَبِّنَا قَالَ ' },
          { text: 'فَذُوقُوا', highlight: true },
          { text: ' الْعَذَابَ بِمَا كُنتُمْ تَكْفُرُونَ' },
        ],
      },
    ],
    mnemonic: 'في الأحقاف جاءت الفاء (فذوقوا) بعد جوابهم (بلى وربنا) للترتيب والتعقيب.',
  },
  {
    id: 'm5',
    title: 'فواتح المسبحات',
    scope: 'الحشر - الصف - الجمعة - التغابن',
    surahs: ['الحشر', 'الصف', 'الجمعة', 'التغابن'],
    verses: [
      {
        reference: 'الحشر (1) والصف (1)',
        segments: [
          { text: 'سَبَّحَ', highlight: true },
          { text: ' لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ وَهُوَ الْعَزِيزُ الْحَكِيمُ' },
        ],
      },
      {
        reference: 'الجمعة (1)',
        segments: [
          { text: 'يُسَبِّحُ', highlight: true },
          { text: ' لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ' },
          { text: 'الْمَلِكِ الْقُدُّوسِ', highlight: true },
          { text: ' الْعَزِيزِ الْحَكِيمِ' },
        ],
      },
      {
        reference: 'التغابن (1)',
        segments: [
          { text: 'يُسَبِّحُ', highlight: true },
          { text: ' لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ' },
          { text: 'لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ', highlight: true },
          { text: '...' },
        ],
      },
    ],
    mnemonic: 'الماضي (سبّح) في الحشر والصف، والمضارع (يسبّح) في الجمعة والتغابن (الجمعة صفات مجرورة، والتغابن جملة اسمية).',
  },
  {
    id: 'm6',
    title: 'خاتمة سورة الحشر',
    scope: 'آية 22 و 23',
    surahs: ['الحشر'],
    verses: [
      {
        reference: 'الحشر (22)',
        segments: [
          { text: 'هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ ' },
          { text: 'عَالِمُ الْغَيْبِ وَالشَّهَادَةِ', highlight: true },
          { text: ' هُوَ الرَّحْمَٰنُ الرَّحِيمُ' },
        ],
      },
      {
        reference: 'الحشر (23)',
        segments: [
          { text: 'هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ ' },
          { text: 'الْمَلِكُ الْقُدُّوسُ السَّلَامُ', highlight: true },
          { text: '...' },
        ],
      },
    ],
    mnemonic: 'الآية الأولى (22) تذكر العلم والرحمة، والثانية (23) تعدد أسماء الملك والعظمة.',
  },
  {
    id: 'm7',
    title: 'فلا أقسم / لا أقسم',
    scope: 'تبارك وعمّ',
    surahs: ['الواقعة', 'الحاقة', 'المعارج', 'القيامة', 'التكوير', 'الانشقاق', 'البلد'],
    verses: [
      {
        reference: 'فلا أقسم (5 مواضع)',
        segments: [
          { text: 'الواقعة (75)، الحاقة (38)، المعارج (40)، التكوير (15)، الانشقاق (16).' },
        ],
      },
      {
        reference: 'لا أقسم (موضعان فقط)',
        segments: [
          { text: 'القيامة (1): (' },
          { text: 'لَا أُقْسِمُ', highlight: true },
          { text: ' بِيَوْمِ الْقِيَامَةِ)، البلد (1): (' },
          { text: 'لَا أُقْسِمُ', highlight: true },
          { text: ' بِهَٰذَا الْبَلَدِ).' },
        ],
      },
    ],
    mnemonic: '"لا أقسم" بدون فاء وردت في موضعين فقط في القرآن كله: أول (القيامة) وأول (البلد).',
  },
  {
    id: 'm8',
    title: 'إطعام المسكين',
    scope: 'الحاقة - الفجر - الماعون',
    surahs: ['الحاقة', 'الفجر', 'الماعون'],
    verses: [
      {
        reference: 'الحاقة (34) والماعون (3)',
        segments: [
          { text: 'وَلَا يَحُضُّ', highlight: true },
          { text: ' عَلَىٰ طَعَامِ الْمِسْكِينِ' },
        ],
      },
      {
        reference: 'الفجر (18)',
        segments: [
          { text: 'وَلَا ' },
          { text: 'تَحَاضُّونَ', highlight: true },
          { text: ' عَلَىٰ طَعَامِ الْمِسْكِينِ' },
        ],
      },
    ],
    mnemonic: 'في الفجر الخطاب للجمع بصيغة التفاعل (تحاضّون) لأن قبلها (كَلَّا بَل لَّا تُكْرِمُونَ الْيَتِيمَ).',
  },
  {
    id: 'm9',
    title: 'كلوا واشربوا هنيئاً',
    scope: 'الحاقة - المرسلات',
    surahs: ['الحاقة', 'المرسلات'],
    verses: [
      {
        reference: 'الحاقة (24)',
        segments: [
          { text: 'كُلُوا وَاشْرَبُوا هَنِيئًا ' },
          { text: 'بِمَا أَسْلَفْتُمْ فِي الْأَيَّامِ الْخَالِيَةِ', highlight: true },
        ],
      },
      {
        reference: 'المرسلات (43)',
        segments: [
          { text: 'كُلُوا وَاشْرَبُوا هَنِيئًا ' },
          { text: 'بِمَا كُنتُمْ تَعْمَلُونَ', highlight: true },
        ],
      },
    ],
    mnemonic: 'الحاقة فيها ذكر الأيام الخالية (تناسب مشاهد الحساب الطويلة في الحاقة)، والمرسلات خُتمت بـ بما كنتم تعملون.',
  },
  {
    id: 'm10',
    title: 'إن الأبرار لفي نعيم',
    scope: 'الانفطار - المطففين',
    surahs: ['الانفطار', 'المطففين'],
    verses: [
      {
        reference: 'الانفطار (13 - 14)',
        segments: [
          { text: 'إِنَّ الْأَبْرَارَ لَفِي نَعِيمٍ ۝ ' },
          { text: 'وَإِنَّ الْفُجَّارَ لَفِي جَحِيمٍ', highlight: true },
        ],
      },
      {
        reference: 'المطففين (22 - 23)',
        segments: [
          { text: 'إِنَّ الْأَبْرَارَ لَفِي نَعِيمٍ ۝ ' },
          { text: 'عَلَى الْأَرَائِكِ يَنظُرُونَ', highlight: true },
        ],
      },
    ],
    mnemonic: 'في الانفطار جاءت المقابلة مباشرة مع الفجار، أما في المطففين ففُصّل نعيم الأبرار لأن الحديث عن الفجار سبق في أول السورة.',
  },
];

export const KHATMAH_DAYS: KhatmahDay[] = [
  {
    day: 1,
    groupLabel: 'الختمة (1) · الأيام 1 - 3',
    pageRange: '467 - 512',
    pagesCount: 46,
    description: 'من بداية سورة غافر (آية 1) إلى سورة الفتح (آية 15).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 2,
    groupLabel: 'الختمة (1) · الأيام 1 - 3',
    pageRange: '513 - 558',
    pagesCount: 46,
    description: 'من سورة الفتح (آية 16) إلى سورة الطلاق (آية 5).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 3,
    groupLabel: 'الختمة (1) · الأيام 1 - 3',
    pageRange: '559 - 604',
    pagesCount: 46,
    description: 'من سورة الطلاق (آية 6) إلى نهاية سورة الناس (آية 6).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 4,
    groupLabel: 'الختمة (2) · الأيام 4 - 6',
    pageRange: '467 - 512',
    pagesCount: 46,
    description: 'من بداية سورة غافر (آية 1) إلى سورة الفتح (آية 15).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 5,
    groupLabel: 'الختمة (2) · الأيام 4 - 6',
    pageRange: '513 - 558',
    pagesCount: 46,
    description: 'من سورة الفتح (آية 16) إلى سورة الطلاق (آية 5).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 6,
    groupLabel: 'الختمة (2) · الأيام 4 - 6',
    pageRange: '559 - 604',
    pagesCount: 46,
    description: 'من سورة الطلاق (آية 6) إلى نهاية سورة الناس (آية 6).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 7,
    groupLabel: 'وقفة تقييم',
    pageRange: 'مواضع الضعف',
    description: 'يوم تدارك الأخطاء والمتشابهات: إعادة تكرار الصفحات والآيات التي وقع فيها تردد خلال الختمتين (1 و 2).',
    actionLabel: 'تم الضبط',
    kind: 'review',
  },
  {
    day: 8,
    groupLabel: 'الختمة (3) · الأيام 8 - 10',
    pageRange: '467 - 512',
    pagesCount: 46,
    description: 'من بداية سورة غافر (آية 1) إلى سورة الفتح (آية 15).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 9,
    groupLabel: 'الختمة (3) · الأيام 8 - 10',
    pageRange: '513 - 558',
    pagesCount: 46,
    description: 'من سورة الفتح (آية 16) إلى سورة الطلاق (آية 5).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 10,
    groupLabel: 'الختمة (3) · الأيام 8 - 10',
    pageRange: '559 - 604',
    pagesCount: 46,
    description: 'من سورة الطلاق (آية 6) إلى نهاية سورة الناس (آية 6).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 11,
    groupLabel: 'الختمة (4) · الأيام 11 - 13',
    pageRange: '467 - 512',
    pagesCount: 46,
    description: 'من بداية سورة غافر (آية 1) إلى سورة الفتح (آية 15).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 12,
    groupLabel: 'الختمة (4) · الأيام 11 - 13',
    pageRange: '513 - 558',
    pagesCount: 46,
    description: 'من سورة الفتح (آية 16) إلى سورة الطلاق (آية 5).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 13,
    groupLabel: 'الختمة (4) · الأيام 11 - 13',
    pageRange: '559 - 604',
    pagesCount: 46,
    description: 'من سورة الطلاق (آية 6) إلى نهاية سورة الناس (آية 6).',
    actionLabel: 'تم السرد',
    kind: 'reading',
  },
  {
    day: 14,
    groupLabel: 'ختام الأسبوعين',
    pageRange: 'اختبار ذاتي',
    description: 'اختبار الإتقان النهائي: سرد مقاطع عشوائية من كل سورة من غافر إلى الناس للتأكد من تمام رسوخ الحفظ.',
    actionLabel: 'أُتقن بحمد الله',
    kind: 'exam',
  },
];

// Surahs from Ghafir (40) to An-Nas (114) for the Day 14 Random Mastery Test generator
export const SURAHS_IN_SCOPE: SurahInfo[] = [
  { number: 40, name: 'غافر', ayahs: 85, startPage: 467 },
  { number: 41, name: 'فصلت', ayahs: 54, startPage: 477 },
  { number: 42, name: 'الشورى', ayahs: 53, startPage: 483 },
  { number: 43, name: 'الزخرف', ayahs: 89, startPage: 489 },
  { number: 44, name: 'الدخان', ayahs: 59, startPage: 496 },
  { number: 45, name: 'الجاثية', ayahs: 37, startPage: 499 },
  { number: 46, name: 'الأحقاف', ayahs: 35, startPage: 502 },
  { number: 47, name: 'محمد', ayahs: 38, startPage: 507 },
  { number: 48, name: 'الفتح', ayahs: 29, startPage: 511 },
  { number: 49, name: 'الحجرات', ayahs: 18, startPage: 515 },
  { number: 50, name: 'ق', ayahs: 45, startPage: 518 },
  { number: 51, name: 'الذاريات', ayahs: 60, startPage: 520 },
  { number: 52, name: 'الطور', ayahs: 49, startPage: 523 },
  { number: 53, name: 'النجم', ayahs: 62, startPage: 526 },
  { number: 54, name: 'القمر', ayahs: 55, startPage: 528 },
  { number: 55, name: 'الرحمن', ayahs: 78, startPage: 531 },
  { number: 56, name: 'الواقعة', ayahs: 96, startPage: 534 },
  { number: 57, name: 'الحديد', ayahs: 29, startPage: 537 },
  { number: 58, name: 'المجادلة', ayahs: 22, startPage: 542 },
  { number: 59, name: 'الحشر', ayahs: 24, startPage: 545 },
  { number: 60, name: 'الممتحنة', ayahs: 13, startPage: 549 },
  { number: 61, name: 'الصف', ayahs: 14, startPage: 551 },
  { number: 62, name: 'الجمعة', ayahs: 11, startPage: 553 },
  { number: 63, name: 'المنافقون', ayahs: 11, startPage: 554 },
  { number: 64, name: 'التغابن', ayahs: 18, startPage: 556 },
  { number: 65, name: 'الطلاق', ayahs: 12, startPage: 558 },
  { number: 66, name: 'التحريم', ayahs: 12, startPage: 560 },
  { number: 67, name: 'الملك', ayahs: 30, startPage: 562 },
  { number: 68, name: 'القلم', ayahs: 52, startPage: 564 },
  { number: 69, name: 'الحاقة', ayahs: 52, startPage: 566 },
  { number: 70, name: 'المعارج', ayahs: 44, startPage: 568 },
  { number: 71, name: 'نوح', ayahs: 28, startPage: 570 },
  { number: 72, name: 'الجن', ayahs: 28, startPage: 572 },
  { number: 73, name: 'المزمل', ayahs: 20, startPage: 574 },
  { number: 74, name: 'المدثر', ayahs: 56, startPage: 575 },
  { number: 75, name: 'القيامة', ayahs: 40, startPage: 577 },
  { number: 76, name: 'الإنسان', ayahs: 31, startPage: 578 },
  { number: 77, name: 'المرسلات', ayahs: 50, startPage: 580 },
  { number: 78, name: 'النبأ', ayahs: 40, startPage: 582 },
  { number: 79, name: 'النازعات', ayahs: 46, startPage: 583 },
  { number: 80, name: 'عبس', ayahs: 42, startPage: 585 },
  { number: 81, name: 'التكوير', ayahs: 29, startPage: 586 },
  { number: 82, name: 'الانفطار', ayahs: 19, startPage: 587 },
  { number: 83, name: 'المطففين', ayahs: 36, startPage: 587 },
  { number: 84, name: 'الانشقاق', ayahs: 25, startPage: 589 },
  { number: 85, name: 'البروج', ayahs: 22, startPage: 590 },
  { number: 86, name: 'الطارق', ayahs: 17, startPage: 591 },
  { number: 87, name: 'الأعلى', ayahs: 19, startPage: 591 },
  { number: 88, name: 'الغاشية', ayahs: 26, startPage: 592 },
  { number: 89, name: 'الفجر', ayahs: 30, startPage: 593 },
  { number: 90, name: 'البلد', ayahs: 20, startPage: 594 },
  { number: 91, name: 'الشمس', ayahs: 15, startPage: 595 },
  { number: 92, name: 'الليل', ayahs: 21, startPage: 595 },
  { number: 93, name: 'الضحى', ayahs: 11, startPage: 596 },
  { number: 94, name: 'الشرح', ayahs: 8, startPage: 596 },
  { number: 95, name: 'التين', ayahs: 8, startPage: 597 },
  { number: 96, name: 'العلق', ayahs: 19, startPage: 597 },
  { number: 97, name: 'القدر', ayahs: 5, startPage: 598 },
  { number: 98, name: 'البينة', ayahs: 8, startPage: 598 },
  { number: 99, name: 'الزلزلة', ayahs: 8, startPage: 599 },
  { number: 100, name: 'العاديات', ayahs: 11, startPage: 599 },
  { number: 101, name: 'القارعة', ayahs: 11, startPage: 600 },
  { number: 102, name: 'التكاثر', ayahs: 8, startPage: 600 },
  { number: 103, name: 'العصر', ayahs: 3, startPage: 601 },
  { number: 104, name: 'الهمزة', ayahs: 9, startPage: 601 },
  { number: 105, name: 'الفيل', ayahs: 5, startPage: 601 },
  { number: 106, name: 'قريش', ayahs: 4, startPage: 602 },
  { number: 107, name: 'الماعون', ayahs: 7, startPage: 602 },
  { number: 108, name: 'الكوثر', ayahs: 3, startPage: 602 },
  { number: 109, name: 'الكافرون', ayahs: 6, startPage: 603 },
  { number: 110, name: 'النصر', ayahs: 3, startPage: 603 },
  { number: 111, name: 'المسد', ayahs: 5, startPage: 603 },
  { number: 112, name: 'الإخلاص', ayahs: 4, startPage: 604 },
  { number: 113, name: 'الفلق', ayahs: 5, startPage: 604 },
  { number: 114, name: 'الناس', ayahs: 6, startPage: 604 },
];
