import React from 'react';

export function PlanVerseHeader() {
  return (
    <div className="w-full py-1.5 sm:py-2 text-center select-none">
      <p className="font-quran text-lg sm:text-[22px] leading-[1.9] text-[#4a5844] tracking-wide">
        ﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾
      </p>

      {/* Simple, elegant centered ornamental divider (no stars) */}
      <div
        aria-hidden="true"
        className="mt-1.5 mx-auto flex items-center justify-center gap-2 max-w-xs sm:max-w-sm px-4"
      >
        <span className="h-px flex-1 bg-gradient-to-l from-[#a88c62]/65 via-[#a88c62]/30 to-transparent" />
        <svg
          width="54"
          height="10"
          viewBox="0 0 54 10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 text-[#a88c62]"
        >
          <path
            d="M2 5 C10 5 14 2 20 5 C14 8 10 5 2 5 Z"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.6"
            fill="none"
          />
          <circle cx="27" cy="5" r="2.2" fill="currentColor" fillOpacity="0.72" />
          <path
            d="M52 5 C44 5 40 2 34 5 C40 8 44 5 52 5 Z"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.6"
            fill="none"
          />
        </svg>
        <span className="h-px flex-1 bg-gradient-to-r from-[#a88c62]/65 via-[#a88c62]/30 to-transparent" />
      </div>
    </div>
  );
}
