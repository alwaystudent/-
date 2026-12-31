import type { LanguageCode } from './types';

// Standard transliterated/localized Surah names (1..114) for non-Arabic UI
// Quranic verses themselves always stay in original Arabic script.
const SURAH_NAMES_LATIN: Record<number, string> = {
  1: 'Al-Fatihah', 2: 'Al-Baqarah', 3: 'Ali Imran', 4: 'An-Nisa', 5: 'Al-Maidah',
  6: 'Al-Anam', 7: 'Al-Araf', 8: 'Al-Anfal', 9: 'At-Tawbah', 10: 'Yunus',
  11: 'Hud', 12: 'Yusuf', 13: 'Ar-Rad', 14: 'Ibrahim', 15: 'Al-Hijr',
  16: 'An-Nahl', 17: 'Al-Isra', 18: 'Al-Kahf', 19: 'Maryam', 20: 'Taha',
  21: 'Al-Anbiya', 22: 'Al-Hajj', 23: 'Al-Muminun', 24: 'An-Nur', 25: 'Al-Furqan',
  26: 'Ash-Shuara', 27: 'An-Naml', 28: 'Al-Qasas', 29: 'Al-Ankabut', 30: 'Ar-Rum',
  31: 'Luqman', 32: 'As-Sajdah', 33: 'Al-Ahzab', 34: 'Saba', 35: 'Fatir',
  36: 'Ya-Sin', 37: 'As-Saffat', 38: 'Sad', 39: 'Az-Zumar', 40: 'Ghafir',
  41: 'Fussilat', 42: 'Ash-Shura', 43: 'Az-Zukhruf', 44: 'Ad-Dukhan', 45: 'Al-Jathiyah',
  46: 'Al-Ahqaf', 47: 'Muhammad', 48: 'Al-Fath', 49: 'Al-Hujurat', 50: 'Qaf',
  51: 'Adh-Dhariyat', 52: 'At-Tur', 53: 'An-Najm', 54: 'Al-Qamar', 55: 'Ar-Rahman',
  56: 'Al-Waqiah', 57: 'Al-Hadid', 58: 'Al-Mujadila', 59: 'Al-Hashr', 60: 'Al-Mumtahanah',
  61: 'As-Saff', 62: 'Al-Jumuah', 63: 'Al-Munafiqun', 64: 'At-Taghabun', 65: 'At-Talaq',
  66: 'At-Tahrim', 67: 'Al-Mulk', 68: 'Al-Qalam', 69: 'Al-Haqqah', 70: 'Al-Maarij',
  71: 'Nuh', 72: 'Al-Jinn', 73: 'Al-Muzzammil', 74: 'Al-Muddaththir', 75: 'Al-Qiyamah',
  76: 'Al-Insan', 77: 'Al-Mursalat', 78: 'An-Naba', 79: 'An-Naziat', 80: 'Abasa',
  81: 'At-Takwir', 82: 'Al-Infitar', 83: 'Al-Mutaffifin', 84: 'Al-Inshiqaq', 85: 'Al-Buruj',
  86: 'At-Tariq', 87: 'Al-Ala', 88: 'Al-Ghashiyah', 89: 'Al-Fajr', 90: 'Al-Balad',
  91: 'Ash-Shams', 92: 'Al-Layl', 93: 'Ad-Duha', 94: 'Ash-Sharh', 95: 'At-Tin',
  96: 'Al-Alaq', 97: 'Al-Qadr', 98: 'Al-Bayyinah', 99: 'Az-Zalzalah', 100: 'Al-Adiyat',
  101: 'Al-Qariah', 102: 'At-Takathur', 103: 'Al-Asr', 104: 'Al-Humazah', 105: 'Al-Fil',
  106: 'Quraysh', 107: 'Al-Maun', 108: 'Al-Kawthar', 109: 'Al-Kafirun', 110: 'An-Nasr',
  111: 'Al-Masad', 112: 'Al-Ikhlas', 113: 'Al-Falaq', 114: 'An-Nas',
};

const SURAH_AR_TO_NUM: Record<string, number> = {
  'الفاتحة': 1, 'البقرة': 2, 'آل عمران': 3, 'النساء': 4, 'المائدة': 5,
  'الأنعام': 6, 'الأعراف': 7, 'الأنفال': 8, 'التوبة': 9, 'يونس': 10,
  'هود': 11, 'يوسف': 12, 'الرعد': 13, 'إبراهيم': 14, 'الحجر': 15,
  'النحل': 16, 'الإسراء': 17, 'الكهف': 18, 'مريم': 19, 'طه': 20,
  'الأنبياء': 21, 'الحج': 22, 'المؤمنون': 23, 'النور': 24, 'الفرقان': 25,
  'الشعراء': 26, 'النمل': 27, 'القصص': 28, 'العنكبوت': 29, 'الروم': 30,
  'لقمان': 31, 'السجدة': 32, 'الأحزاب': 33, 'سبأ': 34, 'فاطر': 35,
  'يس': 36, 'الصافات': 37, 'ص': 38, 'الزمر': 39, 'غافر': 40,
  'فصلت': 41, 'الشورى': 42, 'الزخرف': 43, 'الدخان': 44, 'الجاثية': 45,
  'الأحقاف': 46, 'محمد': 47, 'الفتح': 48, 'الحجرات': 49, 'ق': 50,
  'الذاريات': 51, 'الطور': 52, 'النجم': 53, 'القمر': 54, 'الرحمن': 55,
  'الواقعة': 56, 'الحديد': 57, 'المجادلة': 58, 'الحشر': 59, 'الممتحنة': 60,
  'الصف': 61, 'الجمعة': 62, 'المنافقون': 63, 'التغابن': 64, 'الطلاق': 65,
  'التحريم': 66, 'الملك': 67, 'القلم': 68, 'الحاقة': 69, 'المعارج': 70,
  'نوح': 71, 'الجن': 72, 'المزمل': 73, 'المدثر': 74, 'القيامة': 75,
  'الإنسان': 76, 'المرسلات': 77, 'النبأ': 78, 'النازعات': 79, 'عبس': 80,
  'التكوير': 81, 'الانفطار': 82, 'المطففين': 83, 'الانشقاق': 84, 'البروج': 85,
  'الطارق': 86, 'الأعلى': 87, 'الغاشية': 88, 'الفجر': 89, 'البلد': 90,
  'الشمس': 91, 'الليل': 92, 'الضحى': 93, 'الشرح': 94, 'التين': 95,
  'العلق': 96, 'القدر': 97, 'البينة': 98, 'الزلزلة': 99, 'العاديات': 100,
  'القارعة': 101, 'التكاثر': 102, 'العصر': 103, 'الهمزة': 104, 'الفيل': 105,
  'قريش': 106, 'الماعون': 107, 'الكوثر': 108, 'الكافرون': 109, 'النصر': 110,
  'المسد': 111, 'الإخلاص': 112, 'الفلق': 113, 'الناس': 114,
};

const SURAH_NAMES_ML: Record<number, string> = {
  1: 'അൽ-ഫാതിഹ', 2: 'അൽ-ബഖറ', 3: 'ആലു ഇംറാൻ', 4: 'അന്നിസാഅ്', 5: 'അൽ-മാഇദ',
  6: 'അൽ-അൻആം', 7: 'അൽ-അഅ്റാഫ്', 8: 'അൽ-അൻഫാൽ', 9: 'അത്തൗബ', 10: 'യൂനുസ്',
  11: 'ഹൂദ്', 12: 'യൂസുഫ്', 13: 'അർ-റഅ്ദ്', 14: 'ഇബ്രാഹിം', 15: 'അൽ-ഹിജ്ർ',
  16: 'അന്നഹ്ൽ', 17: 'അൽ-ഇസ്റാഅ്', 18: 'അൽ-കഹ്ഫ്', 19: 'മർയം', 20: 'ത്വാഹാ',
  21: 'അൽ-അമ്പിയാഅ്', 22: 'അൽ-ഹജ്ജ്', 23: 'അൽ-മുഅ്മിനൂൻ', 24: 'അന്നൂർ', 25: 'അൽ-ഫുർഖാൻ',
  26: 'അശ്ശുഅറാഅ്', 27: 'അന്നംൽ', 28: 'അൽ-ഖസസ്', 29: 'അൽ-അൻകബൂത്ത്', 30: 'അർ-റൂം',
  31: 'ലുഖ്മാൻ', 32: 'അസ്സജ്ദ', 33: 'അൽ-അഹ്സാബ്', 34: 'സബഅ്', 35: 'ഫാത്വിർ',
  36: 'യാസീൻ', 37: 'അസ്സാഫ്ഫാത്ത്', 38: 'സ്വാദ്', 39: 'അസ്സുമർ', 40: 'ഗാഫിർ',
  41: 'ഫുസ്സിലത്ത്', 42: 'അശ്ശൂറാ', 43: 'അസ്സുഖ്റുഫ്', 44: 'അദ്ദുഖാൻ', 45: 'അൽ-ജാഥിയ',
  46: 'അൽ-അഹ്ഖാഫ്', 47: 'മുഹമ്മദ്', 48: 'അൽ-ഫത്ഹ്', 49: 'അൽ-ഹുജുറാത്ത്', 50: 'ഖാഫ്',
  51: 'അദ്ദാരിയാത്ത്', 52: 'അത്ത്വൂർ', 53: 'അന്നജ്മ്', 54: 'അൽ-ഖമർ', 55: 'അർ-റഹ്മാൻ',
  56: 'അൽ-വാഖിഅ', 57: 'അൽ-ഹദീദ്', 58: 'അൽ-മുജാദില', 59: 'അൽ-ഹശ്ർ', 60: 'അൽ-മുംതഹിന',
  61: 'അസ്സ്വഫ്ഫ്', 62: 'അൽ-ജുമുഅ', 63: 'അൽ-മുനാഫിഖൂൻ', 64: 'അത്തഗാബുൻ', 65: 'അത്ത്വലാഖ്',
  66: 'അത്തഹ്റീം', 67: 'അൽ-മുൽക്', 68: 'അൽ-ഖലം', 69: 'അൽ-ഹാഖ്ഖ', 70: 'അൽ-മആരിജ്',
  71: 'നൂഹ്', 72: 'അൽ-ജിന്ന്', 73: 'അൽ-മുസ്സമ്മിൽ', 74: 'അൽ-മുദ്ദഥിർ', 75: 'അൽ-ഖിയാമ',
  76: 'അൽ-ഇൻസാൻ', 77: 'അൽ-മുർസലാത്ത്', 78: 'അന്നബഅ്', 79: 'അന്നാസിആത്ത്', 80: 'അബസ',
  81: 'അത്തക്വീർ', 82: 'അൽ-ഇൻഫിത്വാർ', 83: 'അൽ-മുത്വഫ്ഫിഫീൻ', 84: 'അൽ-ഇൻശിഖാഖ്', 85: 'അൽ-ബുറൂജ്',
  86: 'അത്ത്വാരിഖ്', 87: 'അൽ-അഅ്ലാ', 88: 'അൽ-ഗാശിയ', 89: 'അൽ-ഫജ്ർ', 90: 'അൽ-ബലദ്',
  91: 'അശ്ശംസ്', 92: 'അല്ലൈൽ', 93: 'അദ്ദുഹാ', 94: 'അശ്ശർഹ്', 95: 'അത്തീൻ',
  96: 'അൽ-അലഖ്', 97: 'അൽ-ഖദ്ർ', 98: 'അൽ-ബയ്യിന', 99: 'അസ്സൽസല', 100: 'അൽ-ആദിയാത്ത്',
  101: 'അൽ-ഖാരിഅ', 102: 'അത്തകാഥുർ', 103: 'അൽ-അസ്ർ', 104: 'അൽ-ഹുമസ', 105: 'അൽ-ഫീൽ',
  106: 'ഖുറൈശ്', 107: 'അൽ-മാഊൻ', 108: 'അൽ-കൗഥർ', 109: 'അൽ-കാഫിറൂൻ', 110: 'അന്നസ്ർ',
  111: 'അൽ-മസദ്', 112: 'അൽ-ഇഖ്ലാസ്', 113: 'അൽ-ഫലഖ്', 114: 'അന്നാസ്',
};

const SURAH_NAMES_UR: Record<number, string> = {
  1: 'الفاتحہ', 2: 'البقرہ', 3: 'آل عمران', 4: 'النساء', 5: 'المائدہ',
  6: 'الانعام', 7: 'الاعراف', 8: 'الانفال', 9: 'التوبہ', 10: 'یونس',
  11: 'ہود', 12: 'یوسف', 13: 'الرعد', 14: 'ابراہیم', 15: 'الحجر',
  16: 'النحل', 17: 'الاسراء', 18: 'الکہف', 19: 'مریم', 20: 'طہ',
  21: 'الانبیاء', 22: 'الحج', 23: 'المؤمنون', 24: 'النور', 25: 'الفرقان',
  26: 'الشعراء', 27: 'النمل', 28: 'القصص', 29: 'العنکبوت', 30: 'الروم',
  31: 'لقمان', 32: 'السجدہ', 33: 'الاحزاب', 34: 'سبا', 35: 'فاطر',
  36: 'یس', 37: 'الصافات', 38: 'ص', 39: 'الزمر', 40: 'غافر',
  41: 'فصلت', 42: 'الشوریٰ', 43: 'الزخرف', 44: 'الدخان', 45: 'الجاثیہ',
  46: 'الاحقاف', 47: 'محمد', 48: 'الفتح', 49: 'الحجرات', 50: 'ق',
  51: 'الذاریات', 52: 'الطور', 53: 'النجم', 54: 'القمر', 55: 'الرحمٰن',
  56: 'الواقعہ', 57: 'الحدید', 58: 'المجادلہ', 59: 'الحشر', 60: 'الممتحنہ',
  61: 'الصف', 62: 'الجمعہ', 63: 'المنافقون', 64: 'التغابن', 65: 'الطلاق',
  66: 'التحریم', 67: 'الملک', 68: 'القلم', 69: 'الحاقہ', 70: 'المعارج',
  71: 'نوح', 72: 'الجن', 73: 'المزمل', 74: 'المدثر', 75: 'القیامہ',
  76: 'الانسان', 77: 'المرسلات', 78: 'النبأ', 79: 'النازعات', 80: 'عبس',
  81: 'التکویر', 82: 'الانفطار', 83: 'المطففین', 84: 'الانشقاق', 85: 'البروج',
  86: 'الطارق', 87: 'الاعلیٰ', 88: 'الغاشیہ', 89: 'الفجر', 90: 'البلد',
  91: 'الشمس', 92: 'اللیل', 93: 'الضحیٰ', 94: 'الشرح', 95: 'التین',
  96: 'العلق', 97: 'القدر', 98: 'البینہ', 99: 'الزلزلہ', 100: 'العادیات',
  101: 'القارعہ', 102: 'التکاثر', 103: 'العصر', 104: 'الہمزہ', 105: 'الفیل',
  106: 'قریش', 107: 'الماعون', 108: 'الکوثر', 109: 'الکافرون', 110: 'النصر',
  111: 'المسد', 112: 'الاخلاص', 113: 'الفلق', 114: 'الناس',
};

const SURAH_NUM_TO_AR: Record<number, string> = Object.fromEntries(
  Object.entries(SURAH_AR_TO_NUM).map(([name, num]) => [num, name])
);

function stripDiacriticsAndPrefix(raw: string): string {
  return raw
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/^سورة\s+/, '')
    .replace(/إ|أ|آ/g, (m) => (m === 'إ' ? 'إ' : m === 'أ' ? 'أ' : 'آ'))
    .trim();
}

export function translateSurahName(
  lang: LanguageCode,
  surahNumberOrName: number | string,
  fallbackArabic?: string
): string {
  if (lang === 'ar') {
    return typeof surahNumberOrName === 'string'
      ? surahNumberOrName
      : fallbackArabic ?? SURAH_NUM_TO_AR[surahNumberOrName] ?? `سورة ${surahNumberOrName}`;
  }
  let num: number | undefined;
  if (typeof surahNumberOrName === 'number') {
    num = surahNumberOrName;
  } else {
    const cleaned = stripDiacriticsAndPrefix(surahNumberOrName);
    num = SURAH_AR_TO_NUM[cleaned];
    if (!num) {
      // Try looser comparison without hamza variants
      const norm = cleaned.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
      for (const [arName, n] of Object.entries(SURAH_AR_TO_NUM)) {
        const k = arName.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
        if (k === norm) {
          num = n;
          break;
        }
      }
    }
  }
  if (!num) return fallbackArabic ?? String(surahNumberOrName);
  if (lang === 'ml') return SURAH_NAMES_ML[num] ?? SURAH_NAMES_LATIN[num] ?? String(surahNumberOrName);
  if (lang === 'ur') return SURAH_NAMES_UR[num] ?? fallbackArabic ?? String(surahNumberOrName);
  return SURAH_NAMES_LATIN[num] ?? String(surahNumberOrName);
}

export function translateSurahLabel(
  lang: LanguageCode,
  surahNumberOrName: number | string,
  fallbackArabic?: string
): string {
  const name = translateSurahName(lang, surahNumberOrName, fallbackArabic);
  if (lang === 'ar') return name.startsWith('سورة') || name.startsWith('سُورَةُ') ? name : `سورة ${name}`;
  if (lang === 'en') return `Surah ${name}`;
  if (lang === 'fr') return `Sourate ${name}`;
  if (lang === 'ml') return `സൂറ ${name}`;
  return `سورہ ${name}`;
}

export function translateJuzLabel(lang: LanguageCode, n: number): string {
  if (lang === 'ar') return `الجزء ${n}`;
  if (lang === 'en') return `Juz ${n}`;
  if (lang === 'fr') return `Juz ${n}`;
  if (lang === 'ml') return `ജുസ്അ് ${n}`;
  return `پارہ ${n}`;
}

/**
 * Translates structured Arabic portion strings like:
 * - "غافر (1-40)" -> "Ghafir (1-40)"
 * - "الفاتحة" -> "Al-Fatihah"
 * - "البقرة – آل عمران" -> "Al-Baqarah – Ali Imran"
 * - "من سورة غافر إلى سورة الناس" -> "Ghafir – An-Nas"
 * - "المصحف كاملاً (الفاتحة ← الناس)" -> "Complete Quran"
 */
export function translateQuranRefText(lang: LanguageCode, raw: string): string {
  if (!raw || lang === 'ar') return raw;
  let out = raw.trim();
  // Common wrapper phrases
  if (
    out === 'المصحف كاملاً (الفاتحة ← الناس)' ||
    out === 'القرآن الكريم كاملاً' ||
    out === 'المصحف كاملاً' ||
    out === 'كامل القرآن'
  ) {
    return lang === 'en'
      ? 'Full Quran (604 pages)'
      : lang === 'fr'
        ? 'Coran complet (604 pages)'
        : lang === 'ml'
          ? 'സമ്പൂർണ്ണ ഖുർആൻ (604 പേജുകൾ)'
          : 'مکمل قرآن (604 صفحات)';
  }
  out = out
    .replace(
      /المختصر في تفسير القرآن الكريم/g,
      lang === 'en'
        ? 'Al-Mukhtasar fi Tafsir al-Quran'
        : lang === 'fr'
          ? 'Al-Mukhtasar (Tafsir résumé)'
          : lang === 'ml'
            ? 'അൽ-മുഖ്തസർ തഫ്‌സീർ'
            : 'المختصر فی تفسیر القرآن الکریم'
    )
    .replace(
      /الخلاصة من تفسير الطبري/g,
      lang === 'en'
        ? 'Summary of Tafsir al-Tabari'
        : lang === 'fr'
          ? 'Résumé du Tafsir al-Tabari'
          : lang === 'ml'
            ? 'തഫ്‌സീറുത്ത്വബരി സംഗ്രഹം'
            : 'تفسیر طبری کا خلاصہ'
    )
    .replace(
      /\s+كاملة(?=\s|$|[)\-–،,])/g,
      lang === 'en' ? ' (Complete)' : lang === 'fr' ? ' (Complète)' : lang === 'ml' ? ' (പൂർണ്ണം)' : ' (مکمل)'
    )
    .replace(/مراجعة وتثبيت صفحات اليوم/g, lang === 'en' ? "Review today's pages" : lang === 'fr' ? 'Réviser les pages du jour' : lang === 'ml' ? 'ഇന്നത്തെ പേജുകൾ ആവർത്തിക്കുക' : 'آج کے صفحات کا اعادہ')
    .replace(/مراجعة وتثبيت/g, lang === 'en' ? 'Review & consolidate' : lang === 'fr' ? 'Réviser et consolider' : lang === 'ml' ? 'ആവർത്തിക്കുക' : 'اعادہ اور تثبیت')
    .replace(/من\s+الجزء\s+(\d+)\s+إلى\s+الجزء\s+(\d+)/g, (_, a, b) =>
      `${translateJuzLabel(lang, Number(a))} – ${translateJuzLabel(lang, Number(b))}`
    )
    .replace(/الجزء\s+(\d+)/g, (_, a) => translateJuzLabel(lang, Number(a)))
    .replace(/من\s+سورة\s+/g, '')
    .replace(/إلى\s+سورة\s+/g, '– ')
    .replace(/من\s+صفحة\s+(\d+)\s+إلى\s+صفحة\s+(\d+)/g, (_, a, b) =>
      lang === 'en' ? `p. ${a}–${b}` : lang === 'fr' ? `p. ${a}–${b}` : lang === 'ml' ? `പേ. ${a}–${b}` : `ص ${a}–${b}`
    )
    .replace(/صفحة\s+(\d+)/g, (_, a) => (lang === 'ml' ? `പേ. ${a}` : lang === 'ur' ? `ص ${a}` : `p. ${a}`))
    .replace(/ص\s*(\d+)/g, (_, a) => (lang === 'ml' ? `പേ. ${a}` : lang === 'ur' ? `ص ${a}` : `p. ${a}`))
    .replace(/(\d+)\s*آية/g, (_, a) =>
      lang === 'en' ? `${a} ayahs` : lang === 'fr' ? `${a} versets` : lang === 'ml' ? `${a} ആയത്തുകൾ` : `${a} آیات`
    )
    .replace(/آية\s*(\d+)/g, (_, a) =>
      lang === 'en' ? `Ayah ${a}` : lang === 'fr' ? `Verset ${a}` : lang === 'ml' ? `ആയത്ത് ${a}` : `آیت ${a}`
    )
    .replace(/سورة\s+/g, '')
    .replace(/سُورَةُ\s+/g, '');

  // Replace known Arabic surah names (longest first to avoid partial hits)
  const keys = Object.keys(SURAH_AR_TO_NUM).sort((a, b) => b.length - a.length);
  for (const arName of keys) {
    if (out.includes(arName)) {
      const translated = translateSurahName(lang, SURAH_AR_TO_NUM[arName]);
      out = out.split(arName).join(translated);
    }
  }
  return out;
}
