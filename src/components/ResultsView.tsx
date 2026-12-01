import { BarChart3 } from 'lucide-react';
import type { PublicStatsResponse } from '../types/portal';

interface ResultsViewProps {
  stats: PublicStatsResponse | null;
  loading: boolean;
  onStartSurvey: () => void;
}

export function ResultsView({
  stats,
  loading,
  onStartSurvey,
}: ResultsViewProps) {
  return (
    <section className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
          نتائج الجودة
        </h1>
        <p className="mt-1.5 text-sm text-[#546374] sm:text-base">
          مؤشرات عامة مجمّعة ومحسوبة مباشرة من الاستبيانات المسجلة في البوابة.
        </p>
      </div>

      {/* KPI Row */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 text-center shadow-[0_2px_10px_rgba(15,42,74,0.04)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0F2A4A]">
            {loading ? '—' : stats?.totalSurveys ?? 0}
          </div>
          <div className="mt-1 text-sm text-[#546374]">إجمالي الاستبيانات</div>
        </div>
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 text-center shadow-[0_2px_10px_rgba(15,42,74,0.04)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0E7C7E]">
            {loading
              ? '—'
              : stats?.overallSatisfaction !== null &&
                  stats?.overallSatisfaction !== undefined
                ? `${stats.overallSatisfaction}%`
                : '--%'}
          </div>
          <div className="mt-1 text-sm text-[#546374]">نسبة الرضا العام</div>
        </div>
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 text-center shadow-[0_2px_10px_rgba(15,42,74,0.04)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0F2A4A]">
            {loading
              ? '—'
              : `${stats?.resolvedConcerns ?? 0} / ${stats?.totalConcerns ?? 0}`}
          </div>
          <div className="mt-1 text-sm text-[#546374]">الانشغالات المعالجة</div>
        </div>
      </div>

      {/* Breakdown Bars */}
      <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_10px_rgba(15,42,74,0.04)] sm:p-8">
        <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
          مستوى الرضا حسب محور الاستبيان
        </h2>

        {loading ? (
          <div className="mt-6 space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-8 animate-pulse rounded-lg bg-[#EEF2F8]"
              />
            ))}
          </div>
        ) : stats && stats.breakdown.length > 0 ? (
          <div className="mt-6 space-y-4">
            {stats.breakdown.map((row) => (
              <div
                key={row.type}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="w-full shrink-0 text-sm font-medium text-[#1B2733] sm:w-56">
                  {row.type}{' '}
                  <span className="font-mono text-xs tabular-nums text-[#546374]">
                    ({row.count})
                  </span>
                </div>
                <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#E9EEF5]">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#0E7C7E] to-[#C49124] transition-all duration-500"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
                <div className="w-12 text-end font-mono text-sm font-bold tabular-nums text-[#0F2A4A]">
                  {row.percent}%
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-[#DDE4EE] py-12 text-center">
            <BarChart3 className="h-9 w-9 text-[#94A3B8]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#546374]">
              لا توجد استبيانات مسجلة بعد لعرض المؤشرات.
            </p>
            <button
              type="button"
              onClick={onStartSurvey}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-[#0E7C7E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B6668]"
            >
              المشاركة في أول استبيان
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
