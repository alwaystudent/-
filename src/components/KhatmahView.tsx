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
          <p className="text-xs font-medium text-[#5a3825]">ملحق (2)</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#2b1e16]">
            جدول التلاوة وختم المقرر كاملاً (14 يوماً)
          </h1>
          <p className="text-sm text-[#624e3f] tabular-nums">
            4 ختمات متتالية بمعدل {dailyKhatmahSum} صفحة يومياً (كل ختمة في 3 أيام) لترسيخ المحفوظ في الذاكرة طويلة المدى.
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm tabular-nums shrink-0">
          <div>
            <span className="text-[#634f40]">الأيام: </span>
            <span className="font-bold text-[#2b1e16]">{completedKhatmahDays} / 14</span>
          </div>
          <span className="text-[#ccb698]" aria-hidden="true">·</span>
          <div>
            <span className="text-[#634f40]">الصفحات: </span>
            <span className="font-bold text-[#5a3825]">
              {completedReadingPages} / {totalReadingPages}
            </span>
          </div>
        </div>
      </div>

      {/* Distribution Guideline Strip */}
      <div className="bg-[#fffbf4] app-frame rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#ece0ce]">
          <div className="p-4 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#2b1e16]">الموعد الأول (بعد الفجر)</span>
            <span className="text-sm font-bold text-[#5a3825] tabular-nums">
              {khatmahPagesSplit.fajr} صفحة
            </span>
          </div>
          <div className="p-4 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#2b1e16]">الموعد الثاني (بعد العصر)</span>
            <span className="text-sm font-bold text-[#5a3825] tabular-nums">
              {khatmahPagesSplit.asr} صفحة
            </span>
          </div>
          <div className="p-4 flex items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-[#2b1e16]">الموعد الثالث (بعد العشاء)</span>
              <p className="text-xs text-[#685546]">يمكن قراءتها في صلاة القيام</p>
            </div>
            <span className="text-sm font-bold text-[#5a3825] tabular-nums shrink-0">
              {khatmahPagesSplit.isha} صفحة
            </span>
          </div>
        </div>
      </div>

      {/* 14-Day Table */}
      <div className="bg-[#fffbf4] app-frame rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#5a3825] text-white text-sm">
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الختمة / المرحلة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">اليوم</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الصفحات</th>
                <th className="py-3.5 px-4 font-semibold">مقدار التلاوة اليومي</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">توزيع المواعيد</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap text-center">المتابعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece0ce] text-sm">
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
                          ? 'bg-[#efeae0]'
                          : 'bg-[#f8efdf]'
                        : k.kind === 'exam'
                          ? isDone
                            ? 'bg-[#ede6d9]'
                            : 'bg-[#faf3e8]'
                          : isDone
                            ? 'bg-[#efeae0]'
                            : 'hover:bg-[#f9f1e5]'
                    }`}
                  >
                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          k.kind === 'review'
                            ? 'text-[#805527]'
                            : k.kind === 'exam'
                              ? 'text-[#5a3825]'
                              : 'text-[#423025]'
                        }`}
                      >
                        {k.groupLabel}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <div className="font-bold text-[#2b1e16]">اليوم {k.day}</div>
                      {dateLabel && (
                        <div className="text-[11px] text-[#715e4e]">{dateLabel}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <div className="text-xs font-semibold text-[#392920] tabular-nums">
                        {k.pageRange}
                      </div>
                      {k.pagesCount && (
                        <div className="text-[11px] text-[#6d5a4b] tabular-nums">
                          {k.pagesCount} صفحة
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-middle text-xs sm:text-sm text-[#3a2a20] leading-relaxed min-w-[240px]">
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
                                    ? 'bg-[#e8ebdf] text-[#5a3825]'
                                    : 'bg-[#ece0ce] text-[#604d3e] hover:bg-[#decbb3]'
                                }`}
                              >
                                {slot.label}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-xs text-[#6d5a4b]">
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
                            ? 'bg-[#5a3825] text-white hover:bg-[#432819]'
                            : 'bg-[#fffbf4] border border-[#ceb695] text-[#3a2a20] hover:bg-[#ede6d9]'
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
        <section className="bg-[#fffbf4] app-frame-gold rounded-xl p-5 space-y-4 flex flex-col">
          <div className="pb-3 border-b border-[#ece0ce]">
            <h2 className="text-base font-bold text-[#2b1e16]">
              قائمة اليوم 7: تدارك الأخطاء والمتشابهات
            </h2>
            <p className="text-xs text-[#634f40] mt-0.5">
              تُجمع هنا تلقائياً ملاحظاتك من خطة الـ 23 يوماً والمواضع المتشابهة التي لم تُضبط بعد.
            </p>
          </div>

          <div className="space-y-4 flex-1">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#805527]">
                  ملاحظات التردد المسجلة ({notesFromPlan.length})
                </h3>
              </div>
              {notesFromPlan.length === 0 ? (
                <p className="text-xs text-[#6d5a4b] bg-[#f8f0e4] rounded-lg px-3.5 py-3">
                  لا توجد ملاحظات مسجلة حالياً. عند تدوين أي آية مترددة في تبويب «اليوم» ستظهر هنا للمراجعة.
                </p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto pl-1">
                  {notesFromPlan.map((n) => (
                    <li
                      key={n.day}
                      className="text-xs bg-[#f9f0e1] border border-[#e3c9a0] rounded-lg p-3 space-y-1"
                    >
                      <button
                        type="button"
                        onClick={() => onJumpToPlanDay(n.day)}
                        className="font-bold text-[#704820] hover:underline cursor-pointer tabular-nums"
                      >
                        اليوم {n.day} (ص {n.pageRange})
                      </button>
                      <p className="text-[#3f2e23] leading-relaxed">{n.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#5a3825]">
                  متشابهات بحاجة لمراجعة ({unmasteredMutashabihat.length})
                </h3>
                <button
                  type="button"
                  onClick={onOpenMutashabihat}
                  className="text-xs font-medium text-[#5a3825] hover:underline cursor-pointer"
                >
                  فتح الملحق
                </button>
              </div>
              {unmasteredMutashabihat.length === 0 ? (
                <p className="text-xs text-[#5a3825] bg-[#ede6d9] rounded-lg px-3.5 py-3">
                  تم ضبط جميع المتشابهات المسجلة بحمد الله.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {unmasteredMutashabihat.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      className="text-xs text-[#423025] bg-[#ece0ce] px-2.5 py-1 rounded-md"
                    >
                      {m.title}
                    </span>
                  ))}
                  {unmasteredMutashabihat.length > 6 && (
                    <span className="text-xs text-[#685546] py-1 tabular-nums">
                      +{unmasteredMutashabihat.length - 6} أخرى
                    </span>
                  )}
                </div>
              )}
            </div>

            <label className="block space-y-1.5 pt-2">
              <span className="text-xs font-medium text-[#4a372a]">
                ملاحظات الختمتين (1 و 2) الإضافية
              </span>
              <textarea
                rows={2}
                value={khatmahProgress[7]?.note ?? ''}
                onChange={(e) => onUpdateKhatmahNote(7, e.target.value)}
                placeholder="اكتب الصفحات التي تكرر فيها التردد أثناء الختمتين..."
                className="w-full rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 py-2 text-xs text-[#2b1e16] focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none resize-y"
              />
            </label>
          </div>
        </section>

        {/* Day 14 Random Final Mastery Test Generator */}
        <section className="bg-[#fffbf4] app-frame rounded-xl p-5 space-y-4 flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#ece0ce]">
            <div>
              <h2 className="text-base font-bold text-[#2b1e16]">
                اليوم 14: اختبار الإتقان النهائي
              </h2>
              <p className="text-xs text-[#634f40] mt-0.5">
                ولّد مقطعاً عشوائياً من سورة غافر إلى سورة الناس لقياس رسوخ الحفظ.
              </p>
            </div>
            <button
              type="button"
              onClick={generateRandomTest}
              className="h-9 px-3.5 rounded-lg bg-[#5a3825] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#432819] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>مقطع عشوائي</span>
            </button>
          </div>

          {selectedPrompt ? (
            <div className="bg-[#f0ebe1] rounded-xl p-4 space-y-1.5 text-center">
              <p className="text-xs text-[#5a3825] font-medium">اسرد غيباً المقطع التالي</p>
              <p className="text-2xl font-bold text-[#2b1e16] font-quran">
                سورة {selectedPrompt.surahName}
              </p>
              <p className="text-sm font-semibold text-[#423025] tabular-nums">
                من الآية {selectedPrompt.ayahFrom} إلى الآية {selectedPrompt.ayahTo} · تبدأ السورة ص{' '}
                {selectedPrompt.startPage}
              </p>
            </div>
          ) : (
            <div className="bg-[#f8f0e4] rounded-xl p-6 text-center space-y-2">
              <p className="text-sm text-[#604d3e]">
                اضغط «مقطع عشوائي» لاختيار سورة وموضع آيات عشوائي من نطاق الخطة.
              </p>
            </div>
          )}

          {/* Exam History */}
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#453327] tabular-nums">
                سجل الاختبارات ({examHistory.length})
              </h3>
              {examHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearExamHistory}
                  className="inline-flex items-center gap-1 text-[11px] text-[#6e5b4c] hover:text-[#9c2f2f] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>مسح السجل</span>
                </button>
              )}
            </div>

            {examHistory.length === 0 ? (
              <p className="text-xs text-[#715e4e]">لم تُجرَ اختبارات عشوائية بعد.</p>
            ) : (
              <ul className="space-y-2 max-h-52 overflow-y-auto pl-1">
                {examHistory.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2 px-3 rounded-lg border border-[#e5d5bf] text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#2b1e16]">سورة {item.surahName}</span>
                      <span className="text-[#634f40] tabular-nums">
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
                            ? 'bg-[#5a3825] text-white'
                            : 'bg-[#f2e6d6] text-[#453327] hover:bg-[#e9dcc8]'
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
