export type RiwayahId =
  | 'hafs'
  | 'warsh'
  | 'qaloon'
  | 'shouba'
  | 'doori'
  | 'soosi'
  | 'bazzi'
  | 'qumbul';

export interface RiwayahReciter {
  id: string;
  nameAr: string;
  nameEn: string;
  shortAr: string;
  shortEn: string;
  mode: 'ayah' | 'surah';
  baseUrl: string;
}

export interface RiwayahDefinition {
  id: RiwayahId;
  nameAr: string;
  nameEn: string;
  shortAr: string;
  shortEn: string;
  imamAr: string;
  imamEn: string;
  tareeqAr: string;
  tareeqEn: string;
  regionAr: string;
  regionEn: string;
  ayahCount: number;
  pageCount: number;
  kfgqpcEdition: string;
  keyFeaturesAr: string[];
  keyFeaturesEn: string[];
  dataUrl: string;
  fontFamily: string;
  fontWoff2Url: string;
  fontTtfUrl: string;
  officialPortalUrl: string;
  hasPageImages: boolean;
  reciters: RiwayahReciter[];
}

export interface KfgqpcAyah {
  surahNumber: number;
  surahName: string;
  surahNameEn: string;
  numberInSurah: number;
  juz: number;
  page: number;
  lineStart: number;
  lineEnd: number;
  text: string;
}

const KFGQPC_CDN_BASE = 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main';
const OFFICIAL_KFGQPC_PORTAL = 'https://qurancomplex.gov.sa/kfgqpc-quran-qiraat/';

export const RIWAYAT_LIST: RiwayahDefinition[] = [
  {
    id: 'hafs',
    nameAr: 'حفص عن عاصم',
    nameEn: 'Hafs an Asim',
    shortAr: 'حفص',
    shortEn: 'Hafs',
    imamAr: 'الإمام عاصم بن أبي النجود الكوفي',
    imamEn: 'Imam Asim ibn Abi al-Najud al-Kufi',
    tareeqAr: 'طريق الشاطبية',
    tareeqEn: 'Tariq al-Shatibiyyah',
    regionAr: 'الأكثر انتشاراً في العالم الإسلامي',
    regionEn: 'Most widely read worldwide',
    ayahCount: 6236,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Uthmanic Hafs v18',
    keyFeaturesAr: [
      'المد المنفصل والمتصل بالتوسط (4 أو 5 حركات من طريق الشاطبية).',
      'إسكان ميم الجمع وصلاً، وعدم صلة هاء الكناية إلا حيث يُوافق الأصل.',
      'السكتات الأربع الواجبة (عِوجا، مرقدنا، مَن راق، بَل ران).',
      'إمالة واحدة فقط في كلمة (مَجْرَىٰهَا) بسورة هود.',
    ],
    keyFeaturesEn: [
      'Moderate elongation (4–5 counts) on connected and separated madd via Shatibiyyah.',
      'Four obligatory slight pauses (saktat): Iwaja, Marqadina, Man Raq, Bal Ran.',
      'Single imalah (vowel inclination) in Majraha (Surah Hud).',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/hafs/data/hafsData_v18.json`,
    fontFamily: 'kfgqpc-hafs18',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/hafs/font/hafs.18.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/hafs/font/hafs.18.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: true,
    reciters: [
      {
        id: 'husary_muallim',
        nameAr: 'محمود خليل الحصري (المعلم)',
        nameEn: 'Mahmoud Khalil Al-Husary (Teacher)',
        shortAr: 'الحصري المعلم',
        shortEn: 'Husary',
        mode: 'ayah',
        baseUrl: 'https://everyayah.com/data/Husary_Muallim_128kbps/',
      },
      {
        id: 'hudhaify',
        nameAr: 'علي بن عبدالرحمن الحذيفي',
        nameEn: 'Ali Al-Hudhaify',
        shortAr: 'الحذيفي',
        shortEn: 'Hudhaify',
        mode: 'ayah',
        baseUrl: 'https://everyayah.com/data/Hudhaify_128kbps/',
      },
    ],
  },
  {
    id: 'warsh',
    nameAr: 'ورش عن نافع',
    nameEn: 'Warsh an Nafi',
    shortAr: 'ورش',
    shortEn: 'Warsh',
    imamAr: 'الإمام نافع بن عبد الرحمن المدني',
    imamEn: 'Imam Nafi al-Madani',
    tareeqAr: 'طريق الأزرق',
    tareeqEn: 'Tariq al-Azraq',
    regionAr: 'المغرب العربي، غرب ووسط أفريقيا، وأجزاء من أوروبا',
    regionEn: 'North, West & Central Africa',
    ayahCount: 6214,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Warsh v10',
    keyFeaturesAr: [
      'إشباع المد المتصل والمنفصل (6 حركات) مع توسط أو طول أو قصر البدل.',
      'نقل حركة الهمزة إلى الساكن قبلها عند انفصالهما (مثل: قَدَ افْلَحَ).',
      'تسهيل الهمزة الثانية أو إبدالها حرف مد في الهمزتين المتفقتين من كلمتين.',
      'التقليل (الإمالة الصغرى) في ذوات الياء، وترقيق الراء وتغليظ اللام بشروطها.',
    ],
    keyFeaturesEn: [
      'Full 6-count madd on connected and separated elongation, with three ways for madd badal.',
      'Vowel transfer (naql) from hamzah to a preceding sukoon across words.',
      'Softening (tasheel) or substitution of consecutive hamzahs and taqleel inclination.',
      'Lightening of ra and thickening of lam under defined phonetic rules.',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/warsh/data/warshData_v10.json`,
    fontFamily: 'kfgqpc-warsh10',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/warsh/font/warsh.10.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/warsh/font/warsh.10.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'warsh_dosari',
        nameAr: 'إبراهيم الدوسري (ورش)',
        nameEn: 'Ibrahim Al-Dosari (Warsh)',
        shortAr: 'الدوسري',
        shortEn: 'Al-Dosari',
        mode: 'ayah',
        baseUrl: 'https://everyayah.com/data/warsh/warsh_ibrahim_aldosary_128kbps/',
      },
      {
        id: 'warsh_yassin',
        nameAr: 'ياسين الجزائري (ورش)',
        nameEn: 'Yassin Al-Jazaery (Warsh)',
        shortAr: 'ياسين الجزائري',
        shortEn: 'Yassin',
        mode: 'ayah',
        baseUrl: 'https://everyayah.com/data/warsh/warsh_yassin_al_jazaery_64kbps/',
      },
      {
        id: 'warsh_husary_surah',
        nameAr: 'محمود خليل الحصري (ورش - سورة كاملة)',
        nameEn: 'Al-Husary (Warsh - Full Surah)',
        shortAr: 'الحصري (ورش)',
        shortEn: 'Husary',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/',
      },
    ],
  },
  {
    id: 'qaloon',
    nameAr: 'قالون عن نافع',
    nameEn: 'Qaloon an Nafi',
    shortAr: 'قالون',
    shortEn: 'Qaloon',
    imamAr: 'الإمام نافع بن عبد الرحمن المدني',
    imamEn: 'Imam Nafi al-Madani',
    tareeqAr: 'طريق أبي نشيط',
    tareeqEn: 'Tariq Abi Nashit',
    regionAr: 'ليبيا، تونس، وأجزاء من المغرب وموريتانيا والجزائر',
    regionEn: 'Libya, Tunisia & parts of North Africa',
    ayahCount: 6214,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Qaloon v10',
    keyFeaturesAr: [
      'القصر أو التوسط في المد المنفصل، وتوسط المد المتصل (4 حركات).',
      'إسكان ميم الجمع أو صلتها بواو لفظية قبل المتحرك (عَلَيْهِمُ / عَلَيْهِمُو).',
      'تسهيل الهمزة الثانية مع الإدخال في الهمزتين المتفقتين من كلمة.',
      'قراءة (مَلِكِ يَوْمِ الدِّينِ) بدون ألف مد، وبإسكان (وَهُوَ / وَهِيَ).',
    ],
    keyFeaturesEn: [
      'Short (2) or moderate (4) elongation on separated madd.',
      'Optional vocalization (silah) of plural meem before moving letters.',
      'Softening (tasheel) with insertion in paired hamzahs within a word.',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/qaloon/data/QaloonData_v10.json`,
    fontFamily: 'kfgqpc-qaloon10',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/qaloon/font/qaloon.10.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/qaloon/font/qaloon.10.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'qaloon_husary',
        nameAr: 'محمود خليل الحصري (قالون)',
        nameEn: 'Al-Husary (Qaloon)',
        shortAr: 'الحصري',
        shortEn: 'Husary',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/',
      },
      {
        id: 'qaloon_tarabulsi',
        nameAr: 'أحمد الطرابلسي (قالون)',
        nameEn: 'Ahmad Al-Tarabulsi (Qaloon)',
        shortAr: 'الطرابلسي',
        shortEn: 'Tarabulsi',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r1/',
      },
      {
        id: 'qaloon_dokali',
        nameAr: 'الدوكالي محمد العالم (قالون)',
        nameEn: 'Al-Dokali Muhammad (Qaloon)',
        shortAr: 'الدوكالي',
        shortEn: 'Dokali',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/dokali-alim/r1/',
      },
    ],
  },
  {
    id: 'shouba',
    nameAr: 'شعبة عن عاصم',
    nameEn: 'Shubah an Asim',
    shortAr: 'شعبة',
    shortEn: 'Shubah',
    imamAr: 'الإمام عاصم بن أبي النجود الكوفي',
    imamEn: 'Imam Asim ibn Abi al-Najud al-Kufi',
    tareeqAr: 'طريق الشاطبية',
    tareeqEn: 'Tariq al-Shatibiyyah',
    regionAr: 'مدارس القراءات والإجازات العلمية حول العالم',
    regionEn: 'Qiraat institutes & scholarly transmission worldwide',
    ayahCount: 6236,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Shouba v08',
    keyFeaturesAr: [
      'يوافق حفصاً في عد الآي (6236 آية) ومعظم الأصول والمدود.',
      'ترك السكتات الأربع التي يقرؤها حفص في (عوجا، مرقدنا، من راق، بل ران).',
      'إمالة ألف (رَمَىٰ)، وراءات فواتح السور (حٰمٓ، طٰهٰ، يٰسٓ) في مواضعها المقررة.',
      'إسكان ياءات الإضافة في كلمات مثل (بَيْتِيَ، وَمَحْيَايْ) وبعض الفروش الخاصة.',
    ],
    keyFeaturesEn: [
      'Shares the exact 6,236-ayah numbering and core elongation rules with Hafs.',
      'Omits the four pauses (saktat) used by Hafs.',
      'Distinct imalah in select words and opening letters (huroof muqattaah).',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/shouba/data/ShoubaData08.json`,
    fontFamily: 'kfgqpc-shouba8',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/shouba/font/shouba.8.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/shouba/font/shouba.8.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'shouba_hudhaify',
        nameAr: 'علي الحذيفي (شعبة)',
        nameEn: 'Ali Al-Hudhaify (Shubah)',
        shortAr: 'الحذيفي',
        shortEn: 'Hudhaify',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/',
      },
      {
        id: 'shouba_sufi',
        nameAr: 'عبدالرشيد صوفي (شعبة)',
        nameEn: 'Abdulrasheed Sufi (Shubah)',
        shortAr: 'عبدالرشيد',
        shortEn: 'A. Sufi',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r5/',
      },
      {
        id: 'shouba_deeban',
        nameAr: 'أحمد ديبان (شعبة)',
        nameEn: 'Ahmad Deeban (Shubah)',
        shortAr: 'أحمد ديبان',
        shortEn: 'Deeban',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r2/',
      },
    ],
  },
  {
    id: 'doori',
    nameAr: 'الدوري عن أبي عمرو',
    nameEn: 'Al-Doori an Abi Amr',
    shortAr: 'الدوري',
    shortEn: 'Doori',
    imamAr: 'الإمام أبو عمرو البصري',
    imamEn: 'Imam Abu Amr al-Basri',
    tareeqAr: 'طريق الشاطبية',
    tareeqEn: 'Tariq al-Shatibiyyah',
    regionAr: 'السودان، تشاد، إريتريا، والقرن الأفريقي',
    regionEn: 'Sudan, Chad, Eritrea & Horn of Africa',
    ayahCount: 6217,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Doori v09',
    keyFeaturesAr: [
      'القصر أو التوسط في المد المنفصل، وتوسط المد المتصل.',
      'الإمالة الكبرى في الألف المنقلبة عن ياء وما قبل الراء المتطرفة المكسورة (النَّارِ).',
      'إسقاط الهمزة الأولى في الهمزتين المتفقتين من كلمتين مع القصر والتوسط.',
      'الإدغام في مواضع مخصوصة (مذهب أبي عمرو البصري)، وترك السكت.',
    ],
    keyFeaturesEn: [
      'Short (2) or moderate (4) elongation on separated madd.',
      'Strong vowel inclination (imalah kubra) before final kasrah-bearing ra and on alif maqsurah.',
      'Elision of the first hamzah when two matching hamzahs meet across words.',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/doori/data/DooriData_v09.json`,
    fontFamily: 'kfgqpc-doori9',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/doori/font/doori.9.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/doori/font/doori.9.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'doori_husary',
        nameAr: 'محمود خليل الحصري (الدوري)',
        nameEn: 'Al-Husary (Doori)',
        shortAr: 'الحصري',
        shortEn: 'Husary',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r4/',
      },
      {
        id: 'doori_noreen',
        nameAr: 'نورين محمد صديق (الدوري)',
        nameEn: 'Noreen Muhammad Siddiq (Doori)',
        shortAr: 'نورين صديق',
        shortEn: 'Noreen',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/noreen-siddiq/r1/',
      },
      {
        id: 'doori_saltani',
        nameAr: 'مفتاح السلطني (الدوري)',
        nameEn: 'Muftah Al-Saltani (Doori)',
        shortAr: 'السلطني',
        shortEn: 'Saltani',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/muftah-saltani/r1/',
      },
    ],
  },
  {
    id: 'soosi',
    nameAr: 'السوسي عن أبي عمرو',
    nameEn: 'Al-Soosi an Abi Amr',
    shortAr: 'السوسي',
    shortEn: 'Soosi',
    imamAr: 'الإمام أبو عمرو البصري',
    imamEn: 'Imam Abu Amr al-Basri',
    tareeqAr: 'طريق الشاطبية',
    tareeqEn: 'Tariq al-Shatibiyyah',
    regionAr: 'مدارس القراءات وأجزاء من السودان وأفريقيا',
    regionEn: 'Qiraat schools & parts of East/North Africa',
    ayahCount: 6217,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Soosi v09',
    keyFeaturesAr: [
      'قصر المد المنفصل قصرًا مطلقاً (حركتان فقط) مع توسط المتصل.',
      'الإدغام الكبير في المتماثلين والمتقاربين بشروطه المشهورة.',
      'إبدال كل همز ساكن حرف مد من جنس حركة ما قبله (يُومِنُونَ، تَالَمُونَ).',
      'الإمالة في ذوات الراء والألفات الممالة لأبي عمرو البصري.',
    ],
    keyFeaturesEn: [
      'Strict short elongation (2 counts) on separated madd.',
      'Major assimilation (idgham kabir) between identical and close moving consonants.',
      'Consistent substitution (ibdal) of silent hamzah into a matching long vowel.',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/soosi/data/SoosiData09.json`,
    fontFamily: 'kfgqpc-soosi9',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/soosi/font/soosi.9.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/soosi/font/soosi.9.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'soosi_sufi',
        nameAr: 'عبدالرشيد صوفي (السوسي)',
        nameEn: 'Abdulrasheed Sufi (Soosi)',
        shortAr: 'عبدالرشيد',
        shortEn: 'A. Sufi',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r2/',
      },
    ],
  },
  {
    id: 'bazzi',
    nameAr: 'البزي عن ابن كثير',
    nameEn: 'Al-Bazzi an Ibn Kathir',
    shortAr: 'البزي',
    shortEn: 'Bazzi',
    imamAr: 'الإمام ابن كثير المكي',
    imamEn: 'Imam Ibn Kathir al-Makki',
    tareeqAr: 'طريق الشاطبية',
    tareeqEn: 'Tariq al-Shatibiyyah',
    regionAr: 'المدارس القرآنية والإقراء المكي والسند العالي',
    regionEn: 'Traditional Makki Qiraat & ijazah circles',
    ayahCount: 6220,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Bazzi v07',
    keyFeaturesAr: [
      'قصر المد المنفصل (حركتان) وتوسط المد المتصل (4 حركات).',
      'صلة ميم الجمع بواو لفظية وصلاً قبل كل متحرك (عَلَيْهِمُو).',
      'صلة هاء الكناية المضمومة والمكسورة إذا وقع قبلها ساكن وبعدها متحرك (فِيهِي هُدًى).',
      'تشديد التاء في بعض الأفعال المضارعة المبدوءة بتاءين وصلاً.',
    ],
    keyFeaturesEn: [
      'Short elongation (2 counts) on separated madd.',
      'Consistent vocalization (silah) of plural meem before moving consonants.',
      'Extension (silah) of the pronoun ha after a sukoon when followed by a vowel.',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/bazzi/data/BazziData_v07.json`,
    fontFamily: 'kfgqpc-bazzi7',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/bazzi/font/bazzi.7.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/bazzi/font/bazzi.7.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'bazzi_abdullah',
        nameAr: 'محمد عبدالحكيم العبدالله (البزي)',
        nameEn: 'Muhammad Abdulhakim (Bazzi)',
        shortAr: 'العبدالله',
        shortEn: 'Abdullah',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/muhammad-abdullah/r3/',
      },
      {
        id: 'bazzi_deeban',
        nameAr: 'أحمد ديبان (البزي)',
        nameEn: 'Ahmad Deeban (Bazzi)',
        shortAr: 'أحمد ديبان',
        shortEn: 'Deeban',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r4/',
      },
    ],
  },
  {
    id: 'qumbul',
    nameAr: 'قنبل عن ابن كثير',
    nameEn: 'Qumbul an Ibn Kathir',
    shortAr: 'قنبل',
    shortEn: 'Qumbul',
    imamAr: 'الإمام ابن كثير المكي',
    imamEn: 'Imam Ibn Kathir al-Makki',
    tareeqAr: 'طريق الشاطبية',
    tareeqEn: 'Tariq al-Shatibiyyah',
    regionAr: 'المدارس القرآنية وحلقات القراءات السبع',
    regionEn: 'Qiraat institutes & Seven Readings circles',
    ayahCount: 6220,
    pageCount: 604,
    kfgqpcEdition: 'KFGQPC Qumbul v07',
    keyFeaturesAr: [
      'قصر المد المنفصل (حركتان) وصلة ميم الجمع وصلاً كالبزي.',
      'قراءة السين في (الصِّرَاطَ، صِرَاطَ) في جميع القرآن الكريم (السِّرَاطَ).',
      'صلة هاء الكناية بعد الساكن عند توافر الشرط.',
      'إبدال الهمزة الثانية أو تسهيلها في الهمزتين المتفقتين من كلمتين.',
    ],
    keyFeaturesEn: [
      'Short elongation (2 counts) and plural meem silah, matching Ibn Kathir.',
      'Pronounces Sirat with a sin (As-Sirat) throughout the Quran.',
      'Softening or substitution in paired hamzahs across words.',
    ],
    dataUrl: `${KFGQPC_CDN_BASE}/qumbul/data/QumbulData_v07.json`,
    fontFamily: 'kfgqpc-qumbul7',
    fontWoff2Url: `${KFGQPC_CDN_BASE}/qumbul/font/qumbul.7.woff2`,
    fontTtfUrl: `${KFGQPC_CDN_BASE}/qumbul/font/qumbul.7.ttf`,
    officialPortalUrl: OFFICIAL_KFGQPC_PORTAL,
    hasPageImages: false,
    reciters: [
      {
        id: 'qumbul_abdullah',
        nameAr: 'محمد عبدالحكيم العبدالله (قنبل)',
        nameEn: 'Muhammad Abdulhakim (Qumbul)',
        shortAr: 'العبدالله',
        shortEn: 'Abdullah',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/muhammad-abdullah/r4/',
      },
      {
        id: 'qumbul_deeban',
        nameAr: 'أحمد ديبان (قنبل)',
        nameEn: 'Ahmad Deeban (Qumbul)',
        shortAr: 'أحمد ديبان',
        shortEn: 'Deeban',
        mode: 'surah',
        baseUrl: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r3/',
      },
    ],
  },
];

export const RIWAYAT_MAP: Record<RiwayahId, RiwayahDefinition> = RIWAYAT_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RiwayahId, RiwayahDefinition>
);

export function isValidRiwayahId(val: unknown): val is RiwayahId {
  return typeof val === 'string' && val in RIWAYAT_MAP;
}

export function getRiwayahDef(id: RiwayahId): RiwayahDefinition {
  return RIWAYAT_MAP[id] ?? RIWAYAT_MAP.hafs;
}

const pad3 = (n: number) => String(n).padStart(3, '0');

export function getRiwayahAudioUrl(
  reciter: RiwayahReciter,
  surahNumber: number,
  ayahNumber: number
): string {
  if (reciter.mode === 'ayah') {
    return `${reciter.baseUrl}${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
  }
  return `${reciter.baseUrl}${pad3(surahNumber)}.mp3`;
}

const loadedFonts = new Set<RiwayahId>();

/** Dynamically registers the official KFGQPC @font-face for the selected narration */
export function ensureRiwayahFontLoaded(id: RiwayahId): void {
  if (typeof document === 'undefined' || loadedFonts.has(id)) return;
  const def = getRiwayahDef(id);
  const styleId = `kfgqpc-font-${def.id}`;
  if (document.getElementById(styleId)) {
    loadedFonts.add(id);
    return;
  }
  const styleEl = document.createElement('style');
  styleEl.id = styleId;
  styleEl.textContent = `
@font-face {
  font-family: '${def.fontFamily}';
  src: url('${def.fontWoff2Url}') format('woff2'),
       url('${def.fontTtfUrl}') format('truetype');
  font-display: swap;
}
.kfgqpc-font-${def.id} {
  font-family: '${def.fontFamily}', 'Amiri', serif;
}`;
  document.head.appendChild(styleEl);
  loadedFonts.add(id);
}

interface RawKfgqpcRow {
  jozz?: number;
  page?: number | string;
  sora?: number;
  sura_no?: number;
  sora_name_ar?: string;
  sura_name_ar?: string;
  sora_name_en?: string;
  sura_name_en?: string;
  line_start?: number;
  line_end?: number;
  aya_no?: number;
  aya_text?: string;
}

function parsePageNumbers(rawPage: number | string | undefined): number[] {
  if (typeof rawPage === 'number' && Number.isFinite(rawPage)) {
    return [Math.max(1, Math.min(604, Math.round(rawPage)))];
  }
  if (typeof rawPage === 'string') {
    const matches = rawPage.match(/\d+/g);
    if (matches && matches.length > 0) {
      const nums = matches
        .map(Number)
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 604);
      if (nums.length === 2 && nums[1] > nums[0]) {
        const range: number[] = [];
        for (let p = nums[0]; p <= nums[1]; p++) range.push(p);
        return range;
      }
      if (nums.length > 0) return [nums[0]];
    }
  }
  return [1];
}

const riwayahPagesCache = new Map<RiwayahId, Record<number, KfgqpcAyah[]>>();
const riwayahInFlight = new Map<RiwayahId, Promise<Record<number, KfgqpcAyah[]>>>();

export function getCachedRiwayahPage(id: RiwayahId, page: number): KfgqpcAyah[] | null {
  const map = riwayahPagesCache.get(id);
  if (!map) return null;
  return map[page] ?? [];
}

/** Downloads and caches the full official KFGQPC dataset for a narration (604 pages) */
export async function loadRiwayahPages(id: RiwayahId): Promise<Record<number, KfgqpcAyah[]>> {
  const existing = riwayahPagesCache.get(id);
  if (existing) return existing;

  const inflight = riwayahInFlight.get(id);
  if (inflight) return inflight;

  const def = getRiwayahDef(id);
  const promise = (async () => {
    const res = await fetch(def.dataUrl);
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const rows = (await res.json()) as RawKfgqpcRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error('EMPTY_RIWAYAH_DATA');
    }

    const pageMap: Record<number, KfgqpcAyah[]> = {};
    for (const row of rows) {
      const surahNumber = Number(row.sura_no ?? row.sora ?? 1);
      const surahName = String(row.sura_name_ar ?? row.sora_name_ar ?? '').trim();
      const surahNameEn = String(row.sura_name_en ?? row.sora_name_en ?? '').trim();
      const numberInSurah = Number(row.aya_no ?? 1);
      const juz = Number(row.jozz ?? 1);
      const lineStart = Number(row.line_start ?? 1);
      const lineEnd = Number(row.line_end ?? lineStart);
      const text = typeof row.aya_text === 'string' ? row.aya_text.trim() : '';
      const pages = parsePageNumbers(row.page);

      for (const p of pages) {
        if (!pageMap[p]) pageMap[p] = [];
        pageMap[p].push({
          surahNumber,
          surahName,
          surahNameEn,
          numberInSurah,
          juz,
          page: p,
          lineStart,
          lineEnd,
          text,
        });
      }
    }

    riwayahPagesCache.set(id, pageMap);
    return pageMap;
  })();

  riwayahInFlight.set(id, promise);
  try {
    return await promise;
  } finally {
    riwayahInFlight.delete(id);
  }
}
