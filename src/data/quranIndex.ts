import { DayPlan } from '../types/plan';

export interface FullSurahMeta {
  number: number;
  name: string;
  ayahs: number;
  startPage: number;
}

export interface JuzMeta {
  number: number;
  name: string;
  startPage: number;
  endPage: number;
}

// Standard 604-page Madinah Mushaf (Hafs 'an 'Asim)
export const ALL_SURAHS: FullSurahMeta[] = [
  { number: 1, name: 'الفاتحة', ayahs: 7, startPage: 1 },
  { number: 2, name: 'البقرة', ayahs: 286, startPage: 2 },
  { number: 3, name: 'آل عمران', ayahs: 200, startPage: 50 },
  { number: 4, name: 'النساء', ayahs: 176, startPage: 77 },
  { number: 5, name: 'المائدة', ayahs: 120, startPage: 106 },
  { number: 6, name: 'الأنعام', ayahs: 165, startPage: 128 },
  { number: 7, name: 'الأعراف', ayahs: 206, startPage: 151 },
  { number: 8, name: 'الأنفال', ayahs: 75, startPage: 177 },
  { number: 9, name: 'التوبة', ayahs: 129, startPage: 187 },
  { number: 10, name: 'يونس', ayahs: 109, startPage: 208 },
  { number: 11, name: 'هود', ayahs: 123, startPage: 221 },
  { number: 12, name: 'يوسف', ayahs: 111, startPage: 235 },
  { number: 13, name: 'الرعد', ayahs: 43, startPage: 249 },
  { number: 14, name: 'إبراهيم', ayahs: 52, startPage: 255 },
  { number: 15, name: 'الحجر', ayahs: 99, startPage: 262 },
  { number: 16, name: 'النحل', ayahs: 128, startPage: 267 },
  { number: 17, name: 'الإسراء', ayahs: 111, startPage: 282 },
  { number: 18, name: 'الكهف', ayahs: 110, startPage: 293 },
  { number: 19, name: 'مريم', ayahs: 98, startPage: 305 },
  { number: 20, name: 'طه', ayahs: 135, startPage: 312 },
  { number: 21, name: 'الأنبياء', ayahs: 112, startPage: 322 },
  { number: 22, name: 'الحج', ayahs: 78, startPage: 332 },
  { number: 23, name: 'المؤمنون', ayahs: 118, startPage: 342 },
  { number: 24, name: 'النور', ayahs: 64, startPage: 350 },
  { number: 25, name: 'الفرقان', ayahs: 77, startPage: 359 },
  { number: 26, name: 'الشعراء', ayahs: 227, startPage: 367 },
  { number: 27, name: 'النمل', ayahs: 93, startPage: 377 },
  { number: 28, name: 'القصص', ayahs: 88, startPage: 385 },
  { number: 29, name: 'العنكبوت', ayahs: 69, startPage: 396 },
  { number: 30, name: 'الروم', ayahs: 60, startPage: 404 },
  { number: 31, name: 'لقمان', ayahs: 34, startPage: 411 },
  { number: 32, name: 'السجدة', ayahs: 30, startPage: 415 },
  { number: 33, name: 'الأحزاب', ayahs: 73, startPage: 418 },
  { number: 34, name: 'سبأ', ayahs: 54, startPage: 428 },
  { number: 35, name: 'فاطر', ayahs: 45, startPage: 434 },
  { number: 36, name: 'يس', ayahs: 83, startPage: 440 },
  { number: 37, name: 'الصافات', ayahs: 182, startPage: 446 },
  { number: 38, name: 'ص', ayahs: 88, startPage: 453 },
  { number: 39, name: 'الزمر', ayahs: 75, startPage: 458 },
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

export const ALL_JUZ: JuzMeta[] = [
  { number: 1, name: 'الجزء الأول (آلم)', startPage: 1, endPage: 21 },
  { number: 2, name: 'الجزء الثاني (سيقول)', startPage: 22, endPage: 41 },
  { number: 3, name: 'الجزء الثالث (تلك الرسل)', startPage: 42, endPage: 61 },
  { number: 4, name: 'الجزء الرابع (لن تنالوا)', startPage: 62, endPage: 81 },
  { number: 5, name: 'الجزء الخامس (والمحصنات)', startPage: 82, endPage: 101 },
  { number: 6, name: 'الجزء السادس (لا يحب الله)', startPage: 102, endPage: 121 },
  { number: 7, name: 'الجزء السابع (وإذا سمعوا)', startPage: 122, endPage: 141 },
  { number: 8, name: 'الجزء الثامن (ولو أننا)', startPage: 142, endPage: 161 },
  { number: 9, name: 'الجزء التاسع (قال الملأ)', startPage: 162, endPage: 181 },
  { number: 10, name: 'الجزء العاشر (واعلموا)', startPage: 182, endPage: 201 },
  { number: 11, name: 'الجزء الحادي عشر (يعتذرون)', startPage: 202, endPage: 221 },
  { number: 12, name: 'الجزء الثاني عشر (وما من دابة)', startPage: 222, endPage: 241 },
  { number: 13, name: 'الجزء الثالث عشر (وما أبرئ)', startPage: 242, endPage: 261 },
  { number: 14, name: 'الجزء الرابع عشر (ربما)', startPage: 262, endPage: 281 },
  { number: 15, name: 'الجزء الخامس عشر (سبحان الذي)', startPage: 282, endPage: 301 },
  { number: 16, name: 'الجزء السادس عشر (قال ألم)', startPage: 302, endPage: 321 },
  { number: 17, name: 'الجزء السابع عشر (اقترب)', startPage: 322, endPage: 341 },
  { number: 18, name: 'الجزء الثامن عشر (قد أفلح)', startPage: 342, endPage: 361 },
  { number: 19, name: 'الجزء التاسع عشر (وقال الذين)', startPage: 362, endPage: 381 },
  { number: 20, name: 'الجزء العشرون (أمن خلق)', startPage: 382, endPage: 401 },
  { number: 21, name: 'الجزء الحادي والعشرون (اتل ما أوحي)', startPage: 402, endPage: 421 },
  { number: 22, name: 'الجزء الثاني والعشرون (ومن يقنت)', startPage: 422, endPage: 441 },
  { number: 23, name: 'الجزء الثالث والعشرون (وما لي)', startPage: 442, endPage: 461 },
  { number: 24, name: 'الجزء الرابع والعشرون (فمن أظلم)', startPage: 462, endPage: 481 },
  { number: 25, name: 'الجزء الخامس والعشرون (إليه يرد)', startPage: 482, endPage: 501 },
  { number: 26, name: 'الجزء السادس والعشرون (حم)', startPage: 502, endPage: 521 },
  { number: 27, name: 'الجزء السابع والعشرون (قال فما خطبكم)', startPage: 522, endPage: 541 },
  { number: 28, name: 'الجزء الثامن والعشرون (قد سمع الله)', startPage: 542, endPage: 561 },
  { number: 29, name: 'الجزء التاسع والعشرون (تبارك)', startPage: 562, endPage: 581 },
  { number: 30, name: 'الجزء الثلاثون (عمّ)', startPage: 582, endPage: 604 },
];

export type ScopeMode = 'default' | 'surahs' | 'juz' | 'pages' | 'ayahs';

export interface PlanScopeConfig {
  mode: ScopeMode;
  fromSurah: number; // 1..114
  toSurah: number; // 1..114
  fromAyah: number; // 1..ayahs
  toAyah: number; // 1..ayahs
  fromJuz: number; // 1..30
  toJuz: number; // 1..30
  fromPage: number; // 1..604
  toPage: number; // 1..604
  pagesPerDay: number; // 1..30
  distributionMode: 'pagesPerDay' | 'totalDays';
  targetDays: number; // 1..365
}

export function getSurahEndPage(surahNumber: number): number {
  const idx = ALL_SURAHS.findIndex((s) => s.number === surahNumber);
  if (idx === -1) return 604;
  if (idx === ALL_SURAHS.length - 1) return 604;
  const next = ALL_SURAHS[idx + 1];
  return Math.max(ALL_SURAHS[idx].startPage, next.startPage - 1);
}

export function getSurahByNumber(num: number): FullSurahMeta {
  return ALL_SURAHS.find((s) => s.number === num) ?? ALL_SURAHS[0];
}

export function getJuzByNumber(num: number): JuzMeta {
  return ALL_JUZ.find((j) => j.number === num) ?? ALL_JUZ[0];
}

export function getSurahsOnPageRange(startPage: number, endPage: number): FullSurahMeta[] {
  const lo = Math.max(1, Math.min(startPage, endPage));
  const hi = Math.min(604, Math.max(startPage, endPage));
  return ALL_SURAHS.filter((s) => {
    const sEnd = getSurahEndPage(s.number);
    return s.startPage <= hi && sEnd >= lo;
  });
}

export function describePageRange(startPage: number, endPage: number): string {
  const surahs = getSurahsOnPageRange(startPage, endPage);
  if (surahs.length === 0) return `ص ${startPage} - ${endPage}`;
  if (surahs.length === 1) {
    const s = surahs[0];
    const sStart = s.startPage;
    const sEnd = getSurahEndPage(s.number);
    const totalSpan = Math.max(1, sEnd - sStart + 1);
    const aFrom = Math.max(1, Math.floor(((startPage - sStart) / totalSpan) * s.ayahs) + 1);
    const aTo = Math.min(
      s.ayahs,
      Math.max(aFrom, Math.ceil(((endPage - sStart + 1) / totalSpan) * s.ayahs))
    );
    return `${s.name} (${aFrom} - ${aTo})`;
  }
  const first = surahs[0];
  const last = surahs[surahs.length - 1];
  if (surahs.length === 2) {
    const fEnd = getSurahEndPage(first.number);
    const fSpan = Math.max(1, fEnd - first.startPage + 1);
    const fFrom = Math.max(1, Math.floor(((startPage - first.startPage) / fSpan) * first.ayahs) + 1);
    const lSpan = Math.max(1, getSurahEndPage(last.number) - last.startPage + 1);
    const lTo = Math.min(
      last.ayahs,
      Math.max(1, Math.ceil(((endPage - last.startPage + 1) / lSpan) * last.ayahs))
    );
    return `${first.name} (${fFrom} - ${first.ayahs}) + ${last.name} (1 - ${lTo})`;
  }
  return `${first.name} ← ${last.name} (${surahs.length} سور)`;
}

export function resolveScopeSummary(scope: PlanScopeConfig): {
  label: string;
  startPage: number;
  endPage: number;
  totalPages: number;
  estimatedDays: number;
} {
  if (scope.mode === 'surahs') {
    const lo = Math.min(scope.fromSurah, scope.toSurah);
    const hi = Math.max(scope.fromSurah, scope.toSurah);
    const sFrom = getSurahByNumber(lo);
    const sTo = getSurahByNumber(hi);
    const startPage = sFrom.startPage;
    const endPage = getSurahEndPage(hi);
    const totalPages = Math.max(1, endPage - startPage + 1);
    const estimatedDays =
      scope.distributionMode === 'totalDays'
        ? Math.max(1, Math.min(365, scope.targetDays))
        : Math.max(1, Math.ceil(totalPages / Math.max(1, scope.pagesPerDay)));
    return {
      label:
        lo === 1 && hi === 114
          ? 'المصحف كاملاً (الفاتحة ← الناس)'
          : lo === hi
            ? `سورة ${sFrom.name}`
            : `من سورة ${sFrom.name} إلى سورة ${sTo.name}`,
      startPage,
      endPage,
      totalPages,
      estimatedDays,
    };
  }

  if (scope.mode === 'juz') {
    const lo = Math.min(scope.fromJuz, scope.toJuz);
    const hi = Math.max(scope.fromJuz, scope.toJuz);
    const jFrom = getJuzByNumber(lo);
    const jTo = getJuzByNumber(hi);
    const startPage = jFrom.startPage;
    const endPage = jTo.endPage;
    const totalPages = Math.max(1, endPage - startPage + 1);
    const estimatedDays =
      scope.distributionMode === 'totalDays'
        ? Math.max(1, Math.min(365, scope.targetDays))
        : Math.max(1, Math.ceil(totalPages / Math.max(1, scope.pagesPerDay)));
    return {
      label:
        lo === 1 && hi === 30
          ? 'المصحف كاملاً (30 جزءاً)'
          : lo === hi
            ? `الجزء ${lo}`
            : `من الجزء ${lo} إلى الجزء ${hi}`,
      startPage,
      endPage,
      totalPages,
      estimatedDays,
    };
  }

  if (scope.mode === 'pages') {
    const startPage = Math.max(1, Math.min(scope.fromPage, scope.toPage));
    const endPage = Math.min(604, Math.max(scope.fromPage, scope.toPage));
    const totalPages = Math.max(1, endPage - startPage + 1);
    const estimatedDays =
      scope.distributionMode === 'totalDays'
        ? Math.max(1, Math.min(365, scope.targetDays))
        : Math.max(1, Math.ceil(totalPages / Math.max(1, scope.pagesPerDay)));
    return {
      label:
        startPage === 1 && endPage === 604
          ? 'المصحف كاملاً (604 صفحة)'
          : `من ص ${startPage} إلى ص ${endPage}`,
      startPage,
      endPage,
      totalPages,
      estimatedDays,
    };
  }

  if (scope.mode === 'ayahs') {
    const sFrom = getSurahByNumber(scope.fromSurah);
    const sTo = getSurahByNumber(scope.toSurah);
    const orderedSameOrForward = sFrom.number <= sTo.number;
    const startS = orderedSameOrForward ? sFrom : sTo;
    const endS = orderedSameOrForward ? sTo : sFrom;
    const aFrom = Math.max(1, Math.min(startS.ayahs, orderedSameOrForward ? scope.fromAyah : scope.toAyah));
    const aTo = Math.max(
      startS.number === endS.number ? aFrom : 1,
      Math.min(endS.ayahs, orderedSameOrForward ? scope.toAyah : scope.fromAyah)
    );

    const startSEnd = getSurahEndPage(startS.number);
    const startSpan = Math.max(1, startSEnd - startS.startPage + 1);
    const endSEnd = getSurahEndPage(endS.number);
    const endSpan = Math.max(1, endSEnd - endS.startPage + 1);

    const startPage = Math.min(
      604,
      startS.startPage + Math.floor(((aFrom - 1) / Math.max(1, startS.ayahs)) * startSpan)
    );
    const endPage = Math.max(
      startPage,
      Math.min(604, endS.startPage + Math.floor(((aTo - 1) / Math.max(1, endS.ayahs)) * endSpan))
    );
    const totalPages = Math.max(1, endPage - startPage + 1);
    const estimatedDays =
      scope.distributionMode === 'totalDays'
        ? Math.max(1, Math.min(365, scope.targetDays))
        : Math.max(1, Math.ceil(totalPages / Math.max(1, scope.pagesPerDay)));

    return {
      label:
        startS.number === endS.number
          ? `${startS.name} (${aFrom} - ${aTo})`
          : `${startS.name} (${aFrom}) ← ${endS.name} (${aTo})`,
      startPage,
      endPage,
      totalPages,
      estimatedDays,
    };
  }

  return {
    label: 'من سورة غافر إلى سورة الناس',
    startPage: 467,
    endPage: 604,
    totalPages: 138,
    estimatedDays: 23,
  };
}

export function buildCustomPlanDays(scope: PlanScopeConfig): DayPlan[] {
  // Handle single-surah or narrow ayah-by-ayah division cleanly!
  if (scope.mode === 'ayahs') {
    const sFrom = getSurahByNumber(scope.fromSurah);
    const sTo = getSurahByNumber(scope.toSurah);
    if (sFrom.number === sTo.number) {
      const lo = Math.max(1, Math.min(sFrom.ayahs, Math.min(scope.fromAyah, scope.toAyah)));
      const hi = Math.max(lo, Math.min(sFrom.ayahs, Math.max(scope.fromAyah, scope.toAyah)));
      const totalAyahs = hi - lo + 1;
      const daysCount =
        scope.distributionMode === 'totalDays'
          ? Math.max(1, Math.min(totalAyahs, Math.min(365, scope.targetDays)))
          : Math.max(1, Math.min(365, Math.ceil((resolveScopeSummary(scope).totalPages) / Math.max(1, scope.pagesPerDay))));

      const result: DayPlan[] = [];
      let prevLabel = 'لا يوجد';
      const baseSummary = resolveScopeSummary(scope);

      for (let d = 0; d < daysCount; d++) {
        const dayLo = lo + Math.floor((d * totalAyahs) / daysCount);
        const dayHi =
          d === daysCount - 1
            ? hi
            : Math.max(dayLo, lo + Math.floor(((d + 1) * totalAyahs) / daysCount) - 1);
        const span = dayHi - dayLo + 1;

        const split1 = dayLo + Math.floor(span / 3);
        const split2 = dayLo + Math.floor((span * 2) / 3);
        const fText = `${sFrom.name} (${dayLo} - ${Math.max(dayLo, Math.min(dayHi, split1))})`;
        const dStart = Math.min(dayHi, Math.max(dayLo, split1 + (span > 1 ? 1 : 0)));
        const dEnd = Math.min(dayHi, Math.max(dStart, split2));
        const dText = span >= 2 ? `${sFrom.name} (${dStart} - ${dEnd})` : `${sFrom.name} (${dayLo} - ${dayHi})`;
        const iStart = Math.min(dayHi, Math.max(dStart, dEnd + (span > 2 ? 1 : 0)));
        const iText = span >= 3 ? `${sFrom.name} (${iStart} - ${dayHi})` : `${sFrom.name} (${dayLo} - ${dayHi})`;
        const fullToday = `${sFrom.name} (${dayLo} - ${dayHi})`;

        result.push({
          day: d + 1,
          pageRange:
            baseSummary.startPage === baseSummary.endPage
              ? `${baseSummary.startPage}`
              : `${baseSummary.startPage} - ${baseSummary.endPage}`,
          startPage: baseSummary.startPage,
          endPage: baseSummary.endPage,
          surahTags: [sFrom.name],
          sessions: {
            fajr: { yesterdayText: prevLabel, newText: fText },
            dhuhr: {
              newText: dText,
              farText: `${sFrom.name} (${lo} - ${Math.max(lo, dayLo)})`,
              farPages: `${baseSummary.startPage}`,
            },
            isha: {
              newText: iText,
              nearLinkText: `${sFrom.name} (${lo}) ← ${sFrom.name} (${dayHi})`,
              isFinalPlan: d === daysCount - 1,
            },
          },
        });
        prevLabel = fullToday;
      }
      return result;
    }
  }

  const summary = resolveScopeSummary(scope);
  const { startPage, endPage, totalPages } = summary;
  const daysCount = summary.estimatedDays;

  const result: DayPlan[] = [];
  let prevDayLabel = 'لا يوجد';
  const startSurah = getSurahsOnPageRange(startPage, startPage)[0];

  for (let d = 0; d < daysCount; d++) {
    const pStart = startPage + Math.floor((d * totalPages) / daysCount);
    const pEnd =
      d === daysCount - 1
        ? endPage
        : Math.max(pStart, startPage + Math.floor(((d + 1) * totalPages) / daysCount) - 1);

    const daySpan = pEnd - pStart + 1;
    const fStart = pStart;
    const fEnd = Math.min(pEnd, pStart + Math.floor(daySpan / 3) - (daySpan >= 3 ? 1 : 0));
    const dStart = daySpan >= 3 ? Math.min(pEnd, fEnd + 1) : pStart;
    const dEnd =
      daySpan >= 3
        ? Math.min(pEnd, dStart + Math.floor((pEnd - dStart) / 2))
        : pEnd;
    const iStart = daySpan >= 3 ? Math.min(pEnd, dEnd + 1) : pStart;
    const iEnd = pEnd;

    // Rotating far review inside the user's selected scope
    const farSpan = Math.min(Math.max(1, daySpan), totalPages);
    const farOffset = ((d + Math.max(1, Math.floor(daysCount / 2))) * farSpan) % totalPages;
    const farStart = startPage + farOffset;
    const farEnd = Math.min(endPage, farStart + farSpan - 1);

    const endSurahToday = getSurahsOnPageRange(pEnd, pEnd).slice(-1)[0];
    const tags = getSurahsOnPageRange(pStart, pEnd).map((s) => s.name);

    result.push({
      day: d + 1,
      pageRange: pStart === pEnd ? `${pStart}` : `${pStart} - ${pEnd}`,
      startPage: pStart,
      endPage: pEnd,
      surahTags: tags,
      sessions: {
        fajr: {
          yesterdayText: prevDayLabel,
          newText: describePageRange(fStart, Math.max(fStart, fEnd)),
        },
        dhuhr: {
          newText: describePageRange(dStart, Math.max(dStart, dEnd)),
          farText: describePageRange(farStart, farEnd),
          farPages: farStart === farEnd ? `${farStart}` : `${farStart} - ${farEnd}`,
        },
        isha: {
          newText: describePageRange(iStart, Math.max(iStart, iEnd)),
          nearLinkText: `${startSurah?.name ?? `ص ${startPage}`} ← ${
            endSurahToday?.name ?? `ص ${pEnd}`
          }`,
          isFinalPlan: d === daysCount - 1,
        },
      },
    });

    prevDayLabel = describePageRange(pStart, pEnd);
  }

  return result;
}
