import { DayPlan, KhatmahDay, MutashabihItem, SurahInfo } from '../types/plan';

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

export const PLAN_DAYS: DayPlan[] = [
  {
    day: 1,
    pageRange: '467 - 472',
    startPage: 467,
    endPage: 472,
    surahTags: ['غافر', 'الحجرات', 'ق'],
    sessions: {
      fajr: {
        yesterdayText: 'لا يوجد',
        newText: 'غافر (1 - 16)',
      },
      dhuhr: {
        newText: 'غافر (17 - 33)',
        farText: 'الحجرات (1) - ق (45)',
        farPages: '515 - 520',
      },
      isha: {
        newText: 'غافر (34 - 49)',
        nearLinkText: 'غافر (1) ← غافر (49)',
      },
    },
  },
  {
    day: 2,
    pageRange: '473 - 478',
    startPage: 473,
    endPage: 478,
    surahTags: ['غافر', 'فصلت', 'الذاريات', 'الطور'],
    sessions: {
      fajr: {
        yesterdayText: 'غافر (1 - 49)',
        newText: 'غافر (50 - 66)',
      },
      dhuhr: {
        newText: 'غافر (67 - 85)',
        farText: 'الذاريات (1) - الطور (49)',
        farPages: '521 - 525',
      },
      isha: {
        newText: 'فصلت (1 - 20)',
        nearLinkText: 'غافر (1) ← فصلت (20)',
      },
    },
  },
  {
    day: 3,
    pageRange: '479 - 484',
    startPage: 479,
    endPage: 484,
    surahTags: ['غافر', 'فصلت', 'الشورى', 'النجم', 'القمر'],
    sessions: {
      fajr: {
        yesterdayText: 'غافر (50) - فصلت (20)',
        newText: 'فصلت (21 - 38)',
      },
      dhuhr: {
        newText: 'فصلت (39 - 54)',
        farText: 'النجم (1) - القمر (55)',
        farPages: '526 - 531',
      },
      isha: {
        newText: 'الشورى (1 - 15)',
        nearLinkText: 'غافر (1) ← الشورى (15)',
      },
    },
  },
  {
    day: 4,
    pageRange: '485 - 490',
    startPage: 485,
    endPage: 490,
    surahTags: ['فصلت', 'الشورى', 'الزخرف', 'الرحمن', 'الواقعة'],
    sessions: {
      fajr: {
        yesterdayText: 'فصلت (21) - الشورى (15)',
        newText: 'الشورى (16 - 31)',
      },
      dhuhr: {
        newText: 'الشورى (32 - 53)',
        farText: 'الرحمن (1) - الواقعة (96)',
        farPages: '531 - 537',
      },
      isha: {
        newText: 'الزخرف (1 - 10)',
        nearLinkText: 'غافر (1) ← الزخرف (10)',
      },
    },
  },
  {
    day: 5,
    pageRange: '491 - 496',
    startPage: 491,
    endPage: 496,
    surahTags: ['الشورى', 'الزخرف', 'الدخان', 'الحديد', 'المجادلة'],
    sessions: {
      fajr: {
        yesterdayText: 'الشورى (16) - الزخرف (10)',
        newText: 'الزخرف (11 - 33)',
      },
      dhuhr: {
        newText: 'الزخرف (34 - 60)',
        farText: 'الحديد (1) - المجادلة (6)',
        farPages: '537 - 543',
      },
      isha: {
        newText: 'الزخرف (61 - 89) + الدخان (1 - 18)',
        nearLinkText: 'غافر (1) ← الدخان (18)',
      },
    },
  },
  {
    day: 6,
    pageRange: '497 - 502',
    startPage: 497,
    endPage: 502,
    surahTags: ['الزخرف', 'الدخان', 'الجاثية', 'المجادلة', 'الحشر'],
    sessions: {
      fajr: {
        yesterdayText: 'الزخرف (11) - الدخان (18)',
        newText: 'الدخان (19 - 59)',
      },
      dhuhr: {
        newText: 'الجاثية (1 - 22)',
        farText: 'المجادلة (7) - الحشر (24)',
        farPages: '543 - 548',
      },
      isha: {
        newText: 'الجاثية (23 - 37)',
        nearLinkText: 'غافر (1) ← الجاثية (37)',
      },
    },
  },
  {
    day: 7,
    pageRange: '503 - 508',
    startPage: 503,
    endPage: 508,
    surahTags: ['الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الممتحنة', 'الجمعة'],
    sessions: {
      fajr: {
        yesterdayText: 'الدخان (19) - الجاثية (37)',
        newText: 'الأحقاف (1 - 14)',
      },
      dhuhr: {
        newText: 'الأحقاف (15 - 28)',
        farText: 'الممتحنة (1) - الجمعة (11)',
        farPages: '549 - 554',
      },
      isha: {
        newText: 'الأحقاف (29 - 35) + محمد (1 - 19)',
        nearLinkText: 'غافر (1) ← محمد (19)',
      },
    },
  },
  {
    day: 8,
    pageRange: '509 - 514',
    startPage: 509,
    endPage: 514,
    surahTags: ['الأحقاف', 'محمد', 'الفتح', 'المنافقون', 'التحريم'],
    sessions: {
      fajr: {
        yesterdayText: 'الأحقاف (1) - محمد (19)',
        newText: 'محمد (20 - 38)',
      },
      dhuhr: {
        newText: 'الفتح (1 - 15)',
        farText: 'المنافقون (1) - التحريم (12)',
        farPages: '554 - 561',
      },
      isha: {
        newText: 'الفتح (16 - 29)',
        nearLinkText: 'غافر (1) ← الفتح (29)',
      },
    },
  },
  {
    day: 9,
    pageRange: '515 - 520',
    startPage: 515,
    endPage: 520,
    surahTags: ['محمد', 'الفتح', 'الحجرات', 'ق', 'الذاريات', 'الملك', 'الحاقة'],
    sessions: {
      fajr: {
        yesterdayText: 'محمد (20) - الفتح (29)',
        newText: 'الحجرات (1 - 11)',
      },
      dhuhr: {
        newText: 'الحجرات (12 - 18) + ق (1 - 15)',
        farText: 'الملك (1) - الحاقة (52)',
        farPages: '562 - 568',
      },
      isha: {
        newText: 'ق (16 - 45) + الذاريات (1 - 30)',
        nearLinkText: 'غافر (1) ← الذاريات (30)',
      },
    },
  },
  {
    day: 10,
    pageRange: '521 - 526',
    startPage: 521,
    endPage: 526,
    surahTags: ['الحجرات', 'الذاريات', 'الطور', 'النجم', 'المعارج', 'الجن'],
    sessions: {
      fajr: {
        yesterdayText: 'الحجرات (1) - الذاريات (30)',
        newText: 'الذاريات (31 - 60) + الطور (1 - 14)',
      },
      dhuhr: {
        newText: 'الطور (15 - 49)',
        farText: 'المعارج (1) - الجن (28)',
        farPages: '568 - 573',
      },
      isha: {
        newText: 'النجم (1 - 26)',
        nearLinkText: 'غافر (1) ← النجم (26)',
      },
    },
  },
  {
    day: 11,
    pageRange: '527 - 532',
    startPage: 527,
    endPage: 532,
    surahTags: ['الذاريات', 'النجم', 'القمر', 'الرحمن', 'المزمل', 'الإنسان'],
    sessions: {
      fajr: {
        yesterdayText: 'الذاريات (31) - النجم (26)',
        newText: 'النجم (27 - 62) + القمر (1 - 6)',
      },
      dhuhr: {
        newText: 'القمر (7 - 49)',
        farText: 'المزمل (1) - الإنسان (31)',
        farPages: '574 - 580',
      },
      isha: {
        newText: 'القمر (50 - 55) + الرحمن (1 - 40)',
        nearLinkText: 'غافر (1) ← الرحمن (40)',
      },
    },
  },
  {
    day: 12,
    pageRange: '533 - 538',
    startPage: 533,
    endPage: 538,
    surahTags: ['النجم', 'الرحمن', 'الواقعة', 'الحديد', 'المرسلات', 'عبس'],
    sessions: {
      fajr: {
        yesterdayText: 'النجم (27) - الرحمن (40)',
        newText: 'الرحمن (41 - 78) + الواقعة (1 - 16)',
      },
      dhuhr: {
        newText: 'الواقعة (17 - 76)',
        farText: 'المرسلات (1) - عبس (42)',
        farPages: '580 - 585',
      },
      isha: {
        newText: 'الواقعة (77 - 96) + الحديد (1 - 11)',
        nearLinkText: 'غافر (1) ← الحديد (11)',
      },
    },
  },
  {
    day: 13,
    pageRange: '539 - 544',
    startPage: 539,
    endPage: 544,
    surahTags: ['الرحمن', 'الحديد', 'المجادلة', 'التكوير', 'الغاشية'],
    sessions: {
      fajr: {
        yesterdayText: 'الرحمن (41) - الحديد (11)',
        newText: 'الحديد (12 - 24)',
      },
      dhuhr: {
        newText: 'الحديد (25 - 29) + المجادلة (1 - 6)',
        farText: 'التكوير (1) - الغاشية (26)',
        farPages: '586 - 592',
      },
      isha: {
        newText: 'المجادلة (7 - 11)',
        nearLinkText: 'غافر (1) ← المجادلة (11)',
      },
    },
  },
  {
    day: 14,
    pageRange: '545 - 550',
    startPage: 545,
    endPage: 550,
    surahTags: ['الحديد', 'المجادلة', 'الحشر', 'الممتحنة', 'الفجر', 'الناس'],
    sessions: {
      fajr: {
        yesterdayText: 'الحديد (12) - المجادلة (11)',
        newText: 'المجادلة (12 - 22) + الحشر (1 - 3)',
      },
      dhuhr: {
        newText: 'الحشر (4 - 16)',
        farText: 'الفجر (1) - الناس (6)',
        farPages: '593 - 604',
      },
      isha: {
        newText: 'الحشر (17 - 24) + الممتحنة (1 - 5)',
        nearLinkText: 'غافر (1) ← الممتحنة (5)',
      },
    },
  },
  {
    day: 15,
    pageRange: '551 - 556',
    startPage: 551,
    endPage: 556,
    surahTags: ['المجادلة', 'الممتحنة', 'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'غافر'],
    sessions: {
      fajr: {
        yesterdayText: 'المجادلة (12) - الممتحنة (5)',
        newText: 'الممتحنة (6 - 13) + الصف (1 - 5)',
      },
      dhuhr: {
        newText: 'الصف (6 - 14) + الجمعة (1 - 8)',
        farText: 'غافر (1) - غافر (85)',
        farPages: '467 - 476',
      },
      isha: {
        newText: 'الجمعة (9 - 11) + المنافقون (1 - 11) + التغابن (1 - 9)',
        nearLinkText: 'غافر (1) ← التغابن (9)',
      },
    },
  },
  {
    day: 16,
    pageRange: '557 - 562',
    startPage: 557,
    endPage: 562,
    surahTags: ['الممتحنة', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'فصلت', 'الشورى'],
    sessions: {
      fajr: {
        yesterdayText: 'الممتحنة (6) - التغابن (9)',
        newText: 'التغابن (10 - 18) + الطلاق (1 - 5)',
      },
      dhuhr: {
        newText: 'الطلاق (6 - 12) + التحريم (1 - 7)',
        farText: 'فصلت (1) - الشورى (22)',
        farPages: '477 - 485',
      },
      isha: {
        newText: 'التحريم (8 - 12) + الملك (1 - 12)',
        nearLinkText: 'غافر (1) ← الملك (12)',
      },
    },
  },
  {
    day: 17,
    pageRange: '563 - 568',
    startPage: 563,
    endPage: 568,
    surahTags: ['التغابن', 'الملك', 'القلم', 'الحاقة', 'المعارج', 'الشورى', 'الزخرف'],
    sessions: {
      fajr: {
        yesterdayText: 'التغابن (10) - الملك (12)',
        newText: 'الملك (13 - 30)',
      },
      dhuhr: {
        newText: 'القلم (1 - 42)',
        farText: 'الشورى (23) - الزخرف (60)',
        farPages: '486 - 494',
      },
      isha: {
        newText: 'القلم (43 - 52) + الحاقة (1 - 52) + المعارج (1 - 10)',
        nearLinkText: 'غافر (1) ← المعارج (10)',
      },
    },
  },
  {
    day: 18,
    pageRange: '569 - 574',
    startPage: 569,
    endPage: 574,
    surahTags: ['الملك', 'المعارج', 'نوح', 'الجن', 'المزمل', 'المدثر', 'الزخرف', 'الجاثية'],
    sessions: {
      fajr: {
        yesterdayText: 'الملك (13) - المعارج (10)',
        newText: 'المعارج (11 - 44) + نوح (1 - 10)',
      },
      dhuhr: {
        newText: 'نوح (11 - 28) + الجن (1 - 13)',
        farText: 'الزخرف (61) - الجاثية (37)',
        farPages: '495 - 502',
      },
      isha: {
        newText: 'الجن (14 - 28) + المزمل (1 - 20) + المدثر (1 - 18)',
        nearLinkText: 'غافر (1) ← المدثر (18)',
      },
    },
  },
  {
    day: 19,
    pageRange: '575 - 580',
    startPage: 575,
    endPage: 580,
    surahTags: ['المعارج', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'الأحقاف', 'محمد'],
    sessions: {
      fajr: {
        yesterdayText: 'المعارج (11) - المدثر (18)',
        newText: 'المدثر (19 - 56) + القيامة (1 - 19)',
      },
      dhuhr: {
        newText: 'القيامة (20 - 40) + الإنسان (1 - 25)',
        farText: 'الأحقاف (1) - محمد (38)',
        farPages: '502 - 510',
      },
      isha: {
        newText: 'الإنسان (26 - 31) + المرسلات (1 - 50)',
        nearLinkText: 'غافر (1) ← المرسلات (50)',
      },
    },
  },
  {
    day: 20,
    pageRange: '581 - 586',
    startPage: 581,
    endPage: 586,
    surahTags: ['المدثر', 'المرسلات', 'النبأ', 'النازعات', 'عبس', 'التكوير', 'الانفطار', 'الفتح', 'ق'],
    sessions: {
      fajr: {
        yesterdayText: 'المدثر (19) - المرسلات (50)',
        newText: 'النبأ (1 - 40) + النازعات (1 - 15)',
      },
      dhuhr: {
        newText: 'النازعات (16 - 46) + عبس (1 - 42)',
        farText: 'الفتح (1) - ق (45)',
        farPages: '511 - 520',
      },
      isha: {
        newText: 'التكوير (1 - 29) + الانفطار (1 - 19)',
        nearLinkText: 'غافر (1) ← الانفطار (19)',
      },
    },
  },
  {
    day: 21,
    pageRange: '587 - 592',
    startPage: 587,
    endPage: 592,
    surahTags: ['النبأ', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الذاريات', 'الرحمن'],
    sessions: {
      fajr: {
        yesterdayText: 'النبأ (1) - الانفطار (19)',
        newText: 'المطففين (1 - 34)',
      },
      dhuhr: {
        newText: 'المطففين (35 - 36) + الانشقاق (1 - 25) + البروج (1 - 22)',
        farText: 'الذاريات (1) - الرحمن (40)',
        farPages: '520 - 532',
      },
      isha: {
        newText: 'الطارق (1 - 17) + الأعلى (1 - 19) + الغاشية (1 - 26)',
        nearLinkText: 'غافر (1) ← الغاشية (26)',
      },
    },
  },
  {
    day: 22,
    pageRange: '593 - 598',
    startPage: 593,
    endPage: 598,
    surahTags: ['المطففين', 'الغاشية', 'الفجر', 'البلد', 'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الرحمن', 'المجادلة'],
    sessions: {
      fajr: {
        yesterdayText: 'المطففين (1) - الغاشية (26)',
        newText: 'الفجر (1 - 30) + البلد (1 - 20)',
      },
      dhuhr: {
        newText: 'الشمس (1 - 15) + الليل (1 - 21) + الضحى (1 - 11) + الشرح (1 - 8)',
        farText: 'الرحمن (41) - المجادلة (11)',
        farPages: '533 - 544',
      },
      isha: {
        newText: 'التين (1 - 8) + العلق (1 - 19) + القدر (1 - 5) + البينة (1 - 8)',
        nearLinkText: 'غافر (1) ← البينة (8)',
      },
    },
  },
  {
    day: 23,
    pageRange: '599 - 604',
    startPage: 599,
    endPage: 604,
    surahTags: ['الفجر', 'البينة', 'الزلزلة', 'العاديات', 'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر', 'المسد', 'الإخلاص', 'الفلق', 'الناس', 'المجادلة', 'الملك'],
    sessions: {
      fajr: {
        yesterdayText: 'الفجر (1) - البينة (8)',
        newText: 'الزلزلة (1 - 8) + العاديات (1 - 11) + القارعة (1 - 11) + التكاثر (1 - 8)',
      },
      dhuhr: {
        newText: 'العصر (1 - 3) + الهمزة (1 - 9) + الفيل (1 - 5) + قريش (1 - 4) + الماعون (1 - 7) + الكوثر (1 - 3)',
        farText: 'المجادلة (12) - الملك (12)',
        farPages: '545 - 562',
      },
      isha: {
        newText: 'الكافرون (1 - 6) + النصر (1 - 3) + المسد (1 - 5) + الإخلاص (1 - 4) + الفلق (1 - 5) + الناس (1 - 6)',
        nearLinkText: 'غافر (1) ← الناس (6)',
        isFinalPlan: true,
      },
    },
  },
];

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
