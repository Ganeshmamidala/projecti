import { CreditCard, CalendarClock, TrendingUp, Layers } from 'lucide-react';
import { formatMoney } from '../utils/formatters';

export default function SummaryCards({ summary }) {
  if (!summary) return null;
  const { totals, budget } = summary;
  const currency = budget?.currency || 'USD';

  return (
    <section className="kpi-grid" aria-label="Subscription Spend Summary">
      <div className="card kpi-card">
        <div className="kpi-top">
          <span>Active Monthly Spend</span>
          <CreditCard size={16} />
        </div>
        <div className="kpi-value mono">{formatMoney(totals.activeMonthlySpend, currency)}</div>
        <div className="kpi-meta">
          {totals.pausedMonthlySpend > 0
            ? `${formatMoney(totals.pausedMonthlySpend, currency)}/mo currently paused`
            : 'Normalized across all active cycles'}
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-top">
          <span>Projected Annual</span>
          <TrendingUp size={16} />
        </div>
        <div className="kpi-value mono">{formatMoney(totals.projectedAnnualSpend, currency)}</div>
        <div className="kpi-meta">Based on {totals.activeCount} active subscriptions</div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-top">
          <span>Upcoming Renewals</span>
          <CalendarClock size={16} />
        </div>
        <div className="kpi-value mono">{totals.dueWithin7DaysCount} due in 7d</div>
        <div className="kpi-meta">
          {totals.overdueCount > 0 ? (
            <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
              {totals.overdueCount} overdue need review
            </span>
          ) : (
            `${totals.dueWithin30DaysCount} due within 30 days`
          )}
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-top">
          <span>Tracked Plans</span>
          <Layers size={16} />
        </div>
        <div className="kpi-value mono">{totals.totalSubscriptions}</div>
        <div className="kpi-meta">
          {totals.activeCount} active · {totals.pausedCount} paused · {totals.cancelledCount}{' '}
          cancelled
        </div>
      </div>
    </section>
  );
}
