import React from 'react';

export function PlanVerseHeader() {
  return (
    <div className="w-full py-1.5 text-center select-none">
      <p className="font-quran text-base sm:text-lg lg:text-xl leading-[1.7] text-[#2c3828] font-normal">
        ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
      </p>
      <div
        aria-hidden="true"
        className="mt-1.5 mx-auto h-px w-full max-w-md bg-gradient-to-l from-transparent via-[#9a7d52]/65 to-transparent"
      />
    </div>
  );
}
