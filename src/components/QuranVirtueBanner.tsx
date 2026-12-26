import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface VirtueEntry {
  kind: 'آية كريمة' | 'حديث شريف';
  text: string;
  source: string;
}

const VIRTUE_ENTRIES: VirtueEntry[] = [
  {
    kind: 'آية كريمة',
    text: '﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾',
    source: 'سورة القمر: 17',
  },
  {
    kind: 'حديث شريف',
    text: '«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»',
    source: 'صحيح البخاري',
  },
  {
    kind: 'حديث شريف',
    text: '«الْمَاهِرُ بِالْقُرْآنِ مَعَ السَّفَرَةِ الْكِرَامِ الْبَرَرَةِ»',
    source: 'صحيح مسلم',
  },
  {
    kind: 'آية كريمة',
    text: '﴿ إِنَّ الَّذِينَ يَتْلُونَ كِتَابَ اللَّهِ وَأَقَامُوا الصَّلَاةَ وَأَنفَقُوا مِمَّا رَزَقْنَاهُمْ سِرًّا وَعَلَانِيَةً يَرْجُونَ تِجَارَةً لَّن تَبُورَ ﴾',
    source: 'سورة فاطر: 29',
  },
  {
    kind: 'حديث شريف',
    text: '«اقْرَؤُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لِأَصْحَابِهِ»',
    source: 'صحيح مسلم',
  },
  {
    kind: 'حديث شريف',
    text: '«تَعَاهَدُوا هَذَا الْقُرْآنَ، فَوَالَّذِي نَفْسُ مُحَمَّدٍ بِيَدِهِ لَهُوَ أَشَدُّ تَفَلُّتًا مِنَ الْإِبِلِ فِي عُقُلِهَا»',
    source: 'متفق عليه',
  },
  {
    kind: 'آية كريمة',
    text: '﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾',
    source: 'سورة المزمل: 4',
  },
  {
    kind: 'آية كريمة',
    text: '﴿ فَاقْرَءُوا مَا تَيَسَّرَ مِنَ الْقُرْآنِ ﴾',
    source: 'سورة المزمل: 20',
  },
];

function getInitialIndex(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return Math.abs(dayOfYear) % VIRTUE_ENTRIES.length;
}

export function QuranVirtueBanner() {
  const [index, setIndex] = useState<number>(getInitialIndex);
  const entry = VIRTUE_ENTRIES[index];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % VIRTUE_ENTRIES.length);
  };

  return (
    <div className="w-full max-w-[1080px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-4">
      <div className="relative rounded-xl bg-gradient-to-l from-[#fffdf8] via-[#f1efe6] to-[#fffdf8] border border-[#c7b899] p-1 shadow-[0_2px_10px_-4px_rgba(78,92,72,0.075)]">
        {/* Inner Islamic geometric hairline border */}
        <div className="relative rounded-[9px] border border-[#dcd0b5] px-4 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-center sm:text-right">
          {/* Corner diamond ornaments */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute top-1 right-1 w-2 h-2 border-t border-r border-[#8d7550]/75"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute top-1 left-1 w-2 h-2 border-t border-l border-[#8d7550]/75"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute bottom-1 right-1 w-2 h-2 border-b border-r border-[#8d7550]/75"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute bottom-1 left-1 w-2 h-2 border-b border-l border-[#8d7550]/75"
          />

          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            {/* Small gold ornamental emblem */}
            <span className="inline-flex items-center justify-center self-center sm:self-auto px-2 py-0.5 rounded-md bg-[#f0eadb] border border-[#d7c6a4] text-[10px] font-bold text-[#625036] whitespace-nowrap shrink-0">
              {entry.kind}
            </span>
            <p className="font-quran text-base sm:text-[18px] leading-[1.8] text-[#5b6b54] min-w-0">
              {entry.text}
            </p>
          </div>

          <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-[#735f40] whitespace-nowrap">
              {entry.source}
            </span>
            <button
              type="button"
              onClick={handleNext}
              title="آية أو حديث آخر"
              aria-label="عرض آية أو حديث آخر"
              className="w-6 h-6 rounded-md bg-[#eae3d2] hover:bg-[#dcd2bc] text-[#5b6b54] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
