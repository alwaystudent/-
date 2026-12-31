import React, { useEffect } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Hand,
  Headphones,
  Layers,
  Mic,
  Play,
  Plus,
  Repeat,
  X,
} from 'lucide-react';
import { useI18n, type LanguageCode } from '../i18n';

interface VisualGuideModalProps {
  open: boolean;
  onClose: () => void;
}

interface GuideStep {
  title: string;
  desc: string;
}

interface GuideCopy {
  title: string;
  subtitle: string;
  closeAria: string;
  doneBtn: string;
  steps: [GuideStep, GuideStep, GuideStep, GuideStep, GuideStep];
  prepListen: string;
  prepListenSub: string;
  prepTafsir: string;
  prepTafsirSub: string;
  prepRecord: string;
  prepRecordSub: string;
  tipHintsTitle: string;
  tipHintsDesc: string;
  tipProgressTitle: string;
  tipProgressDesc: string;
}

const GUIDE_COPY: Record<LanguageCode, GuideCopy> = {
  ar: {
    title: 'دليل الاستخدام السريع',
    subtitle: 'خطوات بسيطة لإتقان وردك اليومي',
    closeAria: 'إغلاق الدليل',
    doneBtn: 'فهمت، لنبدأ',
    steps: [
      {
        title: 'اختر خطتك أو أنشئ خطة مخصصة',
        desc: 'من الشاشة الرئيسية اختر خطة جاهزة أو أنشئ خطة (أجزاء، سور متتالية، سور متفرقة، صفحات، أو آيات).',
      },
      {
        title: 'ابدأ ورد اليوم بالترتيب',
        desc: 'اضغط على «بدء الخطة» ثم افتح فترة اليوم المطلوبة لتظهر لك الخطوات مرتبة وواضحة.',
      },
      {
        title: 'التحضير والتلاوة داخل الجلسة',
        desc: 'الأزرار الثلاثة التالية تساعدك على الإتقان، وكل منها يعمل تلقائيًا عند فتحه:',
      },
      {
        title: 'التكرار والمراجعة',
        desc: 'استخدم زري +1 و +5 لتكرار المقطع، وأكمل مراجعة الأمس والبعيد والربط القريب عند ظهورها.',
      },
      {
        title: 'إتمام الجلسة والانتقال التلقائي',
        desc: 'عند إنهاء الجلسة ينتقل التطبيق تلقائيًا للجلسة التالية، مع تنبيه لطيف إن لم يحن موعدها بعد.',
      },
    ],
    prepListen: 'استماع',
    prepListenSub: 'تلقائي',
    prepTafsir: 'تفسير',
    prepTafsirSub: 'تلقائي',
    prepRecord: 'تسجيل',
    prepRecordSub: 'مؤقت فقط',
    tipHintsTitle: 'تلميحات الخطوات',
    tipHintsDesc: 'يظهر إطار مضيء ويد تدلك على الزر التالي، ويمكنك تعطيلها أو تفعيلها من الجلسة أو الإعدادات.',
    tipProgressTitle: 'التلاوة والإحصائيات',
    tipProgressDesc: 'استمع للروايات المعتمدة من قسم التلاوة، وتابع نسبة إنجازك من الإحصائيات.',
  },
  en: {
    title: 'Quick Visual Guide',
    subtitle: 'Simple steps to complete your daily portion',
    closeAria: 'Close guide',
    doneBtn: 'Got it, let’s start',
    steps: [
      {
        title: 'Choose or create a custom plan',
        desc: 'Pick a plan from the dropdown or create one by Juz, Surahs, selected Surahs, pages, or ayahs.',
      },
      {
        title: 'Open today’s session in order',
        desc: 'Tap Start Plan and open the active session to see each task clearly ordered.',
      },
      {
        title: 'Prepare and listen inside the session',
        desc: 'Each of the three preparation tools starts automatically when opened:',
      },
      {
        title: 'Repeat and review',
        desc: 'Use +1 and +5 to count repetitions, then finish yesterday, far revision, and near link.',
      },
      {
        title: 'Finish & auto-advance',
        desc: 'Once complete, the app moves automatically to the next session (with a gentle notice if it is early).',
      },
    ],
    prepListen: 'Listen',
    prepListenSub: 'Auto-play',
    prepTafsir: 'Tafsir',
    prepTafsirSub: 'Auto-play',
    prepRecord: 'Record',
    prepRecordSub: 'Temp only',
    tipHintsTitle: 'Step hints',
    tipHintsDesc: 'A glowing cue and hand point to the next button. Turn them off or back on anytime.',
    tipProgressTitle: 'Audio & Progress',
    tipProgressDesc: 'Listen to approved recitations in Audio and track your streak in Statistics.',
  },
  fr: {
    title: 'Guide visuel rapide',
    subtitle: 'Des étapes simples pour votre séance quotidienne',
    closeAria: 'Fermer le guide',
    doneBtn: 'Compris, commencer',
    steps: [
      {
        title: 'Choisir ou créer un plan',
        desc: 'Sélectionnez un plan ou créez-en un (juz’, sourates, sourates choisies, pages ou versets).',
      },
      {
        title: 'Ouvrir la séance du jour',
        desc: 'Appuyez sur Commencer puis ouvrez la séance active pour suivre l’ordre prévu.',
      },
      {
        title: 'Préparation et écoute',
        desc: 'Ces trois outils démarrent automatiquement dès leur ouverture :',
      },
      {
        title: 'Répéter et réviser',
        desc: 'Utilisez +1 et +5 pour compter vos répétitions, puis terminez les révisions affichées.',
      },
      {
        title: 'Terminer et passer automatiquement',
        desc: 'Le passage à la séance suivante est automatique (avec un avis doux si l’heure n’est pas encore venue).',
      },
    ],
    prepListen: 'Écoute',
    prepListenSub: 'Auto',
    prepTafsir: 'Tafsir',
    prepTafsirSub: 'Auto',
    prepRecord: 'Micro',
    prepRecordSub: 'Temporaire',
    tipHintsTitle: 'Indices des étapes',
    tipHintsDesc: 'Un repère lumineux et une main indiquent le bouton suivant. Activables ou désactivables à tout moment.',
    tipProgressTitle: 'Audio et progrès',
    tipProgressDesc: 'Écoutez les récitations dans Audio et suivez votre avancée dans Statistiques.',
  },
  ur: {
    title: 'مختصر بصری رہنما',
    subtitle: 'اپنا روزانہ کا ورد مکمل کرنے کے آسان مراحل',
    closeAria: 'رہنما بند کریں',
    doneBtn: 'سمجھ گیا، شروع کریں',
    steps: [
      {
        title: 'پلان منتخب کریں یا نیا بنائیں',
        desc: 'فہرست سے پلان منتخب کریں یا پارے، سورتیں، متفرق سورتیں، صفحات یا آیات کے مطابق پلان بنائیں۔',
      },
      {
        title: 'آج کا ورد ترتیب سے کھولیں',
        desc: 'پلان شروع کریں پر ٹیپ کریں اور موجودہ مجلس کھول کر مراحل ترتیب سے دیکھیں۔',
      },
      {
        title: 'تیاری اور تلاوت',
        desc: 'یہ تینوں بٹن کھولتے ہی خودکار طور پر شروع ہو جاتے ہیں:',
      },
      {
        title: 'دہرائی اور مراجعہ',
        desc: '+1 اور +5 سے تکرار شمار کریں، اور کل کا سبق، بعید دہرائی اور قریبی ربط مکمل کریں۔',
      },
      {
        title: 'مکمل کر کے اگلی مجلس پر خودکار منتقلی',
        desc: 'مجلس مکمل ہوتے ہی ایپ خود اگلی مجلس پر لے جاتی ہے (وقت سے پہلے ہونے پر نرم تنبیہ کے ساتھ)۔',
      },
    ],
    prepListen: 'سننا',
    prepListenSub: 'خودکار',
    prepTafsir: 'تفسیر',
    prepTafsirSub: 'خودکار',
    prepRecord: 'ریکارڈ',
    prepRecordSub: 'عارضی',
    tipHintsTitle: 'مراحل کی تلمیحات',
    tipHintsDesc: 'روشن اشارہ اور ہاتھ اگلا بٹن دکھاتے ہیں، جنہیں کبھی بھی بند یا چالو کیا جا سکتا ہے۔',
    tipProgressTitle: 'تلاوت اور اعداد و شمار',
    tipProgressDesc: 'تلاوت سیکشن میں قراءت سنیں اور اعداد و شمار میں اپنی پیش رفت دیکھیں۔',
  },
  ml: {
    title: 'ലളിതമായ ചിത്ര ഗൈഡ്',
    subtitle: 'ഇന്നത്തെ പാരായണം പൂർത്തിയാക്കാനുള്ള എളുപ്പ വഴികൾ',
    closeAria: 'ഗൈഡ് അടയ്ക്കുക',
    doneBtn: 'മനസ്സിലായി, തുടങ്ങാം',
    steps: [
      {
        title: 'പ്ലാൻ തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ ഉണ്ടാക്കുക',
        desc: 'ലിസ്റ്റിൽ നിന്ന് പ്ലാൻ തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ ജുസ്അ്, സൂറത്ത്, തിരഞ്ഞെടുത്ത സൂറത്തുകൾ, പേജ്, ആയത്ത് വഴി ഉണ്ടാക്കുക.',
      },
      {
        title: 'ഇന്നത്തെ സെഷൻ തുറക്കുക',
        desc: 'പ്ലാൻ തുടങ്ങുക അമർത്തി ഇന്നത്തെ സെഷൻ ക്രമമായി തുറക്കുക.',
      },
      {
        title: 'തയ്യാറെടുപ്പും ശ്രവണവും',
        desc: 'ഈ മൂന്ന് ബട്ടണുകളും തുറക്കുമ്പോൾ തന്നെ സ്വയം പ്രവർത്തിക്കുന്നു:',
      },
      {
        title: 'ആവർത്തനവും പരിശോധനയും',
        desc: '+1, +5 ബട്ടണുകൾ ഉപയോഗിച്ച് ആവർത്തനം എണ്ണുക, ബാക്കി റിവിഷനുകൾ പൂർത്തിയാക്കുക.',
      },
      {
        title: 'പൂർത്തിയാക്കലും ഓട്ടോ മാറ്റവും',
        desc: 'സെഷൻ കഴിയുമ്പോൾ അടുത്ത സെഷനിലേക്ക് തനിയെ മാറും (സമയമായിട്ടില്ലെങ്കിൽ ഒരു ചെറിയ അറിയിപ്പോടെ).',
      },
    ],
    prepListen: 'കേൾക്കുക',
    prepListenSub: 'ഓട്ടോ',
    prepTafsir: 'തഫ്സീർ',
    prepTafsirSub: 'ഓട്ടോ',
    prepRecord: 'റെക്കോർഡ്',
    prepRecordSub: 'താൽക്കാലികം',
    tipHintsTitle: 'ഘട്ട സൂചനകൾ',
    tipHintsDesc: 'തിളങ്ങുന്ന അടയാളവും കൈയും അടുത്ത ബട്ടൺ കാണിച്ചുതരും. എപ്പോൾ വേണമെങ്കിലും ഓൺ/ഓഫ് ചെയ്യാം.',
    tipProgressTitle: 'ഓഡിയോയും പുരോഗതിയും',
    tipProgressDesc: 'ഓഡിയോയിൽ പാരായണം കേൾക്കുകയും സ്ഥിതിവിവരക്കണക്കുകളിൽ പുരോഗതി കാണുകയും ചെയ്യാം.',
  },
};

export function VisualGuideModal({ open, onClose }: VisualGuideModalProps) {
  const { lang } = useI18n();
  const copy = GUIDE_COPY[lang] ?? GUIDE_COPY.ar;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#232920]/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[88dvh] bg-[#fffdf8] rounded-2xl app-frame overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-l from-[#5b6b54] via-[#53624d] to-[#44503e] text-[#faf8f1] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b-2 border-b-[#cbb589] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#dccaa5]/20 border border-[#dccaa5]/40 inline-flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#e7d9ba]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold truncate leading-snug">{copy.title}</h2>
              <p className="text-xs text-[#e3e0d4] truncate">{copy.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAria}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Visual Steps */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          <ol className="relative space-y-4">
            {/* Vertical connecting track */}
            <span
              aria-hidden="true"
              className="absolute top-6 bottom-6 start-[19px] w-0.5 bg-[#d9d3c3]"
            />

            {/* Step 1 */}
            <li className="relative flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#4f5e48] text-[#faf8f1] border-2 border-[#cbb589] inline-flex items-center justify-center shrink-0 z-10 shadow-xs">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 bg-[#f8f6f0] border border-[#e0dace] rounded-xl p-3 space-y-1">
                <p className="text-sm font-bold text-[#1f241c]">
                  <span className="text-[#9e6d1c] tabular-nums me-1.5">1.</span>
                  {copy.steps[0].title}
                </p>
                <p className="text-xs sm:text-sm text-[#4a4f44] leading-relaxed">
                  {copy.steps[0].desc}
                </p>
              </div>
            </li>

            {/* Step 2 */}
            <li className="relative flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#5b6b54] text-[#faf8f1] border-2 border-[#cbb589] inline-flex items-center justify-center shrink-0 z-10 shadow-xs">
                <Play className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 bg-[#f8f6f0] border border-[#e0dace] rounded-xl p-3 space-y-1">
                <p className="text-sm font-bold text-[#1f241c]">
                  <span className="text-[#9e6d1c] tabular-nums me-1.5">2.</span>
                  {copy.steps[1].title}
                </p>
                <p className="text-xs sm:text-sm text-[#4a4f44] leading-relaxed">
                  {copy.steps[1].desc}
                </p>
              </div>
            </li>

            {/* Step 3 + Visual Mini Trio */}
            <li className="relative flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#c28b2c] text-white border-2 border-[#f3d48c] inline-flex items-center justify-center shrink-0 z-10 shadow-xs">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 bg-[#fcf6e8] border border-[#dfc897] rounded-xl p-3 space-y-2.5">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#1f241c]">
                    <span className="text-[#9e6d1c] tabular-nums me-1.5">3.</span>
                    {copy.steps[2].title}
                  </p>
                  <p className="text-xs sm:text-sm text-[#4a4f44] leading-relaxed">
                    {copy.steps[2].desc}
                  </p>
                </div>

                {/* Mirror of the actual 3 buttons inside a session */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-[#fffdf8] border border-[#c8c2b0] py-2 px-1 flex flex-col items-center gap-0.5 text-center">
                    <Headphones className="w-4 h-4 text-[#4f5e48]" />
                    <span className="text-xs font-bold text-[#1f241c] whitespace-nowrap">
                      {copy.prepListen}
                    </span>
                    <span className="text-[11px] font-semibold text-[#5b6b54]">
                      {copy.prepListenSub}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#fffdf8] border border-[#c8c2b0] py-2 px-1 flex flex-col items-center gap-0.5 text-center">
                    <BookOpen className="w-4 h-4 text-[#6b5536]" />
                    <span className="text-xs font-bold text-[#1f241c] whitespace-nowrap">
                      {copy.prepTafsir}
                    </span>
                    <span className="text-[11px] font-semibold text-[#6b5536]">
                      {copy.prepTafsirSub}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#fffdf8] border border-[#c8c2b0] py-2 px-1 flex flex-col items-center gap-0.5 text-center">
                    <Mic className="w-4 h-4 text-[#8f2424]" />
                    <span className="text-xs font-bold text-[#1f241c] whitespace-nowrap">
                      {copy.prepRecord}
                    </span>
                    <span className="text-[11px] font-semibold text-[#8f2424]">
                      {copy.prepRecordSub}
                    </span>
                  </div>
                </div>
              </div>
            </li>

            {/* Step 4 */}
            <li className="relative flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#2c4a57] text-white border-2 border-[#a9c0ca] inline-flex items-center justify-center shrink-0 z-10 shadow-xs">
                <Repeat className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 bg-[#f8f6f0] border border-[#e0dace] rounded-xl p-3 space-y-2">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#1f241c]">
                    <span className="text-[#9e6d1c] tabular-nums me-1.5">4.</span>
                    {copy.steps[3].title}
                  </p>
                  <p className="text-xs sm:text-sm text-[#4a4f44] leading-relaxed">
                    {copy.steps[3].desc}
                  </p>
                </div>
                <div className="inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#4f5e48] text-white px-3 py-1 text-xs font-bold tabular-nums">
                    <Plus className="w-3.5 h-3.5" />1
                  </span>
                  <span className="inline-flex items-center rounded-lg bg-[#e7e3d8] text-[#1f241c] px-3 py-1 text-xs font-bold tabular-nums">
                    +5
                  </span>
                </div>
              </div>
            </li>

            {/* Step 5 */}
            <li className="relative flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3c6334] text-white border-2 border-[#b7cfa8] inline-flex items-center justify-center shrink-0 z-10 shadow-xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 bg-[#eef3ea] border border-[#c3d3ba] rounded-xl p-3 space-y-1">
                <p className="text-sm font-bold text-[#1f241c]">
                  <span className="text-[#3c6334] tabular-nums me-1.5">5.</span>
                  {copy.steps[4].title}
                </p>
                <p className="text-xs sm:text-sm text-[#354630] leading-relaxed">
                  {copy.steps[4].desc}
                </p>
              </div>
            </li>
          </ol>

          {/* Two compact visual tips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-xl bg-[#fcf3df] border border-[#e3c786] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[#8a5d14]">
                <Hand className="w-4 h-4 shrink-0" />
                <span className="text-xs font-bold">{copy.tipHintsTitle}</span>
              </div>
              <p className="text-xs text-[#5b3f10] leading-relaxed">{copy.tipHintsDesc}</p>
            </div>
            <div className="rounded-xl bg-[#f1efe8] border border-[#d2cdbd] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[#3f4d39]">
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span className="text-xs font-bold">{copy.tipProgressTitle}</span>
              </div>
              <p className="text-xs text-[#464b40] leading-relaxed">{copy.tipProgressDesc}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[#f3f0e7] border-t border-[#d8d3c4] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 rounded-xl bg-[#4f5e48] hover:bg-[#3f4d39] text-[#faf8f1] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{copy.doneBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
