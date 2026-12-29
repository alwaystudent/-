import React from 'react';

export function PlanVerseHeader() {
  return (
    <div className="w-full py-2 text-center select-none">
      <p className="font-quran text-xl sm:text-2xl lg:text-[28px] leading-[1.9] text-[#2c3828] font-bold">
        ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
      </p>
      <div
        aria-hidden="true"
        className="mt-2 mx-auto h-px w-full max-w-md bg-gradient-to-l from-transparent via-[#9a7d52]/65 to-transparent"
      />
    </div>
  );
}
