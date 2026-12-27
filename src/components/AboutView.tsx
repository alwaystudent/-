import React from 'react';
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  CalendarCheck,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import { ActiveTab } from '../types/plan';

interface AboutViewProps {
  totalPlans: number;
  storageMode: 'local' | 'session';
  onOpenSettings: () => void;
  onSelectTab?: (tab: ActiveTab) => void;
}

const FEATURES: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  tab: ActiveTab;
}[] = [
  {
    icon: CalendarCheck,
    title: 'خطة المصحف كاملاً والخطط المخصصة',
    desc: 'تبدأ الخطة الافتراضية بالمصحف كاملاً (604 صفحة) مع إمكانية إنشاء خطط متعددة حسب السور أو الأجزاء أو الصفحات أو الآيات.',
    tab: 'today',
  },
  {
    icon: Layers,
    title: 'عرض المصحف والتلاوة الصوتية',
    desc: 'تصفح مصحف مجمع الملك فهد والنص التفاعلي بملء الشاشة، مع التلاوة بصوت الحصري المعلم وعلي الحذيفي وخيارات التكرار المفصل والتراكمي.',
    tab: 'mushaf',
  },
  {
    icon: BookOpenCheck,
    title: 'المتشابهات والاختبار الذاتي',
    desc: 'عرض الآيات المتشابهة بالخط القرآني مع إبراز مواضع الفروق ووضع الإخفاء للاختبار الذاتي وإضافة متشابهات خاصة.',
    tab: 'mutashabihat',
  },
  {
    icon: Award,
    title: 'ختم الأسبوعين والتقييم',
    desc: 'جدول مراجعة مكثف لمدى أسبوعين مع تجميع مواضع التردد تلقائياً ومولّد اختبار عشوائي لإتقان المحفوظ.',
    tab: 'khatmah',
  },
  {
    icon: SlidersHorizontal,
    title: 'لوحة تحكم شاملة',
    desc: 'تخصيص عدد التكرارات، المواعيد اليومية، مقدار كل يوم يدوياً، النسخ الاحتياطي، وتسمية الخطة باسم صاحبها.',
    tab: 'settings',
  },
  {
    icon: WifiOff,
    title: 'التثبيت والعمل دون إنترنت',
    desc: 'إمكانية تثبيت التطبيق مباشرة على الشاشة الرئيسية ومتابعة الخطة كاملة في أي وقت حتى دون اتصال بالإنترنت.',
    tab: 'stats',
  },
];

export function AboutView({
  totalPlans,
  storageMode,
  onOpenSettings,
  onSelectTab,
}: AboutViewProps) {
  const details = [
    { label: 'اسم التطبيق', value: APP_INFO.fullName },
    { label: 'رقم الإصدار', value: APP_INFO.version, mono: true },
    { label: 'نوع التطبيق', value: APP_INFO.typeLabel },
    { label: 'العمل بدون إنترنت', value: APP_INFO.offlineLabel },
    { label: 'اللغة والاتجاه', value: APP_INFO.languageLabel },
    { label: 'عدد الخطط المحفوظة حالياً', value: `${totalPlans}`, mono: true },
    {
      label: 'وضع التخزين النشط',
      value:
        storageMode === 'session'
          ? 'الذاكرة العشوائية المؤقتة (الجلسة)'
          : 'الذاكرة المحلية الدائمة داخل المتصفح',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Hero Card */}
      <section className="bg-gradient-to-l from-[#5b6b54] via-[#66765e] to-[#44503e] app-frame-hero rounded-2xl p-6 sm:p-8 text-[#faf8f1]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src="/logo.png"
            alt={APP_INFO.name}
            className="w-20 h-20 rounded-2xl border-2 border-[#dccaa5]/60 shadow-md shrink-0"
          />
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#faf8f1]">
                {APP_INFO.fullName}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#a88c62] text-[#2b2e26] text-xs font-bold tabular-nums">
                الإصدار {APP_INFO.version}
              </span>
            </div>
            <p className="text-sm text-[#e0ddd1] leading-relaxed max-w-2xl">
              تطبيق تفاعلي مصمم لمساعدة حفاظ كتاب الله على تثبيت المحفوظ وإتقانه بأسلوب منهجي هادئ وواضح، يجمع بين التكرار المنظم والمراجعة القريبة والبعيدة وضبط المتشابهات اللفظية في مكان واحد.
            </p>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#30332b]">أبرز أقسام ومميزات التطبيق</h2>
          <span className="h-[1px] flex-1 bg-[#d2cdbd]" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.title}
                type="button"
                onClick={() => (onSelectTab ? onSelectTab(feat.tab) : onOpenSettings())}
                className="bg-[#fffdf8] app-frame app-frame-interactive rounded-xl p-4 space-y-2 text-right flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b6b54]"
              >
                <div className="space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-[#e8eee3] text-[#5b6b54] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#30332b]">{feat.title}</h3>
                  <p className="text-xs text-[#5a5a4e] leading-relaxed">{feat.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5b6b54] pt-1">
                  <span>فتح القسم</span>
                  <ArrowLeft className="w-3 h-3" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy & Storage + Version Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e2d6]">
            <h2 className="text-sm font-bold text-[#30332b]">بيانات الإصدار والتطبيق</h2>
          </div>
          <dl className="divide-y divide-[#e5e2d6] text-xs">
            {details.map((item) => (
              <div
                key={item.label}
                className="px-5 py-3 flex items-center justify-between gap-4"
              >
                <dt className="text-[#5a5a4e]">{item.label}</dt>
                <dd
                  className={`font-semibold text-[#30332b] text-left ${
                    item.mono ? 'tabular-nums' : ''
                  }`}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-5 bg-[#f1ede1] app-frame-gold rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#5f4e35]">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <h2 className="text-sm font-bold">الخصوصية وحفظ البيانات</h2>
          </div>
          <p className="text-xs text-[#505246] leading-relaxed">
            تُحفظ جميع خططك وملاحظاتك وعداداتك محلياً داخل متصفح جهازك فقط، ولا يتم إرسالها إلى أي خادم خارجي إلا عند اختيارك مشاركة الإنجاز أو تصدير نسخة احتياطية بنفسك.
          </p>
          <p className="text-xs text-[#505246] leading-relaxed">
            يمكنك التبديل في أي وقت بين الحفظ الدائم والذاكرة العشوائية المؤقتة، أو حذف البيانات بالكامل من لوحة التحكم.
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="mt-1 h-8 px-3.5 rounded-lg bg-[#5b6b54] text-white text-xs font-semibold hover:bg-[#4a5844] transition-colors cursor-pointer"
          >
            الذهاب إلى لوحة التحكم
          </button>
        </section>
      </div>
    </div>
  );
}
