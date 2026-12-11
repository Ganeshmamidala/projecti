import { PieChart, BellRing, Check } from 'lucide-react';
import { formatDate, formatMoney, getRenewalBadge } from '../utils/formatters';

export default function CategoryBreakdown({ summary, onQuickRenew, busyId }) {
  if (!summary) return null;
  const { categoryBreakdown = [], upcomingRenewals = [], budget } = summary;
  const currency = budget?.currency || 'USD';

  return (
    <section className="insights-grid" aria-label="Spend Insights">
      <div className="card panel-card">
        <h2 className="panel-title">
          <PieChart size={17} />
          Spend by Category (Monthly Equivalent)
        </h2>

        {categoryBreakdown.length === 0 ? (
          <p className="kpi-meta">No active subscriptions to categorize yet.</p>
        ) : (
          <div className="category-list">
            {categoryBreakdown.map((item) => (
              <div key={item.category} className="category-row">
                <div className="category-row-top">
                  <span>{item.category}</span>
                  <span className="mono">
                    {formatMoney(item.monthlySpend, currency)} ({item.sharePercent}%)
                  </span>
                </div>
                <div className="category-bar-track">
                  <div
                    className="category-bar-fill"
                    style={{ width: `${Math.min(100, item.sharePercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card panel-card">
        <h2 className="panel-title">
          <BellRing size={17} />
          Due Soon &amp; Overdue (Next 30 Days)
        </h2>

        {upcomingRenewals.length === 0 ? (
          <p className="kpi-meta">No active renewals scheduled in the next 30 days.</p>
        ) : (
          <div className="upcoming-list">
            {upcomingRenewals.map((item) => {
              const badge = getRenewalBadge(item.nextRenewalDate, 'active');
              const isBusy = busyId === item._id;
              return (
                <div key={item._id} className="upcoming-item">
                  <div>
                    <div className="upcoming-name">{item.name}</div>
                    <div className="upcoming-sub">
                      {formatDate(item.nextRenewalDate)} ·{' '}
                      <span className="mono">{formatMoney(item.amount, item.currency)}</span> (
                      {item.billingCycle})
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onQuickRenew(item._id)}
                      disabled={isBusy}
                      title="Mark this cycle renewed and advance next renewal date"
                    >
                      <Check size={14} />
                      Renewed
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
