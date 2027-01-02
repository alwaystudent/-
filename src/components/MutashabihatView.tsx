import React, { useMemo, useState } from 'react';
import { Check, Eye, EyeOff, Lock, Plus, Search, Trash2, Unlock, X } from 'lucide-react';
import { translateQuranRefText, useI18n, type LanguageCode } from '../i18n';
import { MutashabihItem } from '../types/plan';

const MUTASHABIHAT_UNLOCK_KEY = 'quran_app_mutashabihat_unlocked_v1';
const MUTASHABIHAT_SALT = 'quran-mutashabihat-lock-v1:';
const MUTASHABIHAT_CODE_HASH =
  'a719135e414266c9989a9c6c5c880c56b7a0c0e2fe526e7836878457d083ae95';

const LOCK_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    inputPh: string;
    showCode: string;
    hideCode: string;
    unlockBtn: string;
    wrongCode: string;
    emptyCode: string;
    cooldownMsg: (sec: number) => string;
    lockBtn: string;
    unsupportedCrypto: string;
  }
> = {
  ar: {
    title: 'قسم المتشابهات قيد المراجعة',
    subtitle: 'أدخل الرمز للمتابعة',
    inputPh: 'رمز الدخول',
    showCode: 'إظهار الرمز',
    hideCode: 'إخفاء الرمز',
    unlockBtn: 'دخول',
    wrongCode: 'الرمز غير صحيح',
    emptyCode: 'أدخل الرمز أولاً',
    cooldownMsg: (s) => `انتظر ${s} ثوانٍ`,
    lockBtn: 'قفل',
    unsupportedCrypto: 'يرجى فتح التطبيق عبر HTTPS',
  },
  en: {
    title: 'Similar Verses under review',
    subtitle: 'Enter the code to continue',
    inputPh: 'Access code',
    showCode: 'Show code',
    hideCode: 'Hide code',
    unlockBtn: 'Enter',
    wrongCode: 'Incorrect code',
    emptyCode: 'Enter the code first',
    cooldownMsg: (s) => `Wait ${s}s`,
    lockBtn: 'Lock',
    unsupportedCrypto: 'Please use HTTPS',
  },
  fr: {
    title: 'Versets similaires en révision',
    subtitle: 'Saisissez le code pour continuer',
    inputPh: 'Code d’accès',
    showCode: 'Afficher le code',
    hideCode: 'Masquer le code',
    unlockBtn: 'Entrer',
    wrongCode: 'Code incorrect',
    emptyCode: 'Saisissez le code',
    cooldownMsg: (s) => `Patientez ${s}s`,
    lockBtn: 'Verrouiller',
    unsupportedCrypto: 'Utilisez HTTPS',
  },
  ur: {
    title: 'متشابہات کا حصہ زیرِ جائزہ ہے',
    subtitle: 'جاری رکھنے کے لیے کوڈ درج کریں',
    inputPh: 'رسائی کوڈ',
    showCode: 'کوڈ دکھائیں',
    hideCode: 'کوڈ چھپائیں',
    unlockBtn: 'داخل ہوں',
    wrongCode: 'کوڈ غلط ہے',
    emptyCode: 'پہلے کوڈ درج کریں',
    cooldownMsg: (s) => `${s} سیکنڈ انتظار کریں`,
    lockBtn: 'قفل',
    unsupportedCrypto: 'HTTPS استعمال کریں',
  },
  ml: {
    title: 'സമാന ആയത്തുകൾ പരിശോധനയിലാണ്',
    subtitle: 'തുടരാൻ കോഡ് നൽകുക',
    inputPh: 'കോഡ്',
    showCode: 'കോഡ് കാണിക്കുക',
    hideCode: 'കോഡ് മറയ്ക്കുക',
    unlockBtn: 'പ്രവേശിക്കുക',
    wrongCode: 'കോഡ് തെറ്റാണ്',
    emptyCode: 'ആദ്യം കോഡ് നൽകുക',
    cooldownMsg: (s) => `${s} സെക്കൻഡ് കാത്തിരിക്കുക`,
    lockBtn: 'പൂട്ടുക',
    unsupportedCrypto: 'HTTPS ഉപയോഗിക്കുക',
  },
};

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readUnlockedSession(): boolean {
  try {
    return window.sessionStorage.getItem(MUTASHABIHAT_UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

interface MutashabihatViewProps {
  items: MutashabihItem[];
  mastered: Record<string, boolean>;
  onToggleMastered: (id: string) => void;
  onAddCustom: (item: Omit<MutashabihItem, 'id' | 'isCustom'>) => void;
  onRemoveCustom: (id: string) => void;
}

type Mode = 'study' | 'quiz';
type Filter = 'all' | 'pending' | 'mastered';

export function MutashabihatView({
  items,
  mastered,
  onToggleMastered,
  onAddCustom,
  onRemoveCustom,
}: MutashabihatViewProps) {
  const { t, lang } = useI18n();
  const lockCopy = LOCK_COPY[lang];
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => readUnlockedSession());
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [lockError, setLockError] = useState('');
  const [checkingCode, setCheckingCode] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);

  const [mode, setMode] = useState<Mode>('study');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showAddForm, setShowAddForm] = useState(false);

  // Add custom entry state
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState('');
  const [verse1Ref, setVerse1Ref] = useState('');
  const [verse1Text, setVerse1Text] = useState('');
  const [verse2Ref, setVerse2Ref] = useState('');
  const [verse2Text, setVerse2Text] = useState('');
  const [mnemonic, setMnemonic] = useState('');
  const [formError, setFormError] = useState('');

  const masteredCount = useMemo(
    () => items.filter((m) => Boolean(mastered[m.id])).length,
    [items, mastered]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) => {
      const isDone = Boolean(mastered[m.id]);
      if (filter === 'mastered' && !isDone) return false;
      if (filter === 'pending' && isDone) return false;
      if (!q) return true;
      const hay = [
        m.title,
        m.scope,
        m.mnemonic,
        ...m.surahs,
        ...m.verses.map((v) => `${v.reference} ${v.segments.map((s) => s.text).join('')}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, mastered, filter, query]);

  const handleToggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSwitchMode = (nextMode: Mode) => {
    setMode(nextMode);
    if (nextMode === 'quiz') {
      setRevealedIds({});
    }
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !verse1Text.trim() || !mnemonic.trim()) {
      setFormError(t('muta.formError'));
      return;
    }

    const verses = [
      {
        reference: verse1Ref.trim() || t('muta.firstSpot'),
        segments: [{ text: verse1Text.trim() }],
      },
    ];
    if (verse2Text.trim()) {
      verses.push({
        reference: verse2Ref.trim() || t('muta.secondSpot'),
        segments: [{ text: verse2Text.trim() }],
      });
    }

    onAddCustom({
      title: title.trim(),
      scope: scope.trim() || t('muta.customScope'),
      surahs: scope
        .split(/[-،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      verses,
      mnemonic: mnemonic.trim(),
    });

    setTitle('');
    setScope('');
    setVerse1Ref('');
    setVerse1Text('');
    setVerse2Ref('');
    setVerse2Text('');
    setMnemonic('');
    setFormError('');
    setShowAddForm(false);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (cooldownUntil > now) {
      setLockError(lockCopy.cooldownMsg(Math.ceil((cooldownUntil - now) / 1000)));
      return;
    }
    const candidate = passcodeInput.trim();
    if (!candidate) {
      setLockError(lockCopy.emptyCode);
      return;
    }
    if (!window.crypto?.subtle) {
      setLockError(lockCopy.unsupportedCrypto);
      return;
    }

    setCheckingCode(true);
    setLockError('');
    try {
      const hashed = await sha256Hex(`${MUTASHABIHAT_SALT}${candidate}`);
      if (hashed === MUTASHABIHAT_CODE_HASH) {
        try {
          window.sessionStorage.setItem(MUTASHABIHAT_UNLOCK_KEY, '1');
        } catch {
          // ignore storage restrictions
        }
        setPasscodeInput('');
        setFailedAttempts(0);
        setCooldownUntil(0);
        setIsUnlocked(true);
      } else {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setCooldownUntil(Date.now() + 5000);
          setFailedAttempts(0);
          setLockError(lockCopy.cooldownMsg(5));
        } else {
          setLockError(lockCopy.wrongCode);
        }
      }
    } finally {
      setCheckingCode(false);
    }
  };

  const handleLockSection = () => {
    try {
      window.sessionStorage.removeItem(MUTASHABIHAT_UNLOCK_KEY);
    } catch {
      // ignore storage errors
    }
    setPasscodeInput('');
    setLockError('');
    setShowPasscode(false);
    setIsUnlocked(false);
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-2 py-8">
        <section className="w-full max-w-md bg-[#fffdf8] app-frame-gold rounded-2xl p-6 sm:p-7 space-y-5 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#5b6b54] text-[#f0dfb8] border border-[#c9b382]/60 inline-flex items-center justify-center shadow-xs">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[#30332b]">{lockCopy.title}</h1>
            <p className="text-sm text-[#5c5b4f]">{lockCopy.subtitle}</p>
          </div>

          <form onSubmit={handleUnlockSubmit} className="space-y-3">
            <div className="relative">
              <input
                type={showPasscode ? 'text' : 'password'}
                dir="ltr"
                autoComplete="off"
                aria-label={lockCopy.inputPh}
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  if (lockError) setLockError('');
                }}
                placeholder={lockCopy.inputPh}
                className="w-full h-11 rounded-xl border border-[#c5c0ae] bg-[#f8f6f0] ps-3.5 pe-11 text-sm font-semibold text-[#1f241c] focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                aria-label={showPasscode ? lockCopy.hideCode : lockCopy.showCode}
                className="absolute inset-y-0 end-0 w-10 inline-flex items-center justify-center text-[#6a685b] hover:text-[#30332b] cursor-pointer"
              >
                {showPasscode ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {lockError && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#8f2424] bg-[#fbf1f1] border border-[#e7c5c5] rounded-lg px-3 py-2 text-center"
              >
                {lockError}
              </p>
            )}

            <button
              type="submit"
              disabled={checkingCode}
              className="w-full h-11 rounded-xl bg-[#5b6b54] hover:bg-[#4a5844] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Unlock className="w-4 h-4" aria-hidden="true" />
              <span>{lockCopy.unlockBtn}</span>
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Progress */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#30332b]">
            {t('nav.mutashabihat.title')}
          </h1>
          <p className="text-sm text-[#5a5a4e] tabular-nums">
            {t('nav.mutashabihat.sub')} · {masteredCount} / {items.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Study / Quiz Segmented Switch */}
          <div className="inline-flex items-center p-1 bg-[#dcd9cc] rounded-lg">
            <button
              type="button"
              onClick={() => handleSwitchMode('study')}
              className={`px-4 py-2 rounded-md text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'study'
                  ? 'bg-[#fffdf8] text-[#30332b] shadow-sm'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {t('muta.studyMode')}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('quiz')}
              className={`px-4 py-2 rounded-md text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'quiz'
                  ? 'bg-[#fffdf8] text-[#30332b] shadow-sm'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {t('muta.quizMode')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="h-9 px-3.5 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#4a5844] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showAddForm ? t('common.cancel') : t('muta.addCustom')}</span>
          </button>

          <button
            type="button"
            onClick={handleLockSection}
            title={lockCopy.lockBtn}
            aria-label={lockCopy.lockBtn}
            className="h-9 px-3 rounded-lg bg-[#f3ead8] hover:bg-[#e8dcc2] border border-[#d4bc91] text-[#6d5228] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lockCopy.lockBtn}</span>
          </button>
        </div>
      </div>

      {/* Add Custom Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitCustom}
          className="bg-[#fffdf8] app-frame-gold rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#30332b]">{t('muta.addFormTitle')}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldTitle')}</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('muta.phTitle')}
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldScope')}</span>
              <input
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder={t('muta.phScope')}
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldRef1')}</span>
              <input
                type="text"
                value={verse1Ref}
                onChange={(e) => setVerse1Ref(e.target.value)}
                placeholder={t('muta.phRef1')}
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldRef2')}</span>
              <input
                type="text"
                value={verse2Ref}
                onChange={(e) => setVerse2Ref(e.target.value)}
                placeholder={t('muta.phRef2')}
                className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldVerse1')}</span>
              <textarea
                rows={2}
                value={verse1Text}
                onChange={(e) => setVerse1Text(e.target.value)}
                placeholder={t('muta.phVerse1')}
                className="w-full rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 py-2 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldVerse2')}</span>
              <textarea
                rows={2}
                value={verse2Text}
                onChange={(e) => setVerse2Text(e.target.value)}
                placeholder={t('muta.phVerse2')}
                className="w-full rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 py-2 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#43453b]">{t('muta.fieldMnemonic')}</span>
            <input
              type="text"
              value={mnemonic}
              onChange={(e) => setMnemonic(e.target.value)}
              placeholder={t('muta.phMnemonic')}
              className="w-full h-10 rounded-lg border border-[#c5c0ae] bg-[#f8f6f0] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#5b6b54] focus:outline-none"
            />
          </label>

          {formError && <p className="text-xs font-medium text-[#a32929]">{formError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#5f4c3d] hover:bg-[#e3dfd3] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#5b6b54] text-white hover:bg-[#4a5844] cursor-pointer"
            >
              {t('muta.saveBtn')}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#69665a] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('muta.searchPlaceholder')}
            className="w-full h-10 ps-9 pe-3 rounded-lg bg-[#fffdf8] border border-[#c5c0ae] text-sm text-[#30332b] placeholder:text-[#7d7a6e] focus:border-[#5b6b54] focus:outline-none focus:ring-2 focus:ring-[#5b6b54]/15"
          />
        </div>

        <div className="inline-flex items-center p-1 bg-[#dcd9cc] rounded-lg self-start">
          {(
            [
              { id: 'all', label: t('muta.filterAllCount', { n: items.length }) },
              { id: 'pending', label: t('muta.filterPendingCount', { n: items.length - masteredCount }) },
              { id: 'mastered', label: t('muta.filterMasteredCount', { n: masteredCount }) },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === tab.id
                  ? 'bg-[#fffdf8] text-[#30332b] shadow-sm'
                  : 'text-[#5a5a4e] hover:text-[#30332b]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#fffdf8] app-frame rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#3d4036]">
            {t('muta.noResults')}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="px-4 py-2 text-sm font-medium text-[#5b6b54] bg-[#ece4d7] rounded-lg hover:bg-[#ddd0bf] cursor-pointer"
          >
            {t('muta.showAll')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {filtered.map((item) => {
            const isMastered = Boolean(mastered[item.id]);
            const isRevealed = mode === 'study' || Boolean(revealedIds[item.id]);

            return (
              <article
                key={item.id}
                className={`bg-[#fffdf8] rounded-xl p-5 flex flex-col justify-between gap-5 transition-all ${
                  isMastered ? 'app-frame-done' : 'app-frame'
                }`}
              >
                <div className="space-y-4">
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e5e2d6]">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-[#30332b]">{translateQuranRefText(lang, item.title)}</h2>
                        {item.isCustom && (
                          <span className="text-[11px] font-medium text-[#704820]">
                            {t('muta.personalBadge')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5c5b4f]">{translateQuranRefText(lang, item.scope)}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={() => onRemoveCustom(item.id)}
                          aria-label={t('muta.deleteAria')}
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#7d6a5a] hover:text-[#9c2f2f] hover:bg-[#faeded] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleMastered(item.id)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          isMastered
                            ? 'bg-[#5b6b54] text-white'
                            : 'bg-[#e5e2d6] text-[#383b31] border border-[#c5c0ae] hover:bg-[#d1ccbc]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isMastered ? t('muta.doneBtn') : t('muta.markBtn')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Verses */}
                  <div className="space-y-3">
                    {item.verses.map((verse, idx) => (
                      <div key={idx} className="space-y-1">
                        <p className="text-xs font-semibold text-[#1f3b6e]">{translateQuranRefText(lang, verse.reference)}</p>
                        <p dir="rtl" className="font-quran text-xl text-[#30332b] bg-[#f3f0e8] rounded-lg px-4 py-2.5 text-right">
                          {verse.segments.map((seg, sIdx) => {
                            if (seg.highlight && !isRevealed) {
                              return (
                                <span
                                  key={sIdx}
                                  className="inline-block mx-1 px-3 py-0.5 rounded bg-[#d4cfbf] text-[#695647] text-sm font-sans align-middle"
                                >
                                  {t('muta.hiddenSpot')}
                                </span>
                              );
                            }
                            return (
                              <span
                                key={sIdx}
                                className={
                                  seg.highlight
                                    ? 'font-bold text-[#9c2b2b] underline decoration-[#9c2b2b]/40 underline-offset-4'
                                    : ''
                                }
                              >
                                {seg.text}
                              </span>
                            );
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mnemonic / Quiz Reveal */}
                <div className="pt-3 border-t border-[#e5e2d6]">
                  {isRevealed ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#5b6b54]">
                          {t('muta.mnemonicHeading')}
                        </span>
                        {mode === 'quiz' && (
                          <button
                            type="button"
                            onClick={() => handleToggleReveal(item.id)}
                            className="inline-flex items-center gap-1 text-xs text-[#5c5b4f] hover:text-[#30332b] cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>{t('muta.hideBtn')}</span>
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-[#3d4036] leading-relaxed">{translateQuranRefText(lang, item.mnemonic)}</p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleReveal(item.id)}
                      className="w-full h-10 rounded-lg bg-[#f1e6d8] text-[#603c1b] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#e7d8c3] transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>{t('muta.revealBtn')}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
