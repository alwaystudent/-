import React, { useState } from 'react';
import { Check, RefreshCw, Trash2, AlertCircle } from 'lucide-react';
import { KHATMAH_DAYS, SURAHS_IN_SCOPE } from '../data/planData';
import { AppState, KhatmahDayProgress, MutashabihItem } from '../types/plan';
import { formatPlanDate } from '../utils/dateUtils';

interface KhatmahViewProps {
  startDate: string;
  khatmahProgress: Record<number, KhatmahDayProgress>;
  notesFromPlan: { day: number; pageRange: string; note: string }[];
  unmasteredMutashabihat: MutashabihItem[];
  examHistory: AppState['examHistory'];
  completedKhatmahDays: number;
  completedReadingPages: number;
  dailyKhatmahSum: number;
  khatmahPagesSplit: { fajr: number; asr: number; isha: number };
  onToggleDay: (day: number) => void;
  onToggleSlot: (day: number, slot: 'fajr' | 'asr' | 'isha') => void;
  onUpdateKhatmahNote: (day: number, note: string) => void;
  onAddExamRecord: (
    record: Omit<AppState['examHistory'][number], 'id' | 'timestamp'>
  ) => void;
  onMarkExamResult: (id: string, passed: boolean) => void;
  onClearExamHistory: () => void;
  onJumpToPlanDay: (day: number) => void;
  onOpenMutashabihat: () => void;
}

export function KhatmahView({
  startDate,
  khatmahProgress,
  notesFromPlan,
  unmasteredMutashabihat,
  examHistory,
  completedKhatmahDays,
  completedReadingPages,
  dailyKhatmahSum,
  khatmahPagesSplit,
  onToggleDay,
  onToggleSlot,
  onUpdateKhatmahNote,
  onAddExamRecord,
  onMarkExamResult,
  onClearExamHistory,
  onJumpToPlanDay,
  onOpenMutashabihat,
}: KhatmahViewProps) {
  const [selectedPrompt, setSelectedPrompt] = useState<{
    surahName: string;
    ayahFrom: number;
    ayahTo: number;
    startPage: number;
  } | null>(null);

  const generateRandomTest = () => {
    const surah = SURAHS_IN_SCOPE[Math.floor(Math.random() * SURAHS_IN_SCOPE.length)];
    const span = Math.min(surah.ayahs, surah.ayahs <= 10 ? surah.ayahs : 8);
    const maxStart = Math.max(1, surah.ayahs - span + 1);
    const ayahFrom = Math.floor(Math.random() * maxStart) + 1;
    const ayahTo = Math.min(surah.ayahs, ayahFrom + span - 1);

    const next = {
      surahName: surah.name,
      ayahFrom,
      ayahTo,
      startPage: surah.startPage,
    };
    setSelectedPrompt(next);
    onAddExamRecord({
      ...next,
      passed: null,
    });
  };

  const totalReadingPages = 12 * dailyKhatmahSum;

  return (
    <div className="space-y-8">
      {/* Intro */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#0d4234]">ملحق (2)</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1c2420]">
            جدول التلاوة وختم المقرر كاملاً (14 يوماً)
          </h1>
          <p className="text-sm text-[#58635b] tabular-nums">
            4 ختمات متتالية بمعدل {dailyKhatmahSum} صفحة يومياً (كل ختمة في 3 أيام) لترسيخ المحفوظ في الذاكرة طويلة المدى.
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm tabular-nums shrink-0">
          <div>
            <span className="text-[#5b665e]">الأيام: </span>
            <span className="font-bold text-[#1c2420]">{completedKhatmahDays} / 14</span>
          </div>
          <span className="text-[#d4cbb6]" aria-hidden="true">·</span>
          <div>
            <span className="text-[#5b665e]">الصفحات: </span>
            <span className="font-bold text-[#0d4234]">
              {completedReadingPages} / {totalReadingPages}
            </span>
          </div>
        </div>
      </div>

      {/* Distribution Guideline Strip */}
      <div className="bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#efe8d8]">
          <div className="p-4 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#1c2420]">الموعد الأول (بعد الفجر)</span>
            <span className="text-sm font-bold text-[#0d4234] tabular-nums">
              {khatmahPagesSplit.fajr} صفحة
            </span>
          </div>
          <div className="p-4 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#1c2420]">الموعد الثاني (بعد العصر)</span>
            <span className="text-sm font-bold text-[#0d4234] tabular-nums">
              {khatmahPagesSplit.asr} صفحة
            </span>
          </div>
          <div className="p-4 flex items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-[#1c2420]">الموعد الثالث (بعد العشاء)</span>
              <p className="text-xs text-[#616c64]">يمكن قراءتها في صلاة القيام</p>
            </div>
            <span className="text-sm font-bold text-[#0d4234] tabular-nums shrink-0">
              {khatmahPagesSplit.isha} صفحة
            </span>
          </div>
        </div>
      </div>

      {/* 14-Day Table */}
      <div className="bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#0d4234] text-white text-sm">
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الختمة / المرحلة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">اليوم</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الصفحات</th>
                <th className="py-3.5 px-4 font-semibold">مقدار التلاوة اليومي</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">توزيع المواعيد</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap text-center">المتابعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8d8] text-sm">
              {KHATMAH_DAYS.map((k) => {
                const p = khatmahProgress[k.day];
                const isDone = Boolean(p?.done);
                const dateLabel = formatPlanDate(startDate, 23 + k.day - 1);

                return (
                  <tr
                    key={k.day}
                    className={`transition-colors ${
                      k.kind === 'review'
                        ? isDone
                          ? 'bg-[#ecf3ee]'
                          : 'bg-[#fbf3df]'
                        : k.kind === 'exam'
                          ? isDone
                            ? 'bg-[#e7f0ea]'
                            : 'bg-[#faf6ee]'
                          : isDone
                            ? 'bg-[#ecf3ee]'
                            : 'hover:bg-[#faf6ec]'
                    }`}
                  >
                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          k.kind === 'review'
                            ? 'text-[#8e6211]'
                            : k.kind === 'exam'
                              ? 'text-[#0d4234]'
                              : 'text-[#303f37]'
                        }`}
                      >
                        {k.groupLabel}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <div className="font-bold text-[#1c2420]">اليوم {k.day}</div>
                      {dateLabel && (
                        <div className="text-[11px] text-[#6d776f]">{dateLabel}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <div className="text-xs font-semibold text-[#24302a] tabular-nums">
                        {k.pageRange}
                      </div>
                      {k.pagesCount && (
                        <div className="text-[11px] text-[#67716a] tabular-nums">
                          {k.pagesCount} صفحة
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-middle text-xs sm:text-sm text-[#26332c] leading-relaxed min-w-[240px]">
                      {k.description}
                    </td>

                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      {k.kind === 'reading' ? (
                        <div className="inline-flex items-center gap-1.5">
                          {(
                            [
                              { key: 'fajr', label: `فجر ${khatmahPagesSplit.fajr}` },
                              { key: 'asr', label: `عصر ${khatmahPagesSplit.asr}` },
                              { key: 'isha', label: `عشاء ${khatmahPagesSplit.isha}` },
                            ] as const
                          ).map((slot) => {
                            const active = Boolean(p?.slots[slot.key]);
                            return (
                              <button
                                key={slot.key}
                                type="button"
                                onClick={() => onToggleSlot(k.day, slot.key)}
                                className={`h-8 px-2.5 rounded-md text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#e4eee7] text-[#0d4234]'
                                    : 'bg-[#efe8d8] text-[#56625a] hover:bg-[#e4dbc6]'
                                }`}
                              >
                                {slot.label}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-xs text-[#67716a]">
                          {k.kind === 'review' ? 'راجع القائمة أدناه' : 'استخدم المولد أدناه'}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-middle text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleDay(k.day)}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isDone
                            ? 'bg-[#0d4234] text-white hover:bg-[#093026]'
                            : 'bg-[#fffdf8] border border-[#d6c9a9] text-[#26332c] hover:bg-[#e7f0ea]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{k.actionLabel}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Actionable Day 7 Weak-Spots Review + Day 14 Random Final Test */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Day 7 Weak Spots Aggregator */}
        <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-5 space-y-4 flex flex-col">
          <div className="pb-3 border-b border-[#efe8d8]">
            <h2 className="text-base font-bold text-[#1c2420]">
              قائمة اليوم 7: تدارك الأخطاء والمتشابهات
            </h2>
            <p className="text-xs text-[#5b665e] mt-0.5">
              تُجمع هنا تلقائياً ملاحظاتك من خطة الـ 23 يوماً والمواضع المتشابهة التي لم تُضبط بعد.
            </p>
          </div>

          <div className="space-y-4 flex-1">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#8e6211]">
                  ملاحظات التردد المسجلة ({notesFromPlan.length})
                </h3>
              </div>
              {notesFromPlan.length === 0 ? (
                <p className="text-xs text-[#67716a] bg-[#f9f5eb] rounded-lg px-3.5 py-3">
                  لا توجد ملاحظات مسجلة حالياً. عند تدوين أي آية مترددة في تبويب «اليوم» ستظهر هنا للمراجعة.
                </p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto pl-1">
                  {notesFromPlan.map((n) => (
                    <li
                      key={n.day}
                      className="text-xs bg-[#fbf4e2] border border-[#e6cf9b] rounded-lg p-3 space-y-1"
                    >
                      <button
                        type="button"
                        onClick={() => onJumpToPlanDay(n.day)}
                        className="font-bold text-[#7d540d] hover:underline cursor-pointer tabular-nums"
                      >
                        اليوم {n.day} (ص {n.pageRange})
                      </button>
                      <p className="text-[#2c3a32] leading-relaxed">{n.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#0d4234]">
                  متشابهات بحاجة لمراجعة ({unmasteredMutashabihat.length})
                </h3>
                <button
                  type="button"
                  onClick={onOpenMutashabihat}
                  className="text-xs font-medium text-[#0d4234] hover:underline cursor-pointer"
                >
                  فتح الملحق
                </button>
              </div>
              {unmasteredMutashabihat.length === 0 ? (
                <p className="text-xs text-[#0d4234] bg-[#e8f1eb] rounded-lg px-3.5 py-3">
                  تم ضبط جميع المتشابهات المسجلة بحمد الله.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {unmasteredMutashabihat.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      className="text-xs text-[#303f37] bg-[#efe8d8] px-2.5 py-1 rounded-md"
                    >
                      {m.title}
                    </span>
                  ))}
                  {unmasteredMutashabihat.length > 6 && (
                    <span className="text-xs text-[#616c64] py-1 tabular-nums">
                      +{unmasteredMutashabihat.length - 6} أخرى
                    </span>
                  )}
                </div>
              )}
            </div>

            <label className="block space-y-1.5 pt-2">
              <span className="text-xs font-medium text-[#38463e]">
                ملاحظات الختمتين (1 و 2) الإضافية
              </span>
              <textarea
                rows={2}
                value={khatmahProgress[7]?.note ?? ''}
                onChange={(e) => onUpdateKhatmahNote(7, e.target.value)}
                placeholder="اكتب الصفحات التي تكرر فيها التردد أثناء الختمتين..."
                className="w-full rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 py-2 text-xs text-[#1c2420] focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none resize-y"
              />
            </label>
          </div>
        </section>

        {/* Day 14 Random Final Mastery Test Generator */}
        <section className="bg-[#fffdf8] app-frame rounded-xl p-5 space-y-4 flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#efe8d8]">
            <div>
              <h2 className="text-base font-bold text-[#1c2420]">
                اليوم 14: اختبار الإتقان النهائي
              </h2>
              <p className="text-xs text-[#5b665e] mt-0.5">
                ولّد مقطعاً عشوائياً من سورة غافر إلى سورة الناس لقياس رسوخ الحفظ.
              </p>
            </div>
            <button
              type="button"
              onClick={generateRandomTest}
              className="h-9 px-3.5 rounded-lg bg-[#0d4234] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#093026] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>مقطع عشوائي</span>
            </button>
          </div>

          {selectedPrompt ? (
            <div className="bg-[#edf3ef] rounded-xl p-4 space-y-1.5 text-center">
              <p className="text-xs text-[#0d4234] font-medium">اسرد غيباً المقطع التالي</p>
              <p className="text-2xl font-bold text-[#1c2420] font-quran">
                سورة {selectedPrompt.surahName}
              </p>
              <p className="text-sm font-semibold text-[#303f37] tabular-nums">
                من الآية {selectedPrompt.ayahFrom} إلى الآية {selectedPrompt.ayahTo} · تبدأ السورة ص{' '}
                {selectedPrompt.startPage}
              </p>
            </div>
          ) : (
            <div className="bg-[#f9f5eb] rounded-xl p-6 text-center space-y-2">
              <p className="text-sm text-[#56625a]">
                اضغط «مقطع عشوائي» لاختيار سورة وموضع آيات عشوائي من نطاق الخطة.
              </p>
            </div>
          )}

          {/* Exam History */}
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#34423a] tabular-nums">
                سجل الاختبارات ({examHistory.length})
              </h3>
              {examHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearExamHistory}
                  className="inline-flex items-center gap-1 text-[11px] text-[#69736c] hover:text-[#9c2f2f] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>مسح السجل</span>
                </button>
              )}
            </div>

            {examHistory.length === 0 ? (
              <p className="text-xs text-[#6d776f]">لم تُجرَ اختبارات عشوائية بعد.</p>
            ) : (
              <ul className="space-y-2 max-h-52 overflow-y-auto pl-1">
                {examHistory.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2 px-3 rounded-lg border border-[#e9e0cc] text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#1c2420]">سورة {item.surahName}</span>
                      <span className="text-[#5b665e] tabular-nums">
                        {' '}
                        · آية {item.ayahFrom}–{item.ayahTo}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMarkExamResult(item.id, true)}
                        className={`h-7 px-2 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          item.passed === true
                            ? 'bg-[#0d4234] text-white'
                            : 'bg-[#f4eee2] text-[#34423a] hover:bg-[#ede6d6]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>متقن</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkExamResult(item.id, false)}
                        className={`h-7 px-2 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          item.passed === false
                            ? 'bg-[#9c2f2f] text-white'
                            : 'bg-[#f5f2f2] text-[#5c3d3d] hover:bg-[#ebdcdc]'
                        }`}
                      >
                        <AlertCircle className="w-3 h-3" />
                        <span>مراجعة</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
