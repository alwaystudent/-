import React from 'react';
import {
  Award,
  BookOpenCheck,
  CalendarCheck,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';

interface AboutViewProps {
  totalPlans: number;
  storageMode: 'local' | 'session';
  onOpenSettings: () => void;
}

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'خطة المصحف كاملاً والخطط المخصصة',
    desc: 'تبدأ الخطة الافتراضية بالمصحف كاملاً (604 صفحة) مع إمكانية إنشاء خطط متعددة حسب السور أو الأجزاء أو الصفحات أو الآيات.',
  },
  {
    icon: Layers,
    title: 'عرض المصحف والتلاوة الصوتية',
    desc: 'تصفح مصحف مجمع الملك فهد وموقع آية والنص التفاعلي بملء الشاشة، مع التلاوة بصوت الحصري المعلم وعلي الحذيفي والتحكم في السرعة والتكرار.',
  },
  {
    icon: BookOpenCheck,
    title: 'المتشابهات والاختبار الذاتي',
    desc: 'عرض الآيات المتشابهة بالخط القرآني مع إبراز مواضع الفروق ووضع الإخفاء للاختبار الذاتي وإضافة متشابهات خاصة.',
  },
  {
    icon: Award,
    title: 'ختم الأسبوعين والتقييم',
    desc: 'جدول مراجعة مكثف لمدى أسبوعين مع تجميع مواضع التردد تلقائياً ومولّد اختبار عشوائي لإتقان المحفوظ.',
  },
  {
    icon: SlidersHorizontal,
    title: 'لوحة تحكم شاملة',
    desc: 'تخصيص عدد التكرارات، المواعيد اليومية، مقدار كل يوم يدوياً، النسخ الاحتياطي، وتسمية الخطة باسم صاحبها.',
  },
  {
    icon: WifiOff,
    title: 'التثبيت والعمل دون إنترنت',
    desc: 'إمكانية تثبيت التطبيق مباشرة على الشاشة الرئيسية ومتابعة الخطة كاملة في أي وقت حتى دون اتصال بالإنترنت.',
  },
];

export function AboutView({
  totalPlans,
  storageMode,
  onOpenSettings,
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
      <section className="bg-gradient-to-l from-[#0d4234] via-[#124e3e] to-[#0a3428] app-frame-hero rounded-2xl p-6 sm:p-8 text-[#fcf7e8]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src="/icon.svg"
            alt={APP_INFO.name}
            className="w-20 h-20 rounded-2xl border-2 border-[#e3c378]/60 shadow-md shrink-0"
          />
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#fcf7e8]">
                {APP_INFO.fullName}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#c29124] text-[#11241d] text-xs font-bold tabular-nums">
                الإصدار {APP_INFO.version}
              </span>
            </div>
            <p className="text-sm text-[#dcebe2] leading-relaxed max-w-2xl">
              تطبيق تفاعلي مصمم لمساعدة حفاظ كتاب الله على تثبيت المحفوظ وإتقانه بأسلوب منهجي هادئ وواضح، يجمع بين التكرار المنظم والمراجعة القريبة والبعيدة وضبط المتشابهات اللفظية في مكان واحد.
            </p>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1c2420]">أبرز أقسام ومميزات التطبيق</h2>
          <span className="h-[1px] flex-1 bg-[#e3dac4]" aria-hidden="true" />
        </div>

        <div className="app-frame rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-px bg-[#efe8d8]">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-[#fffdf8] p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-lg bg-[#e7f0ea] text-[#0d4234] flex items-center justify-center">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-sm font-bold text-[#1c2420]">{feat.title}</h3>
                <p className="text-xs text-[#58635b] leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy & Storage + Version Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-[#fffdf8] app-frame rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#efe8d8]">
            <h2 className="text-sm font-bold text-[#1c2420]">بيانات الإصدار والتطبيق</h2>
          </div>
          <dl className="divide-y divide-[#efe8d8] text-xs">
            {details.map((item) => (
              <div
                key={item.label}
                className="px-5 py-3 flex items-center justify-between gap-4"
              >
                <dt className="text-[#58635b]">{item.label}</dt>
                <dd
                  className={`font-semibold text-[#1c2420] text-left ${
                    item.mono ? 'tabular-nums' : ''
                  }`}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-5 bg-[#fbf3df] app-frame-gold rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#78500c]">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <h2 className="text-sm font-bold">الخصوصية وحفظ البيانات</h2>
          </div>
          <p className="text-xs text-[#5b4822] leading-relaxed">
            تُحفظ جميع خططك وملاحظاتك وعداداتك محلياً داخل متصفح جهازك فقط، ولا يتم إرسالها إلى أي خادم خارجي إلا عند اختيارك مشاركة الإنجاز أو تصدير نسخة احتياطية بنفسك.
          </p>
          <p className="text-xs text-[#5b4822] leading-relaxed">
            يمكنك التبديل في أي وقت بين الحفظ الدائم والذاكرة العشوائية المؤقتة، أو حذف البيانات بالكامل من لوحة التحكم.
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="mt-1 h-9 px-4 rounded-lg bg-[#0d4234] text-white text-xs font-semibold hover:bg-[#093026] transition-colors cursor-pointer"
          >
            الذهاب إلى لوحة التحكم
          </button>
        </section>
      </div>
    </div>
  );
}
