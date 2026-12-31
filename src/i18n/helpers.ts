import { ar, type TranslationKey as BaseTranslationKey } from './locales/ar';
import { en } from './locales/en';
import { fr } from './locales/fr';
import { ml } from './locales/ml';
import { ur } from './locales/ur';
import { extraAr, type ExtraTranslationKey } from './extra/ar';
import { extraEn } from './extra/en';
import { extraFr } from './extra/fr';
import { extraMl } from './extra/ml';
import { extraUr } from './extra/ur';
import { LANGUAGE_MAP, type LanguageCode } from './types';

export type AllTranslationKey = BaseTranslationKey | ExtraTranslationKey;
export type MergedTranslationDict = Record<AllTranslationKey, string>;

const mergedAr: MergedTranslationDict = { ...ar, ...extraAr };
const mergedEn: MergedTranslationDict = { ...en, ...extraEn };
const mergedFr: MergedTranslationDict = { ...fr, ...extraFr };
const mergedMl: MergedTranslationDict = { ...ml, ...extraMl };
const mergedUr: MergedTranslationDict = { ...ur, ...extraUr };

export const DICTIONARIES: Record<LanguageCode, MergedTranslationDict> = {
  ar: mergedAr,
  en: mergedEn,
  fr: mergedFr,
  ml: mergedMl,
  ur: mergedUr,
};

export function getLocaleForLang(lang: LanguageCode): string {
  return LANGUAGE_MAP[lang]?.intlLocale ?? 'ar-SA-u-nu-latn';
}

export function translate(
  lang: LanguageCode,
  key: AllTranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[lang] ?? mergedAr;
  let template: string = dict[key] ?? mergedAr[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return template;
}

/**
 * Translates known built-in Arabic session titles while preserving custom user-renamed titles.
 */
export function translateSessionTitle(
  lang: LanguageCode,
  sessionKey: string,
  rawTitle?: string
): string {
  if (lang === 'ar') return rawTitle ?? sessionKey;
  const trimmed = (rawTitle ?? '').trim();
  if (
    (sessionKey === 'fajr' && (!trimmed || trimmed === 'جلسة الفجر' || trimmed === 'الفجر')) ||
    trimmed === 'جلسة الفجر'
  ) {
    return translate(lang, 'session.fajr');
  }
  if (
    (sessionKey === 'dhuhr' && (!trimmed || trimmed === 'جلسة الظهر' || trimmed === 'الظهر')) ||
    trimmed === 'جلسة الظهر'
  ) {
    return translate(lang, 'session.dhuhr');
  }
  if (
    (sessionKey === 'isha' && (!trimmed || trimmed === 'جلسة العشاء' || trimmed === 'العشاء')) ||
    trimmed === 'جلسة العشاء'
  ) {
    return translate(lang, 'session.isha');
  }
  const ordinals = [
    'الأول',
    'الثاني',
    'الثالث',
    'الرابع',
    'الخامس',
    'السادس',
    'السابع',
    'الثامن',
    'التاسع',
    'العاشر',
  ];
  const ordIdx = ordinals.findIndex((ord) => trimmed === `الموعد ${ord}`);
  if (ordIdx >= 0) {
    return translate(lang, 'session.defaultOrdinal', { n: ordIdx + 1 });
  }
  if (trimmed === 'موعد إضافي' || trimmed === 'الموعد') {
    return translate(lang, 'session.defaultOrdinal', { n: 1 });
  }
  return trimmed || sessionKey;
}

/**
 * Translates default full-Quran/scope titles cleanly while preserving custom user titles.
 */
export function translatePlanOrScopeTitle(lang: LanguageCode, raw: string): string {
  let trimmed = raw.trim();
  if (!trimmed) return translate(lang, 'app.fullName');
  if (lang === 'ar') return trimmed;

  const copySuffix =
    lang === 'en'
      ? ' (Copy)'
      : lang === 'fr'
        ? ' (Copie)'
        : lang === 'ml'
          ? ' (പകർപ്പ്)'
          : ' (نقل)';
  const hadCopySuffix = /\s*\(نسخة\)\s*$/.test(trimmed);
  if (hadCopySuffix) {
    trimmed = trimmed.replace(/\s*\(نسخة\)\s*$/, '').trim();
  }

  let out = trimmed;
  if (
    trimmed === 'خطة تثبيت وإتقان القرآن الكريم' ||
    trimmed === 'خطة حفظ وتثبيت المصحف كاملاً' ||
    trimmed === 'المصحف كاملاً (الفاتحة ← الناس)' ||
    trimmed === 'القرآن الكريم كاملاً' ||
    trimmed === 'المصحف كاملاً' ||
    trimmed === 'كامل القرآن'
  ) {
    out = translate(lang, 'common.allQuran');
  } else {
    // Handle "من الجزء X إلى الجزء Y"
    const juzRangeMatch = trimmed.match(/من\s+الجزء\s+(\d+)\s+إلى\s+الجزء\s+(\d+)/);
    if (juzRangeMatch) {
      out = `${translate(lang, 'common.juzShort', { n: juzRangeMatch[1] })} – ${juzRangeMatch[2]}`;
    } else {
      const singleJuzMatch = trimmed.match(/^الجزء\s+(\d+)$/);
      if (singleJuzMatch) {
        out = translate(lang, 'common.juzShort', { n: singleJuzMatch[1] });
      } else {
        // Handle "من ص X إلى ص Y" or "من صفحة X إلى صفحة Y"
        const pageRangeMatch = trimmed.match(/(?:صفحة|ص)\s*(\d+)\s*[-–إلى]+\s*(?:صفحة|ص)?\s*(\d+)/);
        if (pageRangeMatch) {
          out = translate(lang, 'common.pageShort', {
            range: `${pageRangeMatch[1]}–${pageRangeMatch[2]}`,
          });
        }
      }
    }
  }

  return hadCopySuffix ? `${out}${copySuffix}` : out;
}

export function formatTime12hLocalized(lang: LanguageCode, hhmm?: string): string {
  const safe = hhmm && /^\d{2}:\d{2}$/.test(hhmm) ? hhmm : '09:00';
  const [hStr, mStr] = safe.split(':');
  const h24 = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  const period = translate(lang, h24 >= 12 ? 'schedule.pm' : 'schedule.am');
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatCountdownLocalized(lang: LanguageCode, diffMinutes: number): string {
  if (diffMinutes <= 0) return translate(lang, 'schedule.now');
  if (diffMinutes < 60) return translate(lang, 'schedule.inMinutes', { m: diffMinutes });
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours < 24) {
    return mins > 0
      ? translate(lang, 'schedule.inHoursMins', { h: hours, m: mins })
      : translate(lang, 'schedule.inHours', { h: hours });
  }
  const days = Math.floor(hours / 24);
  if (days === 1) return translate(lang, 'schedule.tomorrow');
  if (days === 2) return translate(lang, 'schedule.inTwoDays');
  return translate(lang, 'schedule.inDays', { d: days });
}

export function formatDateLocalized(
  lang: LanguageCode,
  startDateStr: string,
  dayOffset: number
): string | null {
  if (!startDateStr) return null;
  const parts = startDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  date.setDate(date.getDate() + dayOffset);
  const intlLocale = LANGUAGE_MAP[lang]?.intlLocale ?? 'ar-SA-u-nu-latn';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return `${date.getDate()}/${date.getMonth() + 1}`;
  }
}

export function formatDaysSummaryLocalized(
  lang: LanguageCode,
  days?: number[],
  repeatWeekly = false,
  onceDate?: string
): string {
  const intlLocale = LANGUAGE_MAP[lang]?.intlLocale ?? 'ar-SA-u-nu-latn';
  if (!repeatWeekly) {
    if (onceDate && /^\d{4}-\d{2}-\d{2}$/.test(onceDate)) {
      try {
        const dt = new Date(`${onceDate}T12:00:00`);
        const formatted = new Intl.DateTimeFormat(intlLocale, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }).format(dt);
        return translate(lang, 'schedule.onceDate', { date: formatted });
      } catch {
        return translate(lang, 'schedule.onceDate', { date: onceDate });
      }
    }
    return translate(lang, 'schedule.once');
  }

  const normalized =
    Array.isArray(days) && days.length > 0
      ? Array.from(new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)))
      : [6, 0, 1, 2, 3, 4, 5];

  if (normalized.length === 7) return translate(lang, 'schedule.daily');

  const set = new Set(normalized);
  const workDays = [0, 1, 2, 3, 4];
  const weekendDays = [5, 6];
  if (normalized.length === 5 && workDays.every((d) => set.has(d))) {
    return translate(lang, 'schedule.workdays');
  }
  if (normalized.length === 2 && weekendDays.every((d) => set.has(d))) {
    return translate(lang, 'schedule.weekend');
  }

  const order = [6, 0, 1, 2, 3, 4, 5];
  const names = order
    .filter((w) => set.has(w))
    .map((w) => translate(lang, `day.short.${w}` as AllTranslationKey));
  const sep = lang === 'ar' || lang === 'ur' ? '، ' : ', ';
  if (names.length <= 3) {
    return translate(lang, 'schedule.weeklyDays', { days: names.join(sep) });
  }
  return translate(lang, 'schedule.moreDays', {
    days: names.slice(0, 2).join(sep),
    count: names.length - 2,
  });
}

/**
 * Translates common Arabic Undo labels emitted by usePlanState into the active language.
 */
export function translateUndoLabel(lang: LanguageCode, rawLabel: string): string {
  if (lang === 'ar') return rawLabel;
  const exactMap: Record<string, Record<Exclude<LanguageCode, 'ar'>, string>> = {
    'تبديل حالة الورد': {
      en: 'toggle session completion',
      fr: 'statut de la session',
      ml: 'സെഷൻ നില മാറ്റൽ',
      ur: 'نشست کی حالت تبدیل',
    },
    'تحديث العداد': {
      en: 'update counter',
      fr: 'mise à jour du compteur',
      ml: 'കൗണ്ടർ മാറ്റം',
      ur: 'کاؤنٹر اپ ڈیٹ',
    },
    'تصفير / إعادة الورد': {
      en: 'reset/restart session',
      fr: 'réinitialiser la session',
      ml: 'സെഷൻ പുനഃസജ്ജമാക്കൽ',
      ur: 'ورد دوبارہ شروع',
    },
    'إضافة خطة جديدة': {
      en: 'add new plan',
      fr: 'ajouter un plan',
      ml: 'പുതിയ പദ്ധതി ചേർക്കൽ',
      ur: 'نیا منصوبہ شامل',
    },
    'تعديل الخطة': {
      en: 'edit plan',
      fr: 'modifier le plan',
      ml: 'പദ്ധതി തിരുത്തൽ',
      ur: 'منصوبہ ترمیم',
    },
    'نسخ الخطة': {
      en: 'duplicate plan',
      fr: 'dupliquer le plan',
      ml: 'പദ്ധതി പകർപ്പാക്കൽ',
      ur: 'منصوبے کی نقل',
    },
    'حذف الخطة': {
      en: 'delete plan',
      fr: 'supprimer le plan',
      ml: 'പദ്ധതി നീക്കം',
      ur: 'منصوبہ حذف',
    },
    'تبديل الخطة': {
      en: 'switch plan',
      fr: 'changer de plan',
      ml: 'പദ്ധതി മാറ്റം',
      ur: 'منصوبہ تبدیل',
    },
    'تحديث التكرارات': {
      en: 'update repetitions',
      fr: 'mise à jour des répétitions',
      ml: 'ആവർത്തന മാറ്റം',
      ur: 'تکرار اپ ڈیٹ',
    },
    'إعادة ضبط التكرارات': {
      en: 'reset repetitions',
      fr: 'réinitialiser les répétitions',
      ml: 'ആവർത്തന പുനഃസജ്ജീകരണം',
      ur: 'تکرار ری سیٹ',
    },
    'إعادة ضبط المواعيد': {
      en: 'reset schedule',
      fr: 'réinitialiser les horaires',
      ml: 'സമയ പുനഃസജ്ജീകരണം',
      ur: 'اوقات ری سیٹ',
    },
    'تصفير التقدم': {
      en: 'reset progress',
      fr: 'réinitialiser le progrès',
      ml: 'പുരോഗതി മായ്ക്കൽ',
      ur: 'پیش رفت صاف',
    },
    'إعادة ضبط المصنع': {
      en: 'factory reset',
      fr: 'réinitialisation complète',
      ml: 'ഫാക്ടറി റീസെറ്റ്',
      ur: 'مکمل ری سیٹ',
    },
    'تحديث المتشابهات': {
      en: 'update similar verses',
      fr: 'versets similaires',
      ml: 'സമാന ആയത്ത് മാറ്റം',
      ur: 'متشابہات اپ ڈیٹ',
    },
    'إنشاء خطة جديدة': {
      en: 'create new plan',
      fr: 'créer un plan',
      ml: 'പുതിയ പദ്ധതി സൃഷ്ടിക്കൽ',
      ur: 'نیا منصوبہ بنائیں',
    },
    'تكرار الخطة': {
      en: 'duplicate plan',
      fr: 'dupliquer le plan',
      ml: 'പദ്ധതി പകർപ്പാക്കൽ',
      ur: 'منصوبے کی نقل',
    },
    'تغيير نطاق الخطة': {
      en: 'change plan scope',
      fr: 'modifier la portée du plan',
      ml: 'പദ്ധതി പരിധി മാറ്റൽ',
      ur: 'منصوبے کی حد تبدیل',
    },
    'تعديل أعداد التكرار': {
      en: 'update repetition targets',
      fr: 'modifier les répétitions',
      ml: 'ആവർത്തന എണ്ണം മാറ്റൽ',
      ur: 'تکرار کی تعداد تبدیل',
    },
    'إضافة موعد جديد': {
      en: 'add new session',
      fr: 'ajouter une session',
      ml: 'പുതിയ സെഷൻ ചേർക്കൽ',
      ur: 'نئی نشست شامل',
    },
    'حذف موعد': {
      en: 'delete session',
      fr: 'supprimer une session',
      ml: 'സെഷൻ നീക്കം ചെയ്യൽ',
      ur: 'نشست حذف',
    },
    'إعادة ضبط جدول الأيام': {
      en: 'reset daily schedule',
      fr: 'réinitialiser le calendrier',
      ml: 'ദിവസ പട്ടിക പുനഃസജ്ജമാക്കൽ',
      ur: 'یومیہ جدول ری سیٹ',
    },
    'تغيير حالة المتشابه': {
      en: 'toggle similar verse status',
      fr: 'statut du verset similaire',
      ml: 'സമാന ആയത്ത് നില മാറ്റൽ',
      ur: 'متشابہ کی حالت تبدیل',
    },
    'إضافة متشابه': {
      en: 'add similar verse',
      fr: 'ajouter un verset similaire',
      ml: 'സമാന ആയത്ത് ചേർക്കൽ',
      ur: 'متشابہ شامل کریں',
    },
    'حذف المتشابه': {
      en: 'delete similar verse',
      fr: 'supprimer un verset similaire',
      ml: 'സമാന ആയത്ത് നീക്കം',
      ur: 'متشابہ حذف کریں',
    },
    'تحديث نتيجة الاختبار': {
      en: 'update test result',
      fr: 'mettre à jour le résultat',
      ml: 'പരീക്ഷാ ഫലം മാറ്റൽ',
      ur: 'ٹیسٹ نتیجہ اپ ڈیٹ',
    },
    'مسح سجل الاختبارات': {
      en: 'clear test history',
      fr: "effacer l'historique des tests",
      ml: 'പരീക്ഷാ ചരിത്രം മായ്ക്കൽ',
      ur: 'ٹیسٹ ریکارڈ صاف کریں',
    },
    'تغيير تاريخ البداية': {
      en: 'change start date',
      fr: 'modifier la date de début',
      ml: 'ആരംഭ തീയതി മാറ്റൽ',
      ur: 'آغاز کی تاریخ تبدیل',
    },
    'استيراد نسخة احتياطية': {
      en: 'import backup',
      fr: 'importer une sauvegarde',
      ml: 'ബാക്കപ്പ് ഇറക്കുമതി',
      ur: 'بیک اپ درآمد',
    },
    'حذف جميع البيانات': {
      en: 'delete all data',
      fr: 'supprimer toutes les données',
      ml: 'എല്ലാ ഡാറ്റയും മായ്ക്കൽ',
      ur: 'تمام ڈیٹا حذف کریں',
    },
  };
  if (exactMap[rawLabel]) return exactMap[rawLabel][lang];

  const switchMatch = rawLabel.match(/^تغيير الخطة إلى «(.+)»$/);
  if (switchMatch) {
    return `${translate(lang, 'switcher.label')}: ${translatePlanOrScopeTitle(lang, switchMatch[1])}`;
  }
  const createMatch = rawLabel.match(/^إنشاء خطة «(.+)»$/);
  if (createMatch) {
    return `${exactMap['إنشاء خطة جديدة'][lang]}: ${translatePlanOrScopeTitle(lang, createMatch[1])}`;
  }
  const deleteMatch = rawLabel.match(/^حذف خطة «(.+)»$/);
  if (deleteMatch) {
    return `${exactMap['حذف الخطة'][lang]}: ${translatePlanOrScopeTitle(lang, deleteMatch[1])}`;
  }
  const completeMatch = rawLabel.match(/^(إلغاء إتمام|إتمام)\s+(.+)$/);
  if (completeMatch) {
    const title = translateSessionTitle(lang, '', completeMatch[2]);
    return `${translate(lang, 'common.edit')}: ${title}`;
  }
  const resetCntMatch = rawLabel.match(/^تصفير عدادات\s+(.+)$/);
  if (resetCntMatch) {
    const title = translateSessionTitle(lang, '', resetCntMatch[1]);
    return `${translate(lang, 'common.reset')}: ${title}`;
  }
  const counterMatch = rawLabel.match(/^تحديث عداد\s+(.+)$/);
  if (counterMatch) {
    return exactMap['تحديث العداد'][lang];
  }

  return rawLabel;
}
