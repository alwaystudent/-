import React, { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { ALL_SURAHS, getSurahByNumber, normalizeSelectedSurahs } from '../data/quranIndex';
import { translateSurahName, useI18n } from '../i18n';
import { formatHomeText, getHomeFlowCopy } from './homeFlowLabels';

interface SelectedSurahsPickerProps {
  selected: number[];
  onChange: (next: number[]) => void;
}

export function SelectedSurahsPicker({ selected, onChange }: SelectedSurahsPickerProps) {
  const { lang } = useI18n();
  const copy = getHomeFlowCopy(lang);
  const [query, setQuery] = useState('');

  const normalized = useMemo(() => normalizeSelectedSurahs(selected), [selected]);
  const selectedSet = useMemo(() => new Set(normalized), [normalized]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_SURAHS;
    return ALL_SURAHS.filter((s) => {
      const localName = translateSurahName(lang, s.number, s.name).toLowerCase();
      return (
        String(s.number).includes(q) ||
        s.name.toLowerCase().includes(q) ||
        localName.includes(q)
      );
    });
  }, [query, lang]);

  const toggleSurah = (num: number) => {
    if (selectedSet.has(num)) {
      onChange(normalized.filter((n) => n !== num));
    } else {
      onChange([...normalized, num].sort((a, b) => a - b));
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#d2cdbd] bg-[#f8f6f0] p-3">
      {/* Header row: search + count + clear */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#6d6a5e] pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchSurahsPh}
            className="w-full h-9 ps-8 pe-3 rounded-lg border border-[#c5c0ae] bg-[#fffdf8] text-xs sm:text-sm text-[#1f241c] placeholder:text-[#787467] focus:border-[#4f5e48] focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <span className="text-xs font-bold text-[#4f5e48] tabular-nums whitespace-nowrap">
            {formatHomeText(copy.selectedSurahsCount, { n: normalized.length })}
          </span>
          {normalized.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-semibold text-[#8b2626] hover:underline whitespace-nowrap cursor-pointer"
            >
              {copy.clearSelectionBtn}
            </button>
          )}
        </div>
      </div>

      {/* Selected chips */}
      {normalized.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
          {normalized.map((num) => {
            const s = getSurahByNumber(num);
            return (
              <button
                key={num}
                type="button"
                onClick={() => toggleSurah(num)}
                className="inline-flex items-center gap-1 rounded-md bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] px-2 py-1 text-xs font-bold cursor-pointer transition-colors"
              >
                <span className="tabular-nums">{num}.</span>
                <span>{translateSurahName(lang, num, s.name)}</span>
                <X className="w-3 h-3 opacity-85" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-xs font-semibold text-[#8a5d14] bg-[#fcf3df] border border-[#e3c786] rounded-lg px-2.5 py-1.5">
          {copy.pickAtLeastOneSurah}
        </p>
      )}

      {/* Scrollable multi-select grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-56 overflow-y-auto pe-1">
        {filteredSurahs.map((s) => {
          const isPicked = selectedSet.has(s.number);
          return (
            <button
              key={s.number}
              type="button"
              onClick={() => toggleSurah(s.number)}
              aria-pressed={isPicked}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-start flex items-center justify-between gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isPicked
                  ? 'bg-[#e3ece0] border-[#4f5e48] text-[#23381f] font-bold'
                  : 'bg-[#fffdf8] border-[#d6d1c2] text-[#2e322a] hover:bg-[#efece2]'
              }`}
            >
              <span className="truncate min-w-0">
                <span className="tabular-nums text-[#6d695b] me-1">{s.number}.</span>
                {translateSurahName(lang, s.number, s.name)}
              </span>
              {isPicked && <Check className="w-3.5 h-3.5 text-[#3f5e36] shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
