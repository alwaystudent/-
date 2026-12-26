import React, { useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Download,
  FileDown,
  HardDrive,
  Loader2,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { PLAN_DAYS } from '../data/planData';
import {
  AppState,
  DayPlan,
  DayPlanOverride,
  PlansStore,
  RepetitionTargets,
  SessionConfig,
  SessionKey,
  StorageMode,
} from '../types/plan';
import { getTodayISO } from '../utils/dateUtils';
import type { PlanScopeConfig } from '../data/quranIndex';
import { exportOrSharePlanPdf } from '../utils/planPdf';
import { PlanSummaryItem, PlansManagerSection } from './PlansManagerSection';
import { ScopeBuilderSection } from './ScopeBuilderSection';

interface ControlPanelViewProps {
  store: PlansStore;
  plansSummaries: PlanSummaryItem[];
  activePlanId: string;
  defaultOpenCreator?: boolean;
  initialEditPlanId?: string | null;
  state: AppState;
  effectivePlanDays: DayPlan[];
  storageBytes: number;
  lastSavedAt: string | null;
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
  onUpdateOwnerInfo: (ownerName: string, customPlanTitle: string) => void;
  onApplyScope: (scope: PlanScopeConfig, resetProgress: boolean) => void;
  onSetStartDate: (date: string) => void;
  onUpdateTargets: (patch: Partial<RepetitionTargets>) => void;
  onResetTargets: () => void;
  onUpdateSessionConfig: (key: SessionKey, patch: Partial<SessionConfig>) => void;
  onResetSessions: () => void;
  onUpdateDayOverride: (day: number, override: DayPlanOverride) => void;
  onResetDayOverride: (day: number) => void;
  onResetAllDayOverrides: () => void;
  onSetStorageMode: (mode: StorageMode) => void;
  onManualSaveNow: () => void;
  onImportState: (raw: string) => boolean;
  onResetProgressOnly: () => void;
  onResetAll: () => void;
  onOpenShare: () => void;
}

const SESSION_KEYS: SessionKey[] = ['fajr', 'dhuhr', 'isha'];

const TARGET_FIELDS: {
  key: keyof RepetitionTargets;
  label: string;
  hint: string;
  min: number;
  max: number;
}[] = [
  { key: 'yesterday', label: 'مراجعة الأمس', hint: 'عدد مرات السرد بعد الفجر', min: 0, max: 30 },
  { key: 'listen', label: 'الاستماع', hint: 'لكل موعد جديد', min: 0, max: 10 },
  { key: 'tafsir', label: 'التفسير', hint: 'قراءة تفسير الآيات', min: 0, max: 10 },
  { key: 'record', label: 'التسجيل الغيبي', hint: 'عدد التسجيلات للموعد', min: 0, max: 15 },
  { key: 'repeat', label: 'تكرار الجديد غيباً', hint: 'العدد الأساسي (الافتراضي 20)', min: 1, max: 100 },
  { key: 'far', label: 'المراجعة البعيدة', hint: 'عدد مرات السرد للموعد الثاني', min: 0, max: 10 },
  { key: 'nearLink', label: 'الربط القريب', hint: 'السرد التراكمي للموعد الثالث', min: 0, max: 10 },
];

export function ControlPanelView({
  store,
  plansSummaries,
  activePlanId,
  defaultOpenCreator = false,
  initialEditPlanId = null,
  state,
  effectivePlanDays,
  storageBytes,
  lastSavedAt,
  onSelectPlan,
  onAddPlan,
  onUpdatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onUpdateOwnerInfo,
  onApplyScope,
  onSetStartDate,
  onUpdateTargets,
  onResetTargets,
  onUpdateSessionConfig,
  onResetSessions,
  onUpdateDayOverride,
  onResetDayOverride,
  onResetAllDayOverrides,
  onSetStorageMode,
  onManualSaveNow,
  onImportState,
  onResetProgressOnly,
  onResetAll,
  onOpenShare,
}: ControlPanelViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingDay, setEditingDay] = useState<number>(1);
  const [confirmMode, setConfirmMode] = useState<'none' | 'progress' | 'all'>('none');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [managerFormMode, setManagerFormMode] = useState<'closed' | 'create' | 'edit'>(() =>
    initialEditPlanId ? 'edit' : defaultOpenCreator ? 'create' : 'closed'
  );

  const currentDayPlan =
    effectivePlanDays.find((d) => d.day === editingDay) ?? effectivePlanDays[0];
  const baseDayPlan = PLAN_DAYS.find((d) => d.day === editingDay) ?? PLAN_DAYS[0];
  const hasOverride = Boolean(state.dayOverrides[editingDay]);
  const overriddenCount = Object.keys(state.dayOverrides).length;

  const activeSessionCount = SESSION_KEYS.filter(
    (k) => state.settings.sessions[k].enabled
  ).length;

  const showNotice = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const updateDaySessionField = (
    session: SessionKey,
    field: 'newText' | 'yesterdayText' | 'farText' | 'farPages' | 'nearLinkText',
    value: string
  ) => {
    const prev = state.dayOverrides[editingDay] ?? {};
    onUpdateDayOverride(editingDay, {
      ...prev,
      sessions: {
        ...prev.sessions,
        [session]: {
          ...prev.sessions?.[session],
          [field]: value,
        },
      },
    });
  };

  const handleExport = () => {
    const json = JSON.stringify(store, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quran-plans-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotice('تم تنزيل نسخة احتياطية لجميع خططك وتقدمك.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportState(String(reader.result ?? ''));
      if (ok) {
        showNotice('تم استيراد البيانات وحفظها بنجاح.');
      } else {
        showNotice('تعذر قراءة الملف. تأكد أنه ملف JSON صالح.', 'err');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} بايت`;
    return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
  };

  const formattedTime = lastSavedAt
    ? new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(lastSavedAt))
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-[#d2cdbd] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#7a6544]">إعدادات الخطة والتخصيص الكامل</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#30332b]">لوحة التحكم</h1>
          <p className="text-sm text-[#5a5a4e]">
            أضف خططاً متعددة، سمِّ الخطة باسمك، عدّل المقدار المحفوظ والتكرارات والمواعيد اليومية، وتحكّم في الذاكرة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isExportingPdf}
            onClick={async () => {
              const target = store.plans.find((p) => p.id === activePlanId) ?? store.plans[0];
              if (!target || isExportingPdf) return;
              setIsExportingPdf(true);
              try {
                const res = await exportOrSharePlanPdf(target, 'share');
                showNotice(res.message);
              } catch {
                showNotice('تعذر إنشاء ملف PDF للخطة. حاول مرة أخرى.', 'err');
              } finally {
                setIsExportingPdf(false);
              }
            }}
            className="h-10 px-4 rounded-lg bg-[#ebe7dd] text-[#5b6b54] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#d7d3c5] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4" />
            )}
            <span>{isExportingPdf ? 'جارٍ الإنشاء...' : 'مشاركة PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="h-10 px-4 rounded-lg bg-[#5b6b54] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#4a5844] shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة الخطة والإنجاز</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 border ${
            notice.type === 'ok'
              ? 'bg-[#e7e6dc] border-[#bfa88f] text-[#5b6b54]'
              : 'bg-[#fbf1f1] border-[#e7c5c5] text-[#9c2f2f]'
          }`}
        >
          {notice.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* 0. Multi-Plan Manager */}
      <PlansManagerSection
        plans={plansSummaries}
        savedPlans={store.plans}
        activePlanId={activePlanId}
        defaultOpenCreator={defaultOpenCreator}
        initialEditPlanId={initialEditPlanId}
        onSelectPlan={onSelectPlan}
        onAddPlan={onAddPlan}
        onUpdatePlan={onUpdatePlan}
        onDuplicatePlan={onDuplicatePlan}
        onDeletePlan={onDeletePlan}
        onNotify={(msg, type) => showNotice(msg, type)}
        onFormModeChange={setManagerFormMode}
      />

      {managerFormMode !== 'create' && (
        <>
          {/* 1. Plan Owner Identity & Start Date */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-6 space-y-5">
        <div className="pb-3 border-b border-[#e5e2d6]">
          <h2 className="text-base font-bold text-[#30332b]">1. تسمية الخطة باسم صاحبها</h2>
          <p className="text-xs text-[#5c5b4f] mt-0.5">
            يظهر الاسم والعنوان في الصفحة الرئيسية وفي بطاقة المشاركة على المنصات الاجتماعية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">اسم صاحب الخطة</span>
            <input
              type="text"
              value={state.settings.ownerName}
              onChange={(e) =>
                onUpdateOwnerInfo(e.target.value, state.settings.customPlanTitle)
              }
              placeholder="مثال: عبدالله محمد"
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm text-[#30332b] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#3f4238]">عنوان مخصص للخطة (اختياري)</span>
            <input
              type="text"
              value={state.settings.customPlanTitle}
              onChange={(e) =>
                onUpdateOwnerInfo(state.settings.ownerName, e.target.value)
              }
              placeholder="خطة تثبيت وإتقان القرآن الكريم"
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm text-[#30332b] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15"
            />
          </label>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="cp-start-date"
                className="text-xs font-semibold text-[#3f4238] inline-flex items-center gap-1"
              >
                <Calendar className="w-3.5 h-3.5 text-[#5b6b54]" />
                <span>تاريخ بداية الخطة</span>
              </label>
              {state.startDate && (
                <button
                  type="button"
                  onClick={() => onSetStartDate('')}
                  className="text-[11px] text-[#616054] hover:text-[#30332b] cursor-pointer"
                >
                  إزالة
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                id="cp-start-date"
                type="date"
                value={state.startDate}
                onChange={(e) => onSetStartDate(e.target.value)}
                className="flex-1 h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onSetStartDate(getTodayISO())}
                className="h-10 px-3 rounded-lg bg-[#e7e6dc] text-[#5b6b54] text-xs font-semibold whitespace-nowrap hover:bg-[#dfd3c1] cursor-pointer"
              >
                اليوم
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 1.5 Dynamic Range Builder: Surahs, Juz, Pages, Ayahs */}
      <ScopeBuilderSection
        currentScope={state.settings.scope}
        onApplyScope={onApplyScope}
        onNotify={(msg) => showNotice(msg)}
      />

      {/* 2. Daily Sessions & Repetition Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Sessions */}
        <section className="lg:col-span-6 bg-[#fffdf8] app-frame rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
            <div>
              <h2 className="text-base font-bold text-[#30332b]">2. تعديل المواعيد اليومية</h2>
              <p className="text-xs text-[#5c5b4f] mt-0.5">
                فعّل أو عطّل أي موعد (يبقى موعد واحد على الأقل) وعدّل الأسماء والأوقات.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetSessions();
                showNotice('تمت استعادة المواعيد اليومية الافتراضية.');
              }}
              className="text-xs font-medium text-[#5c5b4f] hover:text-[#5b6b54] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>استعادة الأصل</span>
            </button>
          </div>

          <div className="space-y-4">
            {SESSION_KEYS.map((key) => {
              const cfg = state.settings.sessions[key];
              const isOnlyEnabled = cfg.enabled && activeSessionCount <= 1;

              return (
                <div
                  key={key}
                  className={`pb-4 border-b border-[#e5e2d6] last:border-b-0 last:pb-0 space-y-3 ${
                    cfg.enabled ? '' : 'opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-[#30332b]">{cfg.title}</span>
                    <button
                      type="button"
                      disabled={isOnlyEnabled}
                      onClick={() =>
                        onUpdateSessionConfig(key, { enabled: !cfg.enabled })
                      }
                      className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        cfg.enabled
                          ? 'bg-[#e8eee3] text-[#5b6b54] hover:bg-[#ddd1bf]'
                          : 'bg-[#ecddcb] text-[#695647] hover:bg-[#eae5dc]'
                      }`}
                    >
                      {cfg.enabled ? 'مفعّل' : 'معطّل'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#5c5b4f]">اسم الموعد</span>
                      <input
                        type="text"
                        value={cfg.title}
                        onChange={(e) =>
                          onUpdateSessionConfig(key, { title: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#5c5b4f]">الوقت المقترح</span>
                      <input
                        type="text"
                        value={cfg.subtitle}
                        onChange={(e) =>
                          onUpdateSessionConfig(key, { subtitle: e.target.value })
                        }
                        className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#5c5b4f]">صفحات الختم</span>
                      <input
                        type="number"
                        min={0}
                        max={138}
                        value={cfg.khatmahPages}
                        onChange={(e) =>
                          onUpdateSessionConfig(key, {
                            khatmahPages: Math.max(
                              0,
                              Math.min(138, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Repetition Targets */}
        <section className="lg:col-span-6 bg-[#fffdf8] app-frame rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
            <div>
              <h2 className="text-base font-bold text-[#30332b]">3. تعديل عدد التكرارات</h2>
              <p className="text-xs text-[#5c5b4f] mt-0.5">
                تتحدث عدادات جميع الأيام فوراً بناءً على الأعداد التي تحددها هنا.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetTargets();
                showNotice('تمت استعادة أعداد التكرار الافتراضية.');
              }}
              className="text-xs font-medium text-[#5c5b4f] hover:text-[#5b6b54] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>استعادة الأصل</span>
            </button>
          </div>

          <div className="divide-y divide-[#e5e2d6]">
            {TARGET_FIELDS.map((field) => (
              <div
                key={field.key}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#30332b]">{field.label}</p>
                  <p className="text-xs text-[#616054]">{field.hint}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    value={state.settings.targets[field.key]}
                    onChange={(e) => {
                      const v = Math.max(
                        field.min,
                        Math.min(field.max, Math.round(Number(e.target.value) || field.min))
                      );
                      onUpdateTargets({ [field.key]: v });
                    }}
                    className="w-20 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-center text-sm font-semibold tabular-nums text-[#5b6b54] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                  />
                  <span className="text-xs text-[#656357] w-7">مرة</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4. Edit Daily Memorized Portion (Verses & Pages) */}
      <section className="bg-[#fffdf8] app-frame rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
          <div>
            <h2 className="text-base font-bold text-[#30332b]">
              4. تعديل المقدار المحفوظ اليومي (الآيات والصفحات)
            </h2>
            <p className="text-xs text-[#5c5b4f] mt-0.5 tabular-nums">
              اختر أي يوم لتخصيص سوره وآياته وصفحاته. عدد الأيام المعدّلة حالياً: {overriddenCount}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {hasOverride && (
              <button
                type="button"
                onClick={() => {
                  onResetDayOverride(editingDay);
                  showNotice(`تمت استعادة المقدار الأصلي لليوم ${editingDay}.`);
                }}
                className="text-xs font-medium text-[#805527] hover:underline cursor-pointer"
              >
                إرجاع اليوم {editingDay} للأصل
              </button>
            )}
            {overriddenCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onResetAllDayOverrides();
                  showNotice('تمت استعادة جدول الآيات الأصلي لجميع الأيام.');
                }}
                className="text-xs font-medium text-[#5c5b4f] hover:text-[#9c2f2f] cursor-pointer"
              >
                إرجاع الكل للأصل
              </button>
            )}
          </div>
        </div>

        {/* Day Selector Dropdown + Quick Range Input */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#3f4238]">اختر اليوم للتعديل</span>
            <select
              value={editingDay}
              onChange={(e) => setEditingDay(Number(e.target.value))}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm font-medium focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            >
              {effectivePlanDays.map((d) => (
                <option key={d.day} value={d.day}>
                  اليوم {d.day} (ص {d.pageRange})
                  {state.dayOverrides[d.day] ? ' — معدّل' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#3f4238]">نطاق صفحات اليوم</span>
            <input
              type="text"
              value={currentDayPlan.pageRange}
              onChange={(e) =>
                onUpdateDayOverride(editingDay, {
                  ...(state.dayOverrides[editingDay] ?? {}),
                  pageRange: e.target.value,
                })
              }
              placeholder={baseDayPlan.pageRange}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
          {/* Fajr */}
          <div className="space-y-3 pt-3 border-t border-[#e5e2d6]">
            <h3 className="text-sm font-bold text-[#5b6b54]">
              {state.settings.sessions.fajr.title}
            </h3>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#5c5b4f]">المقدار الجديد</span>
              <input
                type="text"
                value={currentDayPlan.sessions.fajr.newText}
                onChange={(e) =>
                  updateDaySessionField('fajr', 'newText', e.target.value)
                }
                className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#5c5b4f]">مراجعة الأمس</span>
              <input
                type="text"
                value={currentDayPlan.sessions.fajr.yesterdayText ?? ''}
                onChange={(e) =>
                  updateDaySessionField('fajr', 'yesterdayText', e.target.value)
                }
                className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
          </div>

          {/* Dhuhr */}
          <div className="space-y-3 pt-3 border-t border-[#e5e2d6]">
            <h3 className="text-sm font-bold text-[#5b6b54]">
              {state.settings.sessions.dhuhr.title}
            </h3>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#5c5b4f]">المقدار الجديد</span>
              <input
                type="text"
                value={currentDayPlan.sessions.dhuhr.newText}
                onChange={(e) =>
                  updateDaySessionField('dhuhr', 'newText', e.target.value)
                }
                className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 block space-y-1">
                <span className="text-[11px] font-medium text-[#5c5b4f]">المراجعة البعيدة</span>
                <input
                  type="text"
                  value={currentDayPlan.sessions.dhuhr.farText ?? ''}
                  onChange={(e) =>
                    updateDaySessionField('dhuhr', 'farText', e.target.value)
                  }
                  className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#5c5b4f]">صفحاتها</span>
                <input
                  type="text"
                  value={currentDayPlan.sessions.dhuhr.farPages ?? ''}
                  onChange={(e) =>
                    updateDaySessionField('dhuhr', 'farPages', e.target.value)
                  }
                  className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Isha */}
          <div className="space-y-3 pt-3 border-t border-[#e5e2d6]">
            <h3 className="text-sm font-bold text-[#5b6b54]">
              {state.settings.sessions.isha.title}
            </h3>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#5c5b4f]">المقدار الجديد</span>
              <input
                type="text"
                value={currentDayPlan.sessions.isha.newText}
                onChange={(e) =>
                  updateDaySessionField('isha', 'newText', e.target.value)
                }
                className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#5c5b4f]">الربط القريب</span>
              <input
                type="text"
                value={currentDayPlan.sessions.isha.nearLinkText ?? ''}
                onChange={(e) =>
                  updateDaySessionField('isha', 'nearLinkText', e.target.value)
                }
                className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 5. Browser Memory (localStorage / sessionStorage RAM) & Backup / Delete */}
      <section className="bg-[#fffdf8] app-frame-gold rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
          <div>
            <h2 className="text-base font-bold text-[#30332b] inline-flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#5b6b54]" />
              <span>5. حفظ التقدم في الذاكرة وحذفها</span>
            </h2>
            <p className="text-xs text-[#5c5b4f] mt-0.5 tabular-nums">
              المساحة المستخدمة حالياً: {formatBytes(storageBytes)}
              {formattedTime ? ` · آخر حفظ الساعة ${formattedTime}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onManualSaveNow();
              showNotice(
                state.settings.storageMode === 'session'
                  ? 'تم حفظ التقدم في الذاكرة العشوائية للجلسة.'
                  : 'تم حفظ التقدم في الذاكرة المحلية الدائمة.'
              );
            }}
            className="h-9 px-3.5 rounded-lg bg-[#e7e6dc] text-[#5b6b54] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#ddd0bf] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>حفظ التقدم الآن</span>
          </button>
        </div>

        {/* Storage Mode Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onSetStorageMode('local');
              showNotice('تم التبديل إلى الحفظ الدائم في ذاكرة المتصفح.');
            }}
            className={`text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1 ${
              state.settings.storageMode === 'local'
                ? 'border-[#5b6b54] bg-[#efeae0]'
                : 'border-[#d2cdbd] bg-[#fffdf8] hover:bg-[#f3f0e8]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#30332b]">
                الذاكرة المحلية الدائمة (موصى به)
              </span>
              {state.settings.storageMode === 'local' && (
                <span className="text-xs font-semibold text-[#5b6b54]">مفعّل</span>
              )}
            </div>
            <p className="text-xs text-[#5c5b4f]">
              يبقى تقدمك وإعداداتك محفوظة على جهازك حتى بعد إغلاق المتصفح.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onSetStorageMode('session');
              showNotice('تم التبديل إلى الذاكرة العشوائية المؤقتة (تُحذف عند إغلاق التبويب).');
            }}
            className={`text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1 ${
              state.settings.storageMode === 'session'
                ? 'border-[#8d7550] bg-[#f4f1e9]'
                : 'border-[#d2cdbd] bg-[#fffdf8] hover:bg-[#f3f0e8]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#30332b]">
                الذاكرة العشوائية المؤقتة (Session RAM)
              </span>
              {state.settings.storageMode === 'session' && (
                <span className="text-xs font-semibold text-[#7a6544]">مفعّل</span>
              )}
            </div>
            <p className="text-xs text-[#5c5b4f]">
              تُحفظ البيانات مؤقتاً في ذاكرة الجلسة وتُمحى تلقائياً عند إغلاق الصفحة.
            </p>
          </button>
        </div>

        {/* Backup / Restore Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleExport}
            className="h-10 px-4 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#4a5844] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 rounded-lg bg-[#e5e2d6] border border-[#c5c0ae] text-[#373a30] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#d1ccbc] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>استيراد نسخة احتياطية</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmMode('progress')}
            className="h-10 px-4 rounded-lg bg-[#f0ede2] border border-[#e2c89e] text-[#69563a] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#ecd7b3] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>حذف سجل التقدم فقط</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmMode('all')}
            className="h-10 px-4 rounded-lg bg-[#fbf2f2] border border-[#ebd0d0] text-[#9c2f2f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f6e3e3] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف الذاكرة بالكامل</span>
          </button>
        </div>

        {/* Inline Confirmation */}
        {confirmMode !== 'none' && (
          <div className="bg-[#fbf3f3] border border-[#e6c3c3] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#7b2323]">
              {confirmMode === 'progress'
                ? 'سيتم مسح علامات الإنجاز وعدادات التكرار والاختبارات فقط مع بقاء اسم الخطة وتعديلاتك.'
                : 'سيتم حذف جميع البيانات المخزنة في الذاكرة المحلية والعشوائية وإعادة ضبط المصنع.'}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmMode('none')}
                className="h-8 px-3 rounded-md text-xs font-medium bg-[#fffdf8] border border-[#c5c0ae] text-[#43453b] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmMode === 'progress') {
                    onResetProgressOnly();
                    showNotice('تم حذف سجل التقدم فقط مع الإبقاء على إعداداتك.');
                  } else {
                    onResetAll();
                    showNotice('تم حذف جميع البيانات من الذاكرة وإعادة الضبط.');
                  }
                  setConfirmMode('none');
                }}
                className="h-8 px-3 rounded-md text-xs font-semibold bg-[#9c2f2f] text-white hover:bg-[#822626] cursor-pointer"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
