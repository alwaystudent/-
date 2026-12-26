import React, { useMemo, useState } from 'react';
import { Check, Copy, Loader2, Pencil, Plus, Share2, Trash2, X } from 'lucide-react';
import {
  ALL_JUZ,
  ALL_SURAHS,
  PlanScopeConfig,
  ScopeMode,
  getSurahByNumber,
  resolveScopeSummary,
} from '../data/quranIndex';
import type { SavedPlan } from '../types/plan';
import { getTodayISO } from '../utils/dateUtils';
import { exportOrSharePlanPdf } from '../utils/planPdf';

export interface PlanSummaryItem {
  id: string;
  title: string;
  ownerName: string;
  scopeLabel: string;
  totalPages: number;
  totalDays: number;
  completedDays: number;
  percent: number;
  mode: ScopeMode;
  createdAt: string;
}

interface PlansManagerSectionProps {
  plans: PlanSummaryItem[];
  savedPlans: SavedPlan[];
  activePlanId: string;
  defaultOpenCreator?: boolean;
  initialEditPlanId?: string | null;
  onSelectPlan: (id: string) => void;
  onAddPlan: (payload: {
    customPlanTitle: string;
    ownerName: string;
    scope: PlanScopeConfig;
    startDate?: string;
    inheritSettings?: boolean;
  }) => void;
  onUpdatePlan: (
    planId: string,
    payload: {
      customPlanTitle: string;
      ownerName: string;
      startDate: string;
      scope: PlanScopeConfig;
      resetProgress?: boolean;
    }
  ) => void;
  onDuplicatePlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
  onFormModeChange?: (mode: 'closed' | 'create' | 'edit') => void;
}

const SCOPE_TABS: { id: Exclude<ScopeMode, 'default'>; label: string }[] = [
  { id: 'juz', label: 'حسب الأجزاء' },
  { id: 'surahs', label: 'حسب السور' },
  { id: 'pages', label: 'حسب الصفحات' },
  { id: 'ayahs', label: 'حسب الآيات' },
];

const INITIAL_DRAFT_SCOPE: PlanScopeConfig = {
  mode: 'juz',
  fromSurah: 2,
  toSurah: 2,
  fromAyah: 1,
  toAyah: 50,
  fromJuz: 30,
  toJuz: 30,
  fromPage: 582,
  toPage: 604,
  pagesPerDay: 2,
  distributionMode: 'pagesPerDay',
  targetDays: 12,
};

function toEditableScope(scope: PlanScopeConfig): PlanScopeConfig {
  if (scope.mode === 'default') {
    return {
      ...scope,
      mode: 'surahs',
      fromSurah: 40,
      toSurah: 114,
      fromPage: 467,
      toPage: 604,
    };
  }
  return { ...scope };
}

export function PlansManagerSection({
  plans,
  savedPlans,
  activePlanId,
  defaultOpenCreator = false,
  initialEditPlanId = null,
  onSelectPlan,
  onAddPlan,
  onUpdatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onNotify,
  onFormModeChange,
}: PlansManagerSectionProps) {
  const initialEditPlan = initialEditPlanId
    ? savedPlans.find((sp) => sp.id === initialEditPlanId) ?? null
    : null;

  const [formMode, setFormMode] = useState<'closed' | 'create' | 'edit'>(() =>
    initialEditPlan ? 'edit' : defaultOpenCreator ? 'create' : 'closed'
  );
  const [editingPlanId, setEditingPlanId] = useState<string | null>(
    initialEditPlan ? initialEditPlan.id : null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exportingPlanId, setExportingPlanId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState(
    initialEditPlan ? initialEditPlan.settings.customPlanTitle : ''
  );
  const [newOwner, setNewOwner] = useState(
    initialEditPlan ? initialEditPlan.settings.ownerName : ''
  );
  const [newStartDate, setNewStartDate] = useState(
    initialEditPlan ? initialEditPlan.startDate : ''
  );
  const [inheritSettings, setInheritSettings] = useState(true);
  const [resetOnEdit, setResetOnEdit] = useState(false);
  const [draft, setDraft] = useState<PlanScopeConfig>(() =>
    initialEditPlan
      ? toEditableScope(initialEditPlan.settings.scope)
      : { ...INITIAL_DRAFT_SCOPE }
  );

  const fromSurahMeta = useMemo(() => getSurahByNumber(draft.fromSurah), [draft.fromSurah]);
  const toSurahMeta = useMemo(() => getSurahByNumber(draft.toSurah), [draft.toSurah]);
  const preview = useMemo(() => resolveScopeSummary(draft), [draft]);

  const updateFormMode = (mode: 'closed' | 'create' | 'edit') => {
    setFormMode(mode);
    onFormModeChange?.(mode);
  };

  const closeForm = () => {
    updateFormMode('closed');
    setEditingPlanId(null);
    setResetOnEdit(false);
  };

  const openCreateForm = () => {
    if (formMode === 'create') {
      closeForm();
      return;
    }
    setEditingPlanId(null);
    setNewTitle('');
    setNewOwner('');
    setNewStartDate('');
    setInheritSettings(true);
    setResetOnEdit(false);
    setDraft({ ...INITIAL_DRAFT_SCOPE });
    updateFormMode('create');
  };

  const openEditForm = (planId: string) => {
    const target = savedPlans.find((sp) => sp.id === planId);
    if (!target) return;
    setEditingPlanId(target.id);
    setNewTitle(target.settings.customPlanTitle);
    setNewOwner(target.settings.ownerName);
    setNewStartDate(target.startDate);
    setResetOnEdit(false);
    setDraft(toEditableScope(target.settings.scope));
    updateFormMode('edit');
    setConfirmDeleteId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = newTitle.trim() || preview.label;

    if (formMode === 'edit' && editingPlanId) {
      onUpdatePlan(editingPlanId, {
        customPlanTitle: finalTitle,
        ownerName: newOwner.trim(),
        startDate: newStartDate,
        scope: draft,
        resetProgress: resetOnEdit,
      });
      onNotify(
        `تم تحديث خطة «${finalTitle}» (${preview.totalPages} صفحة في ${preview.estimatedDays} يوماً).`
      );
      closeForm();
      return;
    }

    onAddPlan({
      customPlanTitle: finalTitle,
      ownerName: newOwner.trim(),
      scope: draft,
      startDate: newStartDate,
      inheritSettings,
    });
    onNotify(
      `تمت إضافة خطة «${finalTitle}» (${preview.totalPages} صفحة في ${preview.estimatedDays} يوماً) وتفعيلها.`
    );
    setNewTitle('');
    setNewOwner('');
    setNewStartDate('');
    closeForm();
  };

  const handleExportPdf = async (planId: string) => {
    const target = savedPlans.find((sp) => sp.id === planId);
    if (!target || exportingPlanId) return;
    setExportingPlanId(planId);
    try {
      const result = await exportOrSharePlanPdf(target, 'share');
      onNotify(result.message);
    } catch {
      onNotify('تعذر إنشاء ملف PDF للخطة. حاول مرة أخرى.', 'err');
    } finally {
      setExportingPlanId(null);
    }
  };

  return (
    <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#efe8d8]">
        <div>
          <h2 className="text-base font-bold text-[#1c2420] tabular-nums">
            خططي المتعددة ({plans.length})
          </h2>
          <p className="text-xs text-[#5b665e] mt-0.5">
            أضف خططاً مستقلة لحفظ أو مراجعة أجزاء أو سور أو صفحات أو آيات محددة وتنقّل بينها بسهولة.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            formMode === 'create'
              ? 'bg-[#efe9da] text-[#34423a] hover:bg-[#e3dac4]'
              : 'bg-[#0d4234] text-white hover:bg-[#093026]'
          }`}
        >
          {formMode === 'create' ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{formMode === 'create' ? 'إغلاق النموذج' : 'إضافة خطة جديدة'}</span>
        </button>
      </div>

      {/* Add / Edit Plan Form */}
      {formMode !== 'closed' && (
        <form
          onSubmit={handleSubmit}
          className={`rounded-xl p-5 space-y-5 ${
            formMode === 'edit' ? 'bg-[#fbf4e2] border-t-[3px] border-t-[#c29124]' : 'bg-[#f0f5f1]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h3
                className={`text-sm font-bold ${
                  formMode === 'edit' ? 'text-[#81570e]' : 'text-[#0d4234]'
                }`}
              >
                {formMode === 'edit' ? 'تعديل الخطة' : 'إنشاء خطة جديدة'}
              </h3>
              <p className="text-xs text-[#58635b]">
                {formMode === 'edit'
                  ? 'عدّل اسم الخطة أو صاحبها أو تاريخ البداية أو مقدارها المحفوظ مع الحفاظ على سجل إنجازك.'
                  : 'تُضاف الخطة بسجل إنجاز مستقل تماماً عن خططك الأخرى.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              aria-label="إغلاق النموذج"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#58635b] hover:bg-[#e2dac6]/70 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Plan Name, Owner, Start Date */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#303f37]">اسم الخطة (اختياري)</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={`مثال: ${preview.label}`}
                className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#303f37]">اسم صاحب الخطة</span>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="مثال: أحمد / سارة"
                className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
              />
            </label>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#303f37] block">تاريخ البداية</span>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="flex-1 h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setNewStartDate(getTodayISO())}
                  className="h-10 px-3 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-[#0d4234] text-xs font-semibold whitespace-nowrap hover:bg-[#e7f0ea] cursor-pointer"
                >
                  اليوم
                </button>
              </div>
            </div>
          </div>

          {/* Scope Mode Tabs */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-[#303f37] block">
              اختر مقدار المحفوظ للخطة الجديدة
            </span>
            <div className="inline-flex flex-wrap items-center p-1 bg-[#e2dac6] rounded-lg gap-1">
              {SCOPE_TABS.map((tab) => {
                const active = draft.mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, mode: tab.id }))}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                        : 'text-[#58635b] hover:text-[#1c2420]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Juz */}
            {draft.mode === 'juz' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">من الجزء</span>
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
                  >
                    {ALL_JUZ.map((j) => (
                      <option key={j.number} value={j.number}>
                        {j.name} (ص {j.startPage}–{j.endPage})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">إلى الجزء</span>
                  <select
                    value={draft.toJuz}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, toJuz: Number(e.target.value) }))
                    }
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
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

            {/* Surahs */}
            {draft.mode === 'surahs' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">من سورة</span>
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name} (ص {s.startPage})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">إلى سورة</span>
                  <select
                    value={draft.toSurah}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, toSurah: Number(e.target.value) }))
                    }
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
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

            {/* Pages */}
            {draft.mode === 'pages' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">من صفحة (1 - 604)</span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={draft.fromPage}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        fromPage: Math.max(1, Math.min(604, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">إلى صفحة (1 - 604)</span>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={draft.toPage}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        toPage: Math.max(1, Math.min(604, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none"
                  />
                </label>
              </div>
            )}

            {/* Ayahs */}
            {draft.mode === 'ayahs' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">من سورة</span>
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37] tabular-nums">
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none"
                  >
                    {Array.from({ length: fromSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        آية {n}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">إلى سورة</span>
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm focus:border-[#0d4234] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37] tabular-nums">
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none"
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
          </div>

          {/* Distribution & Live Summary */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5 space-y-1">
              <span className="text-xs font-semibold text-[#303f37] block">توزيع المقدار</span>
              <div className="inline-flex w-full p-1 bg-[#e2dac6] rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, distributionMode: 'pagesPerDay' }))
                  }
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    draft.distributionMode === 'pagesPerDay'
                      ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                      : 'text-[#58635b]'
                  }`}
                >
                  صفحات يومياً
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, distributionMode: 'totalDays' }))
                  }
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    draft.distributionMode === 'totalDays'
                      ? 'bg-[#fffdf8] text-[#0d4234] shadow-sm'
                      : 'text-[#58635b]'
                  }`}
                >
                  عدد الأيام
                </button>
              </div>
            </div>

            <div className="md:col-span-3">
              {draft.distributionMode === 'pagesPerDay' ? (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">صفحة / يوم</span>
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none focus:ring-2 focus:ring-[#0d4234]/15"
                  />
                </label>
              ) : (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#303f37]">الأيام الكلية</span>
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
                    className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#0d4234] focus:outline-none focus:ring-2 focus:ring-[#0d4234]/15"
                  />
                </label>
              )}
            </div>

            <div className="md:col-span-4 bg-[#fffdf8] border border-[#d9cdb2] rounded-lg px-4 py-2.5 flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#48544d]">
                <strong>{preview.totalPages}</strong> صفحة
              </span>
              <span className="text-[#d4cbb6]" aria-hidden="true">·</span>
              <span className="text-[#0d4234] font-bold">{preview.estimatedDays} يوماً</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#e2dac6]">
            {formMode === 'edit' ? (
              <label className="inline-flex items-center gap-2 text-xs text-[#6a4c16] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={resetOnEdit}
                  onChange={(e) => setResetOnEdit(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#9c2f2f]"
                />
                <span>إعادة تعيين سجل التقدم لهذه الخطة</span>
              </label>
            ) : (
              <label className="inline-flex items-center gap-2 text-xs text-[#46524b] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={inheritSettings}
                  onChange={(e) => setInheritSettings(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0d4234]"
                />
                <span>نسخ إعدادات التكرار والمواعيد من الخطة الحالية</span>
              </label>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="h-10 px-4 rounded-lg text-xs font-medium text-[#58635b] hover:bg-[#ede6d6] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#0d4234] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#093026] cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{formMode === 'edit' ? 'حفظ التعديلات' : 'إنشاء وإضافة الخطة'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Plans List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {plans.map((p) => {
          const isActive = p.id === activePlanId;
          const isEditingThis = formMode === 'edit' && editingPlanId === p.id;
          const isConfirmingDelete = confirmDeleteId === p.id;
          const isExportingThis = exportingPlanId === p.id;

          return (
            <article
              key={p.id}
              className={`rounded-xl p-4 flex flex-col justify-between gap-4 transition-colors ${
                isEditingThis
                  ? 'bg-[#fbf4e2] border-t-[3px] border-t-[#c29124]'
                  : isActive
                    ? 'bg-[#e7f0ea] border-t-[3px] border-t-[#0d4234]'
                    : 'bg-[#faf6ec] hover:bg-[#f2ebda]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1c2420] truncate">{p.title}</h3>
                    <p className="text-xs text-[#5b665e] truncate">
                      {p.ownerName ? `${p.ownerName} · ` : ''}
                      {p.scopeLabel}
                    </p>
                  </div>
                  {isActive && (
                    <span className="text-[11px] font-bold text-[#0d4234] whitespace-nowrap shrink-0">
                      مفعّلة
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-[#58635b]">
                      {p.completedDays} / {p.totalDays} يوماً · {p.totalPages} ص
                    </span>
                    <span className="font-bold text-[#0d4234]">{p.percent}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#e4dbc6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0d4234] rounded-full transition-transform duration-200 origin-right"
                      style={{ transform: `scaleX(${Math.max(0.01, p.percent / 100)})` }}
                    />
                  </div>
                </div>
              </div>

              {isConfirmingDelete ? (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e8d2d2]">
                  <span className="text-[11px] font-medium text-[#8b2626] truncate">
                    حذف «{p.title}»؟
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-7 px-2.5 rounded text-[11px] bg-[#fffdf8] text-[#34423a] cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingPlanId === p.id) closeForm();
                        onDeletePlan(p.id);
                        setConfirmDeleteId(null);
                        onNotify(`تم حذف خطة «${p.title}».`);
                      }}
                      className="h-7 px-2.5 rounded text-[11px] font-semibold bg-[#9c2f2f] text-white cursor-pointer"
                    >
                      تأكيد
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#efe8d8]">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPlan(p.id);
                      onNotify(`تم الانتقال إلى خطة «${p.title}».`);
                    }}
                    disabled={isActive}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap ${
                      isActive
                        ? 'bg-[#d8e8dd] text-[#0d4234]'
                        : 'bg-[#0d4234] text-white hover:bg-[#093026]'
                    }`}
                  >
                    {isActive ? 'الحالية' : 'تفعيل'}
                  </button>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(p.id)}
                      title="تعديل الخطة"
                      aria-label="تعديل الخطة"
                      className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                        isEditingThis
                          ? 'bg-[#c29124] text-[#11241d]'
                          : 'text-[#58635b] hover:bg-[#eee7d6] hover:text-[#996c14]'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={exportingPlanId !== null}
                      onClick={() => handleExportPdf(p.id)}
                      title="مشاركة الخطة (PDF)"
                      aria-label="مشاركة الخطة PDF"
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-[#e8f1eb] text-[#0d4234] hover:bg-[#0d4234] hover:text-[#f2d488] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      {isExportingThis ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Share2 className="w-4 h-4" strokeWidth={2.25} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDuplicatePlan(p.id);
                        onNotify(`تم إنشاء نسخة جديدة من «${p.title}».`);
                      }}
                      title="تكرار الخطة"
                      aria-label="تكرار الخطة"
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#58635b] hover:bg-[#eee7d6] hover:text-[#0d4234] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={plans.length <= 1}
                      onClick={() => setConfirmDeleteId(p.id)}
                      title={
                        plans.length <= 1
                          ? 'يجب بقاء خطة واحدة على الأقل'
                          : 'حذف الخطة'
                      }
                      aria-label="حذف الخطة"
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#69736c] hover:bg-[#faeded] hover:text-[#9c2f2f] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
