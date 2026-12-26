import React, { useMemo, useState } from 'react';
import { Check, Eye, EyeOff, Plus, Search, Trash2, X } from 'lucide-react';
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
      setFormError('يرجى إدخال عنوان الموضع ونص الآية الأولى والضابط الذهني.');
      return;
    }

    const verses = [
      {
        reference: verse1Ref.trim() || 'الموضع الأول',
        segments: [{ text: verse1Text.trim() }],
      },
    ];
    if (verse2Text.trim()) {
      verses.push({
        reference: verse2Ref.trim() || 'الموضع الثاني',
        segments: [{ text: verse2Text.trim() }],
      });
    }

    onAddCustom({
      title: title.trim(),
      scope: scope.trim() || 'موضع مضاف يدوياً',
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
          <p className="text-xs font-medium text-[#0d4234]">ملحق (1)</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1c2420]">
            أهم المتشابهات اللفظية وضوابطها
          </h1>
          <p className="text-sm text-[#58635b] tabular-nums">
            من سورة غافر إلى سورة الناس · أُتقن {masteredCount} من {items.length} موضعاً
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Study / Quiz Segmented Switch */}
          <div className="inline-flex items-center p-1 bg-[#e9e0cc] rounded-lg">
            <button
              type="button"
              onClick={() => handleSwitchMode('study')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'study'
                  ? 'bg-[#fffdf8] text-[#1c2420] shadow-sm'
                  : 'text-[#58635b] hover:text-[#1c2420]'
              }`}
            >
              عرض المراجعة
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('quiz')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'quiz'
                  ? 'bg-[#fffdf8] text-[#1c2420] shadow-sm'
                  : 'text-[#58635b] hover:text-[#1c2420]'
              }`}
            >
              وضع الاختبار الذاتي
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="h-9 px-3.5 rounded-lg bg-[#0d4234] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#093026] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showAddForm ? 'إلغاء الإضافة' : 'إضافة متشابه خاص'}</span>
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
            <h2 className="text-base font-bold text-[#1c2420]">إضافة موضع متشابه جديد</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#34423a]">عنوان التشابه *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: فواتح السور أو خاتمة آية"
                className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#34423a]">السور / النطاق</span>
              <input
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="مثال: الزخرف - الدخان"
                className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#34423a]">مرجع الآية الأولى</span>
              <input
                type="text"
                value={verse1Ref}
                onChange={(e) => setVerse1Ref(e.target.value)}
                placeholder="مثال: غافر (12)"
                className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#34423a]">مرجع الآية الثانية</span>
              <input
                type="text"
                value={verse2Ref}
                onChange={(e) => setVerse2Ref(e.target.value)}
                placeholder="مثال: فصلت (18)"
                className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#34423a]">نص الآية الأولى *</span>
              <textarea
                rows={2}
                value={verse1Text}
                onChange={(e) => setVerse1Text(e.target.value)}
                placeholder="اكتب الآية الأولى..."
                className="w-full rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 py-2 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#34423a]">نص الآية الثانية</span>
              <textarea
                rows={2}
                value={verse2Text}
                onChange={(e) => setVerse2Text(e.target.value)}
                placeholder="اكتب الآية الثانية..."
                className="w-full rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 py-2 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#34423a]">الضابط الذهني للتمييز *</span>
            <input
              type="text"
              value={mnemonic}
              onChange={(e) => setMnemonic(e.target.value)}
              placeholder="كيف تتذكر الفرق بين الموضعين؟"
              className="w-full h-10 rounded-lg border border-[#d8ccb0] bg-[#fdfaf2] px-3 text-sm focus:bg-[#fffdf8] focus:border-[#0d4234] focus:outline-none"
            />
          </label>

          {formError && <p className="text-xs font-medium text-[#a32929]">{formError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#546058] hover:bg-[#eee7d6] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0d4234] text-white hover:bg-[#093026] cursor-pointer"
            >
              حفظ المتشابه
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6d776f] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم السورة أو لفظ من الآية..."
            className="w-full h-10 pr-9 pl-3 rounded-lg bg-[#fffdf8] border border-[#d8ccb0] text-sm text-[#1c2420] placeholder:text-[#868d85] focus:border-[#0d4234] focus:outline-none focus:ring-2 focus:ring-[#0d4234]/15"
          />
        </div>

        <div className="inline-flex items-center p-1 bg-[#e9e0cc] rounded-lg self-start">
          {(
            [
              { id: 'all', label: `الكل (${items.length})` },
              { id: 'pending', label: `بحاجة لضبط (${items.length - masteredCount})` },
              { id: 'mastered', label: `تم ضبطه (${masteredCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                filter === tab.id
                  ? 'bg-[#fffdf8] text-[#1c2420] shadow-sm'
                  : 'text-[#58635b] hover:text-[#1c2420]'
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
          <p className="text-sm font-medium text-[#2c3a32]">
            لا توجد مواضع متشابهة مطابقة لخيار البحث الحالي.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="px-4 py-2 text-sm font-medium text-[#0d4234] bg-[#e6f0e9] rounded-lg hover:bg-[#c9d7cd] cursor-pointer"
          >
            إظهار الكل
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
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#efe8d8]">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-[#1c2420]">{item.title}</h2>
                        {item.isCustom && (
                          <span className="text-[11px] font-medium text-[#7d540d]">
                            · إضافة شخصية
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5b665e]">{item.scope}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={() => onRemoveCustom(item.id)}
                          aria-label="حذف المتشابه"
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#7a827b] hover:text-[#9c2f2f] hover:bg-[#faeded] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleMastered(item.id)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          isMastered
                            ? 'bg-[#0d4234] text-white'
                            : 'bg-[#efe8d8] text-[#26332c] border border-[#d8ccb0] hover:bg-[#e2dac6]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isMastered ? 'تم الضبط' : 'ضبط'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Verses */}
                  <div className="space-y-3">
                    {item.verses.map((verse, idx) => (
                      <div key={idx} className="space-y-1">
                        <p className="text-xs font-semibold text-[#1f3b6e]">{verse.reference}</p>
                        <p className="font-quran text-xl text-[#1c2420] bg-[#f9f5eb] rounded-lg px-4 py-2.5">
                          {verse.segments.map((seg, sIdx) => {
                            if (seg.highlight && !isRevealed) {
                              return (
                                <span
                                  key={sIdx}
                                  className="inline-block mx-1 px-3 py-0.5 rounded bg-[#e4dbc6] text-[#626d65] text-sm font-sans align-middle"
                                >
                                  [ موضع التمييز ]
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
                <div className="pt-3 border-t border-[#efe8d8]">
                  {isRevealed ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0d4234]">
                          الضابط الذهني للتمييز
                        </span>
                        {mode === 'quiz' && (
                          <button
                            type="button"
                            onClick={() => handleToggleReveal(item.id)}
                            className="inline-flex items-center gap-1 text-xs text-[#5b665e] hover:text-[#1c2420] cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>إخفاء</span>
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-[#2c3a32] leading-relaxed">{item.mnemonic}</p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleReveal(item.id)}
                      className="w-full h-10 rounded-lg bg-[#f3f0e7] text-[#6b470c] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#eae3d3] transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>إظهار موضع التمييز والضابط الذهني</span>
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
