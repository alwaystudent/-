import React, { useMemo, useState } from 'react';
import { BookOpen, Check, RotateCcw } from 'lucide-react';
import {
  ALL_JUZ,
  ALL_SURAHS,
  PlanScopeConfig,
  ScopeMode,
  getSurahByNumber,
  resolveScopeSummary,
} from '../data/quranIndex';
import { DEFAULT_SCOPE } from '../hooks/usePlanState';

interface ScopeBuilderSectionProps {
  currentScope: PlanScopeConfig;
  onApplyScope: (scope: PlanScopeConfig, resetProgress: boolean) => void;
  onNotify: (msg: string) => void;
}

const MODE_TABS: { id: Exclude<ScopeMode, 'default'>; label: string }[] = [
  { id: 'surahs', label: 'حسب السور' },
  { id: 'juz', label: 'حسب الأجزاء' },
  { id: 'pages', label: 'حسب الصفحات' },
  { id: 'ayahs', label: 'حسب الآيات' },
];

export function ScopeBuilderSection({
  currentScope,
  onApplyScope,
  onNotify,
}: ScopeBuilderSectionProps) {
  const [draft, setDraft] = useState<PlanScopeConfig>(() => ({
    ...currentScope,
    mode: currentScope.mode === 'default' ? 'surahs' : currentScope.mode,
  }));
  const [resetOnApply, setResetOnApply] = useState(false);

  const fromSurahMeta = useMemo(() => getSurahByNumber(draft.fromSurah), [draft.fromSurah]);
  const toSurahMeta = useMemo(() => getSurahByNumber(draft.toSurah), [draft.toSurah]);

  const previewSummary = useMemo(() => resolveScopeSummary(draft), [draft]);
  const activeSummary = useMemo(() => resolveScopeSummary(currentScope), [currentScope]);

  const handleModeChange = (mode: Exclude<ScopeMode, 'default'>) => {
    setDraft((prev) => ({ ...prev, mode }));
  };

  const handleApply = () => {
    onApplyScope(draft, resetOnApply);
    onNotify(
      `تم إنشاء وتطبيق خطة جديدة: ${previewSummary.label} (${previewSummary.totalPages} صفحة في ${previewSummary.estimatedDays} يوماً).`
    );
  };

  const handleRestoreDefault = () => {
    const def = { ...DEFAULT_SCOPE };
    setDraft({ ...def, mode: 'surahs' });
    onApplyScope(def, false);
    onNotify('تمت استعادة خطة غافر - الناس الأصلية (138 صفحة في 23 يوماً).');
  };

  return (
    <section className="bg-[#fffbf4] app-frame rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#ece0ce]">
        <div>
          <h2 className="text-base font-bold text-[#2b1e16] inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#5a3825]" />
            <span>تحديد مقدار المحفوظ (السور، الأجزاء، الصفحات، الآيات)</span>
          </h2>
          <p className="text-xs text-[#634f40] mt-0.5 tabular-nums">
            النطاق الحالي: <strong className="text-[#5a3825]">{activeSummary.label}</strong> ·{' '}
            {activeSummary.totalPages} صفحة · {activeSummary.estimatedDays} يوماً
          </p>
        </div>

        {currentScope.mode !== 'default' && (
          <button
            type="button"
            onClick={handleRestoreDefault}
            className="text-xs font-medium text-[#634f40] hover:text-[#5a3825] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>استعادة خطة غافر - الناس الأصلية</span>
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div
        className="inline-flex flex-wrap items-center p-1 bg-[#e5d5bf] rounded-lg gap-1"
        role="tablist"
        aria-label="طريقة اختيار مقدار المحفوظ"
      >
        {MODE_TABS.map((tab) => {
          const active = draft.mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeChange(tab.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#fffbf4] text-[#5a3825] shadow-sm'
                  : 'text-[#624e3f] hover:text-[#2b1e16]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Mode-Specific Controls */}
      {draft.mode === 'surahs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">من سورة</span>
            <select
              value={draft.fromSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  fromSurah: num,
                  toSurah: Math.max(num, prev.toSurah),
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.name} (ص {s.startPage})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">إلى سورة</span>
            <select
              value={draft.toSurah}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, toSurah: Number(e.target.value) }))
              }
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.name} ({s.ayahs} آية)
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {draft.mode === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">من الجزء</span>
            <select
              value={draft.fromJuz}
              onChange={(e) => {
                const num = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  fromJuz: num,
                  toJuz: Math.max(num, prev.toJuz),
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {ALL_JUZ.map((j) => (
                <option key={j.number} value={j.number}>
                  {j.name} (ص {j.startPage}–{j.endPage})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">إلى الجزء</span>
            <select
              value={draft.toJuz}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, toJuz: Number(e.target.value) }))
              }
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {ALL_JUZ.map((j) => (
                <option key={j.number} value={j.number}>
                  {j.name} (ص {j.startPage}–{j.endPage})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {draft.mode === 'pages' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">من صفحة (1 - 604)</span>
            <input
              type="number"
              min={1}
              max={604}
              value={draft.fromPage}
              onChange={(e) => {
                const v = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                setDraft((prev) => ({ ...prev, fromPage: v }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm tabular-nums focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">إلى صفحة (1 - 604)</span>
            <input
              type="number"
              min={1}
              max={604}
              value={draft.toPage}
              onChange={(e) => {
                const v = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                setDraft((prev) => ({ ...prev, toPage: v }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm tabular-nums focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            />
          </label>
        </div>
      )}

      {draft.mode === 'ayahs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">من سورة</span>
            <select
              value={draft.fromSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                setDraft((prev) => {
                  const nextToSurah = prev.toSurah < num ? num : prev.toSurah;
                  const nextToMeta = getSurahByNumber(nextToSurah);
                  return {
                    ...prev,
                    fromSurah: num,
                    fromAyah: 1,
                    toSurah: nextToSurah,
                    toAyah:
                      nextToSurah === prev.toSurah
                        ? Math.min(prev.toAyah, nextToMeta.ayahs)
                        : nextToMeta.ayahs,
                  };
                });
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025] tabular-nums">
              من آية (1 - {fromSurahMeta.ayahs})
            </span>
            <select
              value={Math.min(draft.fromAyah, fromSurahMeta.ayahs)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  fromAyah: val,
                  toAyah:
                    prev.fromSurah === prev.toSurah && prev.toAyah < val
                      ? val
                      : prev.toAyah,
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm tabular-nums focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {Array.from({ length: fromSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  آية {n}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025]">إلى سورة</span>
            <select
              value={draft.toSurah}
              onChange={(e) => {
                const num = Number(e.target.value);
                const meta = getSurahByNumber(num);
                setDraft((prev) => ({
                  ...prev,
                  toSurah: num,
                  toAyah: meta.ayahs,
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {ALL_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#423025] tabular-nums">
              إلى آية (1 - {toSurahMeta.ayahs})
            </span>
            <select
              value={Math.min(draft.toAyah, toSurahMeta.ayahs)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDraft((prev) => ({
                  ...prev,
                  toAyah: val,
                  fromAyah:
                    prev.fromSurah === prev.toSurah && prev.fromAyah > val
                      ? val
                      : prev.fromAyah,
                }));
              }}
              className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm tabular-nums focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none"
            >
              {Array.from({ length: toSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  آية {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Distribution Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-[#ece0ce] items-end">
        <div className="md:col-span-5 space-y-1.5">
          <span className="text-xs font-semibold text-[#423025]">طريقة توزيع المقدار</span>
          <div className="inline-flex w-full p-1 bg-[#f0e4d4] rounded-lg">
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, distributionMode: 'pagesPerDay' }))
              }
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                draft.distributionMode === 'pagesPerDay'
                  ? 'bg-[#fffbf4] text-[#5a3825] shadow-sm'
                  : 'text-[#624e3f]'
              }`}
            >
              صفحات يومياً
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, distributionMode: 'totalDays' }))
              }
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                draft.distributionMode === 'totalDays'
                  ? 'bg-[#fffbf4] text-[#5a3825] shadow-sm'
                  : 'text-[#624e3f]'
              }`}
            >
              عدد الأيام المستهدف
            </button>
          </div>
        </div>

        <div className="md:col-span-3">
          {draft.distributionMode === 'pagesPerDay' ? (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#423025]">المقدار اليومي (صفحة)</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={draft.pagesPerDay}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  el.select();
                  window.setTimeout(() => {
                    if (document.activeElement === el) el.select();
                  }, 0);
                }}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    pagesPerDay: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                  }))
                }
                className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm tabular-nums focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none focus:ring-2 focus:ring-[#5a3825]/15"
              />
            </label>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#423025]">عدد الأيام الكلي</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                value={draft.targetDays}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  el.select();
                  window.setTimeout(() => {
                    if (document.activeElement === el) el.select();
                  }, 0);
                }}
                onClick={(e) => e.currentTarget.select()}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    targetDays: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                  }))
                }
                className="w-full h-10 rounded-lg border border-[#d1ba9a] bg-[#fcf6ec] px-3 text-sm tabular-nums focus:bg-[#fffbf4] focus:border-[#5a3825] focus:outline-none focus:ring-2 focus:ring-[#5a3825]/15"
              />
            </label>
          )}
        </div>

        <div className="md:col-span-4 bg-[#f1e5d6] rounded-lg px-4 py-2.5 flex items-center justify-between text-xs tabular-nums">
          <div>
            <span className="text-[#634f40]">المعاينة: </span>
            <strong className="text-[#2b1e16]">{previewSummary.totalPages} صفحة</strong>
          </div>
          <span className="text-[#ccb698]" aria-hidden="true">·</span>
          <div>
            <strong className="text-[#5a3825]">{previewSummary.estimatedDays} يوماً</strong>
          </div>
        </div>
      </div>

      {/* Apply Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <label className="inline-flex items-center gap-2 text-xs text-[#554134] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={resetOnApply}
            onChange={(e) => setResetOnApply(e.target.checked)}
            className="w-4 h-4 rounded border-[#c6b093] accent-[#5a3825]"
          />
          <span>تصفير علامات الإنجاز القديمة عند تطبيق الخطة الجديدة</span>
        </label>

        <button
          type="button"
          onClick={handleApply}
          className="h-10 px-5 rounded-lg bg-[#5a3825] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#432819] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>إنشاء وتطبيق الخطة الجديدة</span>
        </button>
      </div>
    </section>
  );
}
