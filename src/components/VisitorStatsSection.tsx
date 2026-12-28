import React, { useCallback, useEffect, useState } from 'react';
import {
  Globe2,
  Loader2,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';
import {
  fetchVisitorStats,
  recordUniqueVisitorOnce,
  VisitorStatsSnapshot,
} from '../utils/visitorStats';

export function VisitorStatsSection() {
  const [stats, setStats] = useState<VisitorStatsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      await recordUniqueVisitorOnce();
      const data = await fetchVisitorStats();
      setStats(data);
    } catch {
      setError('تعذر جلب إحصائيات الزوار حالياً. تحقق من الاتصال بالإنترنت وحاول مجدداً.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadStats(false);
  }, [loadStats]);

  const total = stats?.totalUnique ?? 0;
  const maxCountry = stats?.countries[0]?.count ?? 1;
  const maxDevice = stats?.devices[0]?.count ?? 1;

  const formatPct = (count: number) => {
    if (total <= 0) return '0%';
    const pct = (count / total) * 100;
    return pct < 1 && pct > 0 ? '<1%' : `${Math.round(pct)}%`;
  };

  const formattedUpdated = stats?.updatedAt
    ? new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(stats.updatedAt))
    : null;

  return (
    <div className="space-y-4">
      {/* Header & KPI Cards */}
      <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#e8e5da]">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-[#5b6b54] shrink-0" />
            <h2 className="text-sm font-bold text-[#30332b] truncate">
              إحصائيات الزوار الفريدين
            </h2>
          </div>

          <button
            type="button"
            disabled={loading || refreshing}
            onClick={() => void loadStats(true)}
            className="h-8 px-2.5 rounded-lg bg-[#ebe7dd] border border-[#d2cdbd] text-[#5b6b54] text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#e0dcd0] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>

        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#5c5b4f]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5b6b54]" />
            <span>جارٍ تحميل إحصائيات الزوار...</span>
          </div>
        ) : error ? (
          <div className="rounded-xl bg-[#fbf1f1] border border-[#e7c5c5] p-3.5 text-xs text-[#9c2f2f] flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadStats(true)}
              className="h-7 px-3 rounded-md bg-[#9c2f2f] text-white text-[11px] font-semibold cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#f8f6f0] border border-[#e5e2d6] p-3 text-center space-y-1">
                <p className="text-[11px] text-[#5c5b4f]">إجمالي الزوار</p>
                <p className="text-xl sm:text-2xl font-bold text-[#5b6b54] tabular-nums">
                  {total}
                </p>
              </div>
              <div className="rounded-xl bg-[#f8f6f0] border border-[#e5e2d6] p-3 text-center space-y-1">
                <p className="text-[11px] text-[#5c5b4f]">عدد الدول</p>
                <p className="text-xl sm:text-2xl font-bold text-[#7a6544] tabular-nums">
                  {stats?.countries.length ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#f8f6f0] border border-[#e5e2d6] p-3 text-center space-y-1">
                <p className="text-[11px] text-[#5c5b4f]">أنواع الأجهزة</p>
                <p className="text-xl sm:text-2xl font-bold text-[#3f5d6b] tabular-nums">
                  {stats?.devices.length ?? 0}
                </p>
              </div>
            </div>

            {formattedUpdated && (
              <p className="text-[11px] text-[#6d6a5d] tabular-nums">
                آخر تسجيل لزائر جديد: {formattedUpdated}
              </p>
            )}
          </div>
        )}
      </section>

      {!loading && !error && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Breakdown by Country */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e8e5da]">
              <h3 className="text-sm font-bold text-[#30332b] inline-flex items-center gap-1.5">
                <Globe2 className="w-4 h-4 text-[#5b6b54]" />
                <span>الزوار حسب الدول</span>
              </h3>
              <span className="text-[11px] text-[#6a685b] tabular-nums">
                {stats.countries.length} دولة
              </span>
            </div>

            {stats.countries.length === 0 ? (
              <p className="text-xs text-[#6a685b] py-4 text-center">
                لا توجد زيارات مسجلة بعد.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {stats.countries.map((item) => {
                  const barPct = Math.max(4, Math.round((item.count / maxCountry) * 100));
                  return (
                    <li key={item.code} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 min-w-0 font-semibold text-[#30332b]">
                          <span className="text-base leading-none shrink-0" aria-hidden="true">
                            {item.flag}
                          </span>
                          <span className="truncate">{item.nameAr}</span>
                          {item.code !== 'UN' && (
                            <span className="text-[10px] text-[#787568] font-medium shrink-0">
                              {item.code}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="font-bold text-[#5b6b54]">{item.count}</span>
                          <span className="text-[11px] text-[#6a685b] w-9 text-left">
                            {formatPct(item.count)}
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#e8e4d8] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-[#5b6b54] to-[#a88c62] transition-all duration-300"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Breakdown by Device */}
          <section className="bg-[#fffdf8] app-frame rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e8e5da]">
              <h3 className="text-sm font-bold text-[#30332b] inline-flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#3f5d6b]" />
                <span>الزوار حسب الأجهزة</span>
              </h3>
              <span className="text-[11px] text-[#6a685b] tabular-nums">
                {total} زائر
              </span>
            </div>

            {/* Category quick summary */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-[#f8f6f0] border border-[#e5e2d6] p-2.5 flex items-center gap-2">
                <Smartphone className="w-3.5 h-3.5 text-[#5b6b54] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-[#5c5b4f] truncate">هواتف</p>
                  <p className="text-sm font-bold text-[#30332b] tabular-nums leading-tight">
                    {stats.categories.mobile}
                  </p>
                </div>
              </div>
              <div className="rounded-lg bg-[#f8f6f0] border border-[#e5e2d6] p-2.5 flex items-center gap-2">
                <Tablet className="w-3.5 h-3.5 text-[#7a6544] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-[#5c5b4f] truncate">لوحية</p>
                  <p className="text-sm font-bold text-[#30332b] tabular-nums leading-tight">
                    {stats.categories.tablet}
                  </p>
                </div>
              </div>
              <div className="rounded-lg bg-[#f8f6f0] border border-[#e5e2d6] p-2.5 flex items-center gap-2">
                <Monitor className="w-3.5 h-3.5 text-[#3f5d6b] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-[#5c5b4f] truncate">حواسيب</p>
                  <p className="text-sm font-bold text-[#30332b] tabular-nums leading-tight">
                    {stats.categories.desktop}
                  </p>
                </div>
              </div>
            </div>

            {stats.devices.length === 0 ? (
              <p className="text-xs text-[#6a685b] py-4 text-center">
                لا توجد أجهزة مسجلة بعد.
              </p>
            ) : (
              <ul className="space-y-2.5 pt-1">
                {stats.devices.map((item) => {
                  const barPct = Math.max(4, Math.round((item.count / maxDevice) * 100));
                  const Icon =
                    item.categoryKey === 'mobile'
                      ? Smartphone
                      : item.categoryKey === 'tablet'
                        ? Tablet
                        : Monitor;
                  return (
                    <li key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 min-w-0 font-semibold text-[#30332b]">
                          <Icon className="w-3.5 h-3.5 text-[#5b6b54] shrink-0" />
                          <span className="truncate">{item.labelAr}</span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="font-bold text-[#3f5d6b]">{item.count}</span>
                          <span className="text-[11px] text-[#6a685b] w-9 text-left">
                            {formatPct(item.count)}
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#e8e4d8] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-[#3f5d6b] to-[#8da2ab] transition-all duration-300"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Privacy & Deduplication Note */}
      <div className="rounded-xl bg-[#f5f2eb] border border-[#ddd8cb] p-3.5 flex items-start gap-2.5 text-xs text-[#5c5b4f] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#5b6b54] shrink-0 mt-0.5" />
        <p>
          يُحتسب كل زائر مرة واحدة فقط باستخدام معرّف مُشفَّر أحادي الاتجاه يُولَّد من خصائص الجهاز والشبكة دون حفظ عنوان IP أو أي بيانات شخصية، ويبقى محفوظاً في السحابة بحيث لا يتكرر عدّ الزائر نفسه عند حذف التطبيق وإعادة تثبيته على نفس الجهاز والشبكة.
        </p>
      </div>
    </div>
  );
}
