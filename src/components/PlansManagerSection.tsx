import React, { useMemo, useState } from 'react';
import { BookOpen, Check, ChevronDown, Copy, Pencil, Plus, Share2, Trash2, X } from 'lucide-react';
import {
  ALL_JUZ,
  ALL_SURAHS,
  PlanScopeConfig,
  ScopeMode,
  SessionSplitConfig,
  getSurahByNumber,
  normalizeSelectedSurahs,
  resolveScopeSummary,
} from '../data/quranIndex';
import {
  RIWAYAT_LIST,
  getRiwayahDef,
  isValidRiwayahId,
  type RiwayahId,
} from '../data/riwayat';
import {
  translateJuzLabel,
  translatePlanOrScopeTitle,
  translateQuranRefText,
  translateSurahName,
  useI18n,
  type TranslationKey,
} from '../i18n';
import type { SavedPlan, SessionConfig, SessionKey } from '../types/plan';
import { getTodayISO } from '../utils/dateUtils';
import { DistributionControls } from './DistributionControls';
import { SelectedSurahsPicker } from './SelectedSurahsPicker';
import {
  ALL_DAYS,
  DEFAULT_SESSION_SCHEDULE,
  generateSessionId,
  normalizeSessionDays,
  normalizeSessionTime,
  suggestNewSessionMeta,
} from '../utils/sessionSchedule';
import { SessionScheduleEditor } from './SessionScheduleEditor';
import { SessionSplitControls } from './SessionSplitControls';

export interface PlanSummaryItem {
  id: string;
  title: string;
  ownerName: string;
  riwayah?: RiwayahId;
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
    riwayah?: RiwayahId;
    scope: PlanScopeConfig;
    startDate?: string;
    inheritSettings?: boolean;
    sessions?: Record<SessionKey, SessionConfig>;
    sessionSplit?: SessionSplitConfig;
  }) => void;
  onUpdatePlan: (
    planId: string,
    payload: {
      customPlanTitle: string;
      ownerName: string;
      riwayah?: RiwayahId;
      startDate: string;
      scope: PlanScopeConfig;
      resetProgress?: boolean;
      sessions?: Record<SessionKey, SessionConfig>;
      sessionSplit?: SessionSplitConfig;
    }
  ) => void;
  onDuplicatePlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onChangePlanRiwayah?: (planId: string, riwayah: RiwayahId) => void;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
  onFormModeChange?: (mode: 'closed' | 'create' | 'edit') => void;
  onOpenSharePlan?: (planId: string) => void;
}

const SCOPE_TABS: { id: Exclude<ScopeMode, 'default'>; labelKey: TranslationKey }[] = [
  { id: 'juz', labelKey: 'scope.modeJuz' },
  { id: 'surahs', labelKey: 'scope.modeSurahs' },
  { id: 'selectedSurahs', labelKey: 'scope.modeSelectedSurahs' },
  { id: 'pages', labelKey: 'scope.modePages' },
  { id: 'ayahs', labelKey: 'scope.modeAyahs' },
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

function createDefaultSessionsDraft(): Record<SessionKey, SessionConfig> {
  const todayISO = getTodayISO();
  return {
    fajr: {
      title: 'الموعد الأول',
      subtitle: 'بعد الفجر',
      short: 'فجر',
      enabled: true,
      khatmahPages: 16,
      time: DEFAULT_SESSION_SCHEDULE.fajr.time,
      days: [...ALL_DAYS],
      repeatWeekly: false,
      onceDate: todayISO,
      reminderEnabled: true,
    },
    dhuhr: {
      title: 'الموعد الثاني',
      subtitle: 'بعد الظهر / العصر',
      short: 'ظهر',
      enabled: true,
      khatmahPages: 15,
      time: DEFAULT_SESSION_SCHEDULE.dhuhr.time,
      days: [...ALL_DAYS],
      repeatWeekly: false,
      onceDate: todayISO,
      reminderEnabled: true,
    },
    isha: {
      title: 'الموعد الثالث',
      subtitle: 'بعد العشاء',
      short: 'عشاء',
      enabled: true,
      khatmahPages: 15,
      time: DEFAULT_SESSION_SCHEDULE.isha.time,
      days: [...ALL_DAYS],
      repeatWeekly: false,
      onceDate: todayISO,
      reminderEnabled: true,
    },
  };
}

function cloneSessionsMap(src: Record<SessionKey, SessionConfig>): Record<SessionKey, SessionConfig> {
  const out: Record<SessionKey, SessionConfig> = {};
  for (const [k, v] of Object.entries(src)) {
    out[k] = {
      ...v,
      time: normalizeSessionTime(v.time, k),
      days: normalizeSessionDays(v.days),
      repeatWeekly: v.repeatWeekly === true,
      onceDate: v.onceDate ?? '',
      reminderEnabled: v.reminderEnabled !== false,
    };
  }
  return out;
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
  onChangePlanRiwayah,
  onNotify,
  onFormModeChange,
  onOpenSharePlan,
}: PlansManagerSectionProps) {
  const { t, lang, isRTL } = useI18n();
  const isArabicUI = lang === 'ar' || lang === 'ur';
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

  const [newTitle, setNewTitle] = useState(
    initialEditPlan ? initialEditPlan.settings.customPlanTitle : ''
  );
  const [newOwner, setNewOwner] = useState(
    initialEditPlan ? initialEditPlan.settings.ownerName : ''
  );
  const [newRiwayah, setNewRiwayah] = useState<RiwayahId>(() =>
    isValidRiwayahId(initialEditPlan?.settings.riwayah)
      ? initialEditPlan.settings.riwayah
      : 'hafs'
  );
  const [newStartDate, setNewStartDate] = useState(
    initialEditPlan ? initialEditPlan.startDate : ''
  );
  const [resetOnEdit, setResetOnEdit] = useState(false);
  const [draft, setDraft] = useState<PlanScopeConfig>(() =>
    initialEditPlan
      ? toEditableScope(initialEditPlan.settings.scope)
      : { ...INITIAL_DRAFT_SCOPE }
  );
  const [sessionsDraft, setSessionsDraft] = useState<Record<SessionKey, SessionConfig>>(() =>
    initialEditPlan
      ? cloneSessionsMap(initialEditPlan.settings.sessions)
      : createDefaultSessionsDraft()
  );
  const [sessionSplitDraft, setSessionSplitDraft] = useState<SessionSplitConfig>(() =>
    initialEditPlan?.settings.sessionSplit
      ? { ...initialEditPlan.settings.sessionSplit }
      : { mode: 'balanced' }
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
    setNewRiwayah('hafs');
    setNewStartDate('');
    setResetOnEdit(false);
    setDraft({ ...INITIAL_DRAFT_SCOPE });
    setSessionsDraft(createDefaultSessionsDraft());
    setSessionSplitDraft({ mode: 'balanced' });
    updateFormMode('create');
  };

  const openEditForm = (planId: string) => {
    const target = savedPlans.find((sp) => sp.id === planId);
    if (!target) return;
    setEditingPlanId(target.id);
    setNewTitle(target.settings.customPlanTitle);
    setNewOwner(target.settings.ownerName);
    setNewRiwayah(
      isValidRiwayahId(target.settings.riwayah) ? target.settings.riwayah : 'hafs'
    );
    setNewStartDate(target.startDate);
    setResetOnEdit(false);
    setDraft(toEditableScope(target.settings.scope));
    setSessionsDraft(cloneSessionsMap(target.settings.sessions));
    setSessionSplitDraft(
      target.settings.sessionSplit
        ? { ...target.settings.sessionSplit }
        : { mode: 'balanced' }
    );
    updateFormMode('edit');
    setConfirmDeleteId(null);
  };

  const handleUpdateDraftSession = (key: SessionKey, patch: Partial<SessionConfig>) => {
    setSessionsDraft((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      const next = { ...prev, [key]: { ...existing, ...patch } };
      if (!Object.values(next).some((s) => s.enabled)) return prev;
      return next;
    });
  };

  const handleAddDraftSession = () => {
    setSessionsDraft((prev) => {
      const meta = suggestNewSessionMeta(prev);
      const id = generateSessionId();
      return {
        ...prev,
        [id]: {
          title: meta.title,
          subtitle: '',
          short: meta.short,
          enabled: true,
          khatmahPages: 0,
          time: normalizeSessionTime(meta.time),
          days: normalizeSessionDays(),
          repeatWeekly: false,
          onceDate: getTodayISO(),
          reminderEnabled: true,
        },
      };
    });
  };

  const handleRemoveDraftSession = (key: SessionKey) => {
    setSessionsDraft((prev) => {
      if (Object.keys(prev).length <= 1) return prev;
      const next = { ...prev };
      delete next[key];
      if (!Object.values(next).some((s) => s.enabled)) {
        const firstKey = Object.keys(next)[0];
        if (firstKey) next[firstKey] = { ...next[firstKey], enabled: true };
      }
      return next;
    });
  };

  const isInvalidSelectedSurahs =
    draft.mode === 'selectedSurahs' && normalizeSelectedSurahs(draft.selectedSurahs).length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isInvalidSelectedSurahs) return;
    const finalTitle = newTitle.trim() || preview.label;

    if (formMode === 'edit' && editingPlanId) {
      onUpdatePlan(editingPlanId, {
        customPlanTitle: finalTitle,
        ownerName: newOwner.trim(),
        riwayah: newRiwayah,
        startDate: newStartDate,
        scope: draft,
        resetProgress: resetOnEdit,
        sessions: sessionsDraft,
        sessionSplit: sessionSplitDraft,
      });
      onNotify(
        t('plans.updatedNotice', {
          title: translateQuranRefText(lang, translatePlanOrScopeTitle(lang, finalTitle)),
          pages: preview.totalPages,
          days: preview.estimatedDays,
        })
      );
      closeForm();
      return;
    }

    onAddPlan({
      customPlanTitle: finalTitle,
      ownerName: newOwner.trim(),
      riwayah: newRiwayah,
      scope: draft,
      startDate: newStartDate,
      inheritSettings: false,
      sessions: sessionsDraft,
      sessionSplit: sessionSplitDraft,
    });
    onNotify(
      t('plans.addedNotice', {
        title: translateQuranRefText(lang, translatePlanOrScopeTitle(lang, finalTitle)),
        pages: preview.totalPages,
        days: preview.estimatedDays,
      })
    );
    setNewTitle('');
    setNewOwner('');
    setNewRiwayah('hafs');
    setNewStartDate('');
    closeForm();
  };

  return (
    <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
        <div>
          <h2 className="text-base font-bold text-[#30332b] tabular-nums">
            {t('plans.heading', { n: plans.length })}
          </h2>
          <p className="text-xs text-[#5c5b4f] mt-0.5">{t('plans.sub')}</p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            formMode === 'create'
              ? 'bg-[#ecddcb] text-[#43453b] hover:bg-[#d2cdbd]'
              : 'bg-[#5b6b54] text-white hover:bg-[#4a5844]'
          }`}
        >
          {formMode === 'create' ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{formMode === 'create' ? t('plans.closeForm') : t('plans.addBtn')}</span>
        </button>
      </div>

      {/* Add / Edit Plan Form */}
      {formMode !== 'closed' && (
        <form
          onSubmit={handleSubmit}
          className={`rounded-xl p-5 space-y-5 ${
            formMode === 'edit' ? 'bg-[#f4f1e9] border-t-[3px] border-t-[#a88c62]' : 'bg-[#f2efe6]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h3
                className={`text-sm font-bold ${
                  formMode === 'edit' ? 'text-[#69563a]' : 'text-[#5b6b54]'
                }`}
              >
                {formMode === 'edit' ? t('plans.editHeading') : t('plans.createHeading')}
              </h3>
              <p className="text-xs text-[#5a5a4e]">
                {formMode === 'edit' ? t('plans.editSub') : t('plans.createSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              aria-label={t('plans.closeForm')}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5a5a4e] hover:bg-[#d1ccbc]/70 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Plan Name, Owner, Start Date */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('plans.nameOpt')}</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t('plans.namePh', { label: translateQuranRefText(lang, preview.label) })}
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#3f4238]">{t('ctrl.ownerName')}</span>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder={t('plans.ownerPh')}
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
              />
            </label>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#3f4238] block">{t('ctrl.startDate')}</span>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="flex-1 h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#5b6b54] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setNewStartDate(getTodayISO())}
                  className="h-10 px-3 rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#5b6b54] text-xs font-semibold whitespace-nowrap hover:bg-[#e7e6dc] cursor-pointer"
                >
                  {t('sessEd.today')}
                </button>
              </div>
            </div>
          </div>

          {/* Linked Riwayah */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <label className="block space-y-1 sm:w-80">
              <span className="text-xs font-semibold text-[#3f4238] inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#5b6b54]" />
                <span>{t('riwayah.planFieldLabel')}</span>
              </span>
              <select
                value={newRiwayah}
                onChange={(e) => {
                  const val = e.target.value;
                  if (isValidRiwayahId(val)) setNewRiwayah(val);
                }}
                className="w-full h-10 rounded-lg border border-[#b7ab8f] bg-[#fffdf8] px-3 text-sm font-semibold text-[#2c3828] focus:border-[#5b6b54] focus:outline-none cursor-pointer"
              >
                {RIWAYAT_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {isArabicUI ? r.nameAr : r.nameEn}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-[#5c5b4f] sm:pt-5 leading-relaxed">
              {t('riwayah.planHint')}
            </p>
          </div>

          {/* Scope Mode Tabs */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-[#3f4238] block">
              {t('plans.chooseScope')}
            </span>
            <div className="inline-flex flex-wrap items-center p-1 bg-[#d1ccbc] rounded-lg gap-1">
              {SCOPE_TABS.map((tab) => {
                const active = draft.mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        mode: tab.id,
                        ...(tab.id === 'selectedSurahs' &&
                        normalizeSelectedSurahs(prev.selectedSurahs).length === 0
                          ? { selectedSurahs: [prev.fromSurah || 1] }
                          : {}),
                      }))
                    }
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#fffdf8] text-[#5b6b54] shadow-sm'
                        : 'text-[#5a5a4e] hover:text-[#30332b]'
                    }`}
                  >
                    {t(tab.labelKey)}
                  </button>
                );
              })}
            </div>

            {/* Scattered / Selected Surahs */}
            {draft.mode === 'selectedSurahs' && (
              <SelectedSurahsPicker
                selected={draft.selectedSurahs ?? []}
                onChange={(next) => setDraft((prev) => ({ ...prev, selectedSurahs: next }))}
              />
            )}

            {/* Juz */}
            {draft.mode === 'juz' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.fromJuz')}</span>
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_JUZ.map((j) => (
                      <option key={j.number} value={j.number}>
                        {translateJuzLabel(lang, j.number)} ({t('common.pageAbbr')} {j.startPage}–{j.endPage})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.toJuz')}</span>
                  <select
                    value={draft.toJuz}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, toJuz: Number(e.target.value) }))
                    }
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_JUZ.map((j) => (
                      <option key={j.number} value={j.number}>
                        {translateJuzLabel(lang, j.number)} ({t('common.pageAbbr')} {j.startPage}–{j.endPage})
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
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.fromSurah')}</span>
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {translateSurahName(lang, s.number)} ({t('common.pageAbbr')} {s.startPage})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.toSurah')}</span>
                  <select
                    value={draft.toSurah}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, toSurah: Number(e.target.value) }))
                    }
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {translateSurahName(lang, s.number)} ({s.ayahs} {t('common.ayah')})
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
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.fromPageRange')}</span>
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.toPageRange')}</span>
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
              </div>
            )}

            {/* Ayahs */}
            {draft.mode === 'ayahs' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.fromSurah')}</span>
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {translateSurahName(lang, s.number)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238] tabular-nums">
                    {t('scope.fromAyahRange', { max: fromSurahMeta.ayahs })}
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  >
                    {Array.from({ length: fromSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {t('scope.ayahNum', { n })}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">{t('scope.toSurah')}</span>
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {translateSurahName(lang, s.number)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238] tabular-nums">
                    {t('scope.toAyahRange', { max: toSurahMeta.ayahs })}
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
                    className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] px-3 text-sm tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  >
                    {Array.from({ length: toSurahMeta.ayahs }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {t('scope.ayahNum', { n })}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          {/* Distribution & Live Summary */}
          <DistributionControls
            draft={draft}
            preview={preview}
            onChange={(updater) => setDraft(updater)}
          />

          {/* Sessions, Schedule & Reminders (always visible) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#fffdf8] border border-[#d2cdbd] px-3 py-2.5">
              <span className="text-xs font-bold text-[#5b6b54] truncate">
                {t('ctrl.sessionsTitle')}
              </span>
              <span className="text-[11px] text-[#636156] whitespace-nowrap shrink-0 tabular-nums">
                {t('plans.sessionsSummary', {
                  sessions: Object.keys(sessionsDraft).length,
                  reminders: Object.values(sessionsDraft).filter(
                    (s) => s.enabled && s.reminderEnabled !== false
                  ).length,
                })}
              </span>
            </div>

            <div className="rounded-xl bg-[#fffdf8] border border-[#d2cdbd] p-3">
              <SessionSplitControls
                sessionSplit={sessionSplitDraft}
                scope={draft}
                sessions={sessionsDraft}
                onChange={setSessionSplitDraft}
                compact
              />
            </div>

            <SessionScheduleEditor
              sessions={sessionsDraft}
              onUpdateSession={handleUpdateDraftSession}
              onAddSession={handleAddDraftSession}
              onRemoveSession={handleRemoveDraftSession}
              compact
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#d1ccbc]">
            {formMode === 'edit' ? (
              <label className="inline-flex items-center gap-2 text-xs text-[#634121] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={resetOnEdit}
                  onChange={(e) => setResetOnEdit(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#9c2f2f]"
                />
                <span>{t('plans.resetOnEdit')}</span>
              </label>
            ) : (
              <span className="text-[11px] text-[#5c5b4f]">
                {t('plans.independentHint')}
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="h-10 px-4 rounded-lg text-xs font-medium text-[#5a5a4e] hover:bg-[#e9dcc8] cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isInvalidSelectedSurahs}
                className="h-10 px-5 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#4a5844] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{formMode === 'edit' ? t('plans.saveEdits') : t('plans.createAndAdd')}</span>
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
          const dispTitle = translateQuranRefText(lang, translatePlanOrScopeTitle(lang, p.title));
          const dispScope = translateQuranRefText(lang, translatePlanOrScopeTitle(lang, p.scopeLabel));

          return (
            <article
              key={p.id}
              className={`rounded-xl p-4 flex flex-col justify-between gap-4 transition-colors ${
                isEditingThis
                  ? 'bg-[#f4f1e9] border-t-[3px] border-t-[#a88c62]'
                  : isActive
                    ? 'bg-[#e7e6dc] border-t-[3px] border-t-[#5b6b54]'
                    : 'bg-[#f5f2eb] hover:bg-[#e8e4d8]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#30332b] truncate">{dispTitle}</h3>
                    <p className="text-xs text-[#5c5b4f] truncate">
                      {p.ownerName ? `${p.ownerName} · ` : ''}
                      {dispScope}
                    </p>
                    {onChangePlanRiwayah ? (
                      <div className="relative inline-flex items-center mt-1.5 max-w-full">
                        <BookOpen
                          className="w-3 h-3 text-[#4a5b43] pointer-events-none absolute start-2 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <select
                          aria-label={t('riwayah.planFieldLabel')}
                          value={isValidRiwayahId(p.riwayah) ? p.riwayah : 'hafs'}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!isValidRiwayahId(val)) return;
                            onChangePlanRiwayah(p.id, val);
                            const def = getRiwayahDef(val);
                            onNotify(
                              t('riwayah.linkedToast', {
                                name: isArabicUI ? def.nameAr : def.nameEn,
                              })
                            );
                          }}
                          className="h-7 ps-6 pe-6 rounded-md bg-[#e8eee3] border border-[#b9cbb0] hover:bg-[#dde7d6] text-[11px] font-bold text-[#2b3f25] appearance-none cursor-pointer focus:border-[#5b6b54] focus:outline-none max-w-full"
                        >
                          {RIWAYAT_LIST.map((r) => (
                            <option key={r.id} value={r.id}>
                              {isArabicUI ? r.nameAr : r.nameEn}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="w-3 h-3 text-[#4a5b43] pointer-events-none absolute end-1.5 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                      </div>
                    ) : (
                      <p className="text-[11px] font-semibold text-[#4a5b43] inline-flex items-center gap-1 mt-1">
                        <BookOpen className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {isArabicUI
                            ? getRiwayahDef(p.riwayah ?? 'hafs').nameAr
                            : getRiwayahDef(p.riwayah ?? 'hafs').nameEn}
                        </span>
                      </p>
                    )}
                  </div>
                  {isActive && (
                    <span className="text-[11px] font-bold text-[#5b6b54] whitespace-nowrap shrink-0">
                      {t('plans.activeLabel')}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-[#5a5a4e]">
                      {t('plans.summaryLine', {
                        done: p.completedDays,
                        total: p.totalDays,
                        pages: p.totalPages,
                      })}
                    </span>
                    <span className="font-bold text-[#5b6b54]">{p.percent}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#d4cfbf] rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-[#5b6b54] rounded-full transition-transform duration-200 ${
                        isRTL ? 'origin-right' : 'origin-left'
                      }`}
                      style={{ transform: `scaleX(${Math.max(0.01, p.percent / 100)})` }}
                    />
                  </div>
                </div>
              </div>

              {isConfirmingDelete ? (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e8d2d2]">
                  <span className="text-[11px] font-medium text-[#8b2626] truncate">
                    {t('plans.confirmDelete', { title: dispTitle })}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-7 px-2.5 rounded text-[11px] bg-[#fffdf8] text-[#43453b] cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingPlanId === p.id) closeForm();
                        onDeletePlan(p.id);
                        setConfirmDeleteId(null);
                        onNotify(t('plans.deletedNotice', { title: dispTitle }));
                      }}
                      className="h-7 px-2.5 rounded text-[11px] font-semibold bg-[#9c2f2f] text-white cursor-pointer"
                    >
                      {t('ctrl.confirmBtn')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e5e2d6]">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPlan(p.id);
                      onNotify(t('plans.switchedNotice', { title: dispTitle }));
                    }}
                    disabled={isActive}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap ${
                      isActive
                        ? 'bg-[#e4e7dc] text-[#5b6b54]'
                        : 'bg-[#5b6b54] text-white hover:bg-[#4a5844]'
                    }`}
                  >
                    {isActive ? t('plans.currentBtn') : t('plans.activateBtn')}
                  </button>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(p.id)}
                      title={t('plans.editTitle')}
                      aria-label={t('plans.editTitle')}
                      className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                        isEditingThis
                          ? 'bg-[#a88c62] text-[#2b2e26]'
                          : 'text-[#5a5a4e] hover:bg-[#e3dfd3] hover:text-[#7a6544]'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {onOpenSharePlan && (
                      <button
                        type="button"
                        onClick={() => onOpenSharePlan(p.id)}
                        title={t('plans.sharePdfTitle')}
                        aria-label={t('plans.sharePdfTitle')}
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-[#e7e6dc] text-[#5b6b54] hover:bg-[#5b6b54] hover:text-[#e7d9ba] transition-colors cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" strokeWidth={2.25} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onDuplicatePlan(p.id);
                        onNotify(t('plans.duplicatedNotice', { title: dispTitle }));
                      }}
                      title={t('plans.duplicateTitle')}
                      aria-label={t('plans.duplicateTitle')}
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5a5a4e] hover:bg-[#e3dfd3] hover:text-[#5b6b54] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={plans.length <= 1}
                      onClick={() => setConfirmDeleteId(p.id)}
                      title={
                        plans.length <= 1
                          ? t('plans.keepOneTitle')
                          : t('plans.deleteTitle')
                      }
                      aria-label={t('plans.deleteTitle')}
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#6e5b4c] hover:bg-[#faeded] hover:text-[#9c2f2f] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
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
