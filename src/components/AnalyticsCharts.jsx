import { computeMonthlyTrend, groupItemsByCategory } from '../utils/functional.js';

export default function AnalyticsCharts({ items = [] }) {
  const categoryData = groupItemsByCategory(items).slice(0, 6);
  const monthlyData = computeMonthlyTrend(items, 6);

  const totalLost = items.filter((i) => i.item_type === 'lost').length;
  const totalFound = items.filter((i) => i.item_type === 'found').length;
  const totalRecovered = items.filter((i) => i.status === 'recovered').length;
  const totalCount = Math.max(items.length, 1);

  const recoveryRate = Math.round((totalRecovered / totalCount) * 100);
  const maxCategoryCount = Math.max(...categoryData.map((c) => c.count), 1);
  const maxMonthlyCount = Math.max(
    ...monthlyData.flatMap((m) => [m.lost, m.found, m.recovered]),
    1
  );

  // Donut circumference math (r=42 -> 2*pi*42 ≈ 263.89)
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const recoveredStroke = (recoveryRate / 100) * circumference;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Monthly Lost vs Found vs Recovered Bar Chart */}
      <div className="card-surface p-5 lg:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              6-Month Campus Activity Trend
            </h3>
            <p className="text-xs text-slate-500">
              Monthly lost, found, and recovered item reports
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Lost
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-campus-600" /> Found
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Recovered
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-3 pt-4">
          {monthlyData.map((month) => (
            <div key={month.key} className="flex flex-col items-center gap-2">
              <div className="flex h-36 w-full items-end justify-center gap-1 rounded-xl bg-slate-50/80 px-1.5 pb-2 pt-3">
                <div
                  title={`Lost: ${month.lost}`}
                  style={{ height: `${Math.max((month.lost / maxMonthlyCount) * 100, month.lost > 0 ? 12 : 4)}%` }}
                  className="w-2.5 rounded-t bg-rose-500 transition-all"
                />
                <div
                  title={`Found: ${month.found}`}
                  style={{ height: `${Math.max((month.found / maxMonthlyCount) * 100, month.found > 0 ? 12 : 4)}%` }}
                  className="w-2.5 rounded-t bg-campus-600 transition-all"
                />
                <div
                  title={`Recovered: ${month.recovered}`}
                  style={{ height: `${Math.max((month.recovered / maxMonthlyCount) * 100, month.recovered > 0 ? 12 : 4)}%` }}
                  className="w-2.5 rounded-t bg-emerald-500 transition-all"
                />
              </div>
              <span className="text-xs font-medium text-slate-600">{month.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recovery Rate Donut + Split */}
      <div className="card-surface flex flex-col justify-between p-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Campus Recovery Rate</h3>
          <p className="text-xs text-slate-500">Percentage of reports resolved &amp; returned</p>
        </div>

        <div className="my-4 flex items-center justify-center">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#2563eb"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${recoveredStroke} ${circumference}`}
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-2xl font-bold text-slate-900">{recoveryRate}%</p>
              <p className="text-[11px] font-medium text-slate-500">Recovered</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
          <div>
            <p className="text-base font-bold text-rose-600">{totalLost}</p>
            <p className="text-[11px] text-slate-500">Lost</p>
          </div>
          <div>
            <p className="text-base font-bold text-campus-600">{totalFound}</p>
            <p className="text-[11px] text-slate-500">Found</p>
          </div>
          <div>
            <p className="text-base font-bold text-emerald-600">{totalRecovered}</p>
            <p className="text-[11px] text-slate-500">Returned</p>
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="card-surface p-5 lg:col-span-3">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">Reports by Item Category</h3>
          <p className="text-xs text-slate-500">
            Computed using pure functional reduce() &amp; map() aggregations
          </p>
        </div>

        {categoryData.length === 0 ? (
          <p className="text-sm text-slate-500">No item category data yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryData.map((cat) => (
              <div key={cat.name} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">{cat.name}</span>
                  <span className="font-semibold text-campus-700">{cat.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-campus-600 transition-all duration-300"
                    style={{ width: `${Math.round((cat.count / maxCategoryCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
