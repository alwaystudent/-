import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, X } from 'lucide-react';
import {
  ALL_JUZ,
  ALL_SURAHS,
  PlanScopeConfig,
  ScopeMode,
  getSurahByNumber,
  resolveScopeSummary,
} from '../data/quranIndex';
import { DEFAULT_SETTINGS, DEFAULT_TARGETS } from '../hooks/usePlanState';
import { RepetitionTargets, SessionConfig, SessionKey } from '../types/plan';
import { getTodayISO } from '../utils/dateUtils';
import {
  ALL_DAYS,
  DEFAULT_SESSION_SCHEDULE,
  generateSessionId,
  normalizeSessionDays,
  normalizeSessionTime,
  suggestNewSessionMeta,
} from '../utils/sessionSchedule';
import { SessionScheduleEditor } from './SessionScheduleEditor';

interface PlanCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreatePlan: (payload: {
    customPlanTitle: string;
    ownerName: string;
    scope: PlanScopeConfig;
    startDate: string;
    targets: RepetitionTargets;
    sessions: Record<SessionKey, SessionConfig>;
  }) => void;
}

const SCOPE_TABS: { id: Exclude<ScopeMode, 'default'>; label: string }[] = [
  { id: 'juz', label: 'الأجزاء' },
  { id: 'surahs', label: 'السور' },
  { id: 'pages', label: 'الصفحات' },
  { id: 'ayahs', label: 'الآيات' },
];

const FULL_QURAN_SCOPE: PlanScopeConfig = {
  mode: 'surahs',
  fromSurah: 1,
  toSurah: 114,
  fromAyah: 1,
  toAyah: 6,
  fromJuz: 1,
  toJuz: 30,
  fromPage: 1,
  toPage: 604,
  pagesPerDay: 6,
  distributionMode: 'pagesPerDay',
  targetDays: 101,
};

const TARGET_FIELDS: {
  key: keyof RepetitionTargets;
  label: string;
  min: number;
  max: number;
}[] = [
  { key: 'repeat', label: 'التكرار الأساسي', min: 1, max: 100 },
  { key: 'yesterday', label: 'سرد الأمس القريب', min: 0, max: 30 },
  { key: 'listen', label: 'الاستماع', min: 0, max: 10 },
  { key: 'tafsir', label: 'التفسير', min: 0, max: 10 },
  { key: 'record', label: 'التسجيل', min: 0, max: 15 },
  { key: 'far', label: 'مراجعة البعيد', min: 0, max: 10 },
  { key: 'nearLink', label: 'الربط القريب', min: 0, max: 10 },
];

function cloneDefaultSessions(): Record<SessionKey, SessionConfig> {
  return {
    fajr: {
      ...DEFAULT_SETTINGS.sessions.fajr,
      time: DEFAULT_SESSION_SCHEDULE.fajr.time,
      days: [...ALL_DAYS],
      repeatWeekly: true,
      reminderEnabled: true,
    },
    dhuhr: {
      ...DEFAULT_SETTINGS.sessions.dhuhr,
      time: DEFAULT_SESSION_SCHEDULE.dhuhr.time,
      days: [...ALL_DAYS],
      repeatWeekly: true,
      reminderEnabled: true,
    },
    isha: {
      ...DEFAULT_SETTINGS.sessions.isha,
      time: DEFAULT_SESSION_SCHEDULE.isha.time,
      days: [...ALL_DAYS],
      repeatWeekly: true,
      reminderEnabled: true,
    },
  };
}

export function PlanCreatorModal({
  isOpen,
  onClose,
  onCreatePlan,
}: PlanCreatorModalProps) {
  const [title, setTitle] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [draft, setDraft] = useState<PlanScopeConfig>(() => ({ ...FULL_QURAN_SCOPE }));
  const [targets, setTargets] = useState<RepetitionTargets>(() => ({ ...DEFAULT_TARGETS }));
  const [sessions, setSessions] = useState<Record<SessionKey, SessionConfig>>(cloneDefaultSessions);
  const [showSessionsEditor, setShowSessionsEditor] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setOwnerName('');
    setStartDate('');
    setDraft({ ...FULL_QURAN_SCOPE });
    setTargets({ ...DEFAULT_TARGETS });
    setSessions(cloneDefaultSessions());
    setShowSessionsEditor(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const fromSurahMeta = useMemo(() => getSurahByNumber(draft.fromSurah), [draft.fromSurah]);
  const toSurahMeta = useMemo(() => getSurahByNumber(draft.toSurah), [draft.toSurah]);
  const preview = useMemo(() => resolveScopeSummary(draft), [draft]);

  if (!isOpen) return null;

  const handleUpdateSession = (key: SessionKey, patch: Partial<SessionConfig>) => {
    setSessions((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      const next = {
        ...prev,
        [key]: { ...existing, ...patch },
      };
      if (!Object.values(next).some((s) => s.enabled)) return prev;
      return next;
    });
  };

  const handleAddSession = () => {
    setSessions((prev) => {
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
          repeatWeekly: true,
          onceDate: '',
          reminderEnabled: true,
        },
      };
    });
  };

  const handleRemoveSession = (key: SessionKey) => {
    setSessions((prev) => {
      const keys = Object.keys(prev);
      if (keys.length <= 1) return prev;
      const next = { ...prev };
      delete next[key];
      if (!Object.values(next).some((s) => s.enabled)) {
        const firstKey = Object.keys(next)[0];
        if (firstKey) next[firstKey] = { ...next[firstKey], enabled: true };
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = title.trim() || preview.label;
    onCreatePlan({
      customPlanTitle: finalTitle,
      ownerName: ownerName.trim(),
      scope: draft,
      startDate,
      targets,
      sessions,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إضافة خطة جديدة"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#313a2d]/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-3xl max-h-[90dvh] bg-[#fffdf8] rounded-2xl app-frame overflow-hidden flex flex-col"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-l from-[#5b6b54] via-[#53624d] to-[#44503e] text-[#faf8f1] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 border-b-2 border-b-[#cbb589] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#dccaa5]/20 border border-[#dccaa5]/35 inline-flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4 text-[#e7d9ba]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">إضافة خطة جديدة</h2>
              <p className="text-[11px] text-[#e0ddd1] truncate">
                جميع خيارات الخطة والمقدار والتكرار والمواعيد اليومية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* 1. Basic Info */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-[#5b6b54] pb-1.5 border-b border-[#e5e2d6]">
              1. البيانات الأساسية
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#3f4238]">اسم الخطة (اختياري)</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`مثال: ${preview.label}`}
                  className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#3f4238]">صاحب الخطة</span>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="الاسم (اختياري)"
                  className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                />
              </label>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#3f4238] block">تاريخ البداية</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="flex-1 min-w-0 h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2 text-xs tabular-nums focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setStartDate(getTodayISO())}
                    className="h-9 px-2.5 rounded-lg bg-[#eae6dc] border border-[#c5c0ae] text-[#5b6b54] text-[11px] font-semibold whitespace-nowrap hover:bg-[#dfdace] cursor-pointer shrink-0"
                  >
                    اليوم
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Scope & Distribution */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#e5e2d6]">
              <h3 className="text-xs font-bold text-[#5b6b54]">2. نطاق الخطة وتوزيع المقدار</h3>
              <button
                type="button"
                onClick={() => setDraft({ ...FULL_QURAN_SCOPE })}
                className="h-6 px-2 rounded-md bg-[#e8eee3] hover:bg-[#dce4d6] text-[#4a5844] text-[10px] font-bold cursor-pointer"
              >
                كامل القرآن (604 ص)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#e5e2d6] rounded-lg w-fit max-w-full">
              {SCOPE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, mode: tab.id }))}
                  className={`h-7 px-3 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    draft.mode === tab.id
                      ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                      : 'text-[#505246] hover:text-[#30332b]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {draft.mode === 'juz' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">من الجزء</span>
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
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_JUZ.map((j) => (
                      <option key={j.number} value={j.number}>
                        {j.name} (ص {j.startPage}–{j.endPage})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">إلى الجزء</span>
                  <select
                    value={draft.toJuz}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, toJuz: Number(e.target.value) }))
                    }
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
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

            {draft.mode === 'surahs' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">من سورة</span>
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
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name} (ص {s.startPage})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">إلى سورة</span>
                  <select
                    value={draft.toSurah}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, toSurah: Number(e.target.value) }))
                    }
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs focus:border-[#5b6b54] focus:outline-none"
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

            {draft.mode === 'pages' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">من صفحة (1–604)</span>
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
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">إلى صفحة (1–604)</span>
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
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
              </div>
            )}

            {draft.mode === 'ayahs' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">من سورة</span>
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
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2 text-xs focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238] tabular-nums">
                    من آية (1–{fromSurahMeta.ayahs})
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={fromSurahMeta.ayahs}
                    value={Math.min(draft.fromAyah, fromSurahMeta.ayahs)}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(fromSurahMeta.ayahs, Number(e.target.value) || 1)
                      );
                      setDraft((prev) => ({ ...prev, fromAyah: val }));
                    }}
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238]">إلى سورة</span>
                  <select
                    value={draft.toSurah}
                    onChange={(e) => {
                      const num = Number(e.target.value);
                      const meta = getSurahByNumber(num);
                      setDraft((prev) => ({ ...prev, toSurah: num, toAyah: meta.ayahs }));
                    }}
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2 text-xs focus:border-[#5b6b54] focus:outline-none"
                  >
                    {ALL_SURAHS.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3f4238] tabular-nums">
                    إلى آية (1–{toSurahMeta.ayahs})
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={toSurahMeta.ayahs}
                    value={Math.min(draft.toAyah, toSurahMeta.ayahs)}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(toSurahMeta.ayahs, Number(e.target.value) || 1)
                      );
                      setDraft((prev) => ({ ...prev, toAyah: val }));
                    }}
                    className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5 space-y-1">
                <span className="text-xs font-medium text-[#3f4238] block">طريقة التوزيع</span>
                <div className="grid grid-cols-2 p-1 bg-[#e5e2d6] rounded-lg gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, distributionMode: 'pagesPerDay' }))
                    }
                    className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                      draft.distributionMode === 'pagesPerDay'
                        ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                        : 'text-[#505246]'
                    }`}
                  >
                    صفحات يومياً
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, distributionMode: 'totalDays' }))
                    }
                    className={`h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                      draft.distributionMode === 'totalDays'
                        ? 'bg-[#fffdf8] text-[#5b6b54] shadow-xs font-bold'
                        : 'text-[#505246]'
                    }`}
                  >
                    عدد الأيام
                  </button>
                </div>
              </div>

              <div className="sm:col-span-3">
                {draft.distributionMode === 'pagesPerDay' ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3f4238]">صفحة / يوم</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={draft.pagesPerDay}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          pagesPerDay: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                        }))
                      }
                      className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                    />
                  </label>
                ) : (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3f4238]">الأيام الكلية</span>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={draft.targetDays}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          targetDays: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                        }))
                      }
                      className="w-full h-9 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-2.5 text-xs tabular-nums focus:border-[#5b6b54] focus:outline-none"
                    />
                  </label>
                )}
              </div>

              <div className="sm:col-span-4 h-9 rounded-lg bg-[#f1efe8] border border-[#d2cdbd] px-3 flex items-center justify-between text-xs tabular-nums">
                <span className="text-[#505246]">
                  <strong>{preview.totalPages}</strong> صفحة
                </span>
                <span className="text-[#b5b0a0]">·</span>
                <span className="font-bold text-[#5b6b54]">{preview.estimatedDays} يوماً</span>
              </div>
            </div>
          </section>

          {/* 3. Daily Repetition & Preparation Targets */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#e5e2d6]">
              <h3 className="text-xs font-bold text-[#5b6b54]">
                3. إعدادات التكرار والمهام اليومية
              </h3>
              <button
                type="button"
                onClick={() => setTargets({ ...DEFAULT_TARGETS })}
                className="text-[11px] font-semibold text-[#5b6b54] hover:underline cursor-pointer"
              >
                القيم الافتراضية
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {TARGET_FIELDS.map((field) => (
                <label
                  key={field.key}
                  className="rounded-lg bg-[#f5f3ec] border border-[#e0ddd1] px-2.5 py-2 space-y-1 block"
                >
                  <span className="text-[11px] font-semibold text-[#3f4238] block truncate">
                    {field.label}
                  </span>
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    value={targets[field.key]}
                    onChange={(e) => {
                      const val = Math.max(
                        field.min,
                        Math.min(field.max, Number(e.target.value) || 0)
                      );
                      setTargets((prev) => ({ ...prev, [field.key]: val }));
                    }}
                    className="w-full h-8 rounded-md border border-[#c5c0ae] bg-[#fffdf8] px-2 text-xs font-bold tabular-nums text-[#30332b] focus:border-[#5b6b54] focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* 4. Daily Sessions, Time, Days & Weekly Repeat (collapsed until pencil clicked) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#f5f3ec] border border-[#e0ddd1] px-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-xs font-bold text-[#5b6b54] truncate">
                  4. الجلسات والمواعيد والتذكير
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSessionsEditor((v) => !v)}
                  title={showSessionsEditor ? 'إخفاء الجلسات والمواعيد' : 'تعديل الجلسات والمواعيد والتذكير'}
                  aria-label="تعديل الجلسات والمواعيد والتذكير"
                  aria-expanded={showSessionsEditor}
                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    showSessionsEditor
                      ? 'bg-[#5b6b54] text-[#faf8f1]'
                      : 'bg-[#e7e4d8] text-[#5b6b54] hover:bg-[#dad5c6]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-[11px] text-[#636156] whitespace-nowrap shrink-0 tabular-nums">
                {Object.keys(sessions).length} جلسات ·{' '}
                {Object.values(sessions).filter((s) => s.enabled && s.reminderEnabled !== false).length} تذكير
              </span>
            </div>

            {showSessionsEditor && (
              <SessionScheduleEditor
                sessions={sessions}
                onUpdateSession={handleUpdateSession}
                onAddSession={handleAddSession}
                onRemoveSession={handleRemoveSession}
                compact
              />
            )}
          </section>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3 bg-[#f3f1eb] border-t border-[#dcd9cc] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-[#43453b] hover:bg-[#e5e2d6] text-xs font-semibold cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#5b6b54] hover:bg-[#4a5844] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>إنشاء وإضافة الخطة</span>
          </button>
        </div>
      </form>
    </div>
  );
}
