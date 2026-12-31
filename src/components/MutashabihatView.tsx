import React, { useMemo, useState } from 'react';
import { Check, Eye, EyeOff, Plus, Search, Trash2, X } from 'lucide-react';
import { translateQuranRefText, useI18n } from '../i18n';
import { MutashabihItem } from '../types/plan';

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
