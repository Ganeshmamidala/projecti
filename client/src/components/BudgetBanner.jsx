import { AlertTriangle, CheckCircle2, Settings2 } from 'lucide-react';
import { formatMoney } from '../utils/formatters';

export default function BudgetBanner({ summary, onEditBudget }) {
  if (!summary?.budget) return null;

  const { totals, budget } = summary;
  const clampedPercent = Math.min(100, Math.max(0, budget.utilizationPercent));

  const statusMeta =
    budget.status === 'over'
      ? {
          badgeClass: 'badge badge-danger',
          progressClass: 'progress-fill progress-over',
          label: 'Over Budget',
          icon: <AlertTriangle size={14} />,
        }
      : budget.status === 'warning'
        ? {
            badgeClass: 'badge badge-warning',
            progressClass: 'progress-fill progress-warning',
            label: `Near Limit (≥${budget.alertThresholdPercent}%)`,
            icon: <AlertTriangle size={14} />,
          }
        : {
            badgeClass: 'badge badge-active',
            progressClass: 'progress-fill progress-healthy',
            label: 'Within Budget',
            icon: <CheckCircle2 size={14} />,
          };

  return (
    <section className="card budget-card" aria-label="Monthly Budget Guardrail">
      <div className="budget-header">
        <div className="budget-title-group">
          <h2 className="budget-title">Monthly Budget Guardrail</h2>
          <span className={statusMeta.badgeClass}>
            {statusMeta.icon}
            {statusMeta.label}
          </span>
        </div>

        <button type="button" className="btn btn-ghost btn-sm" onClick={onEditBudget}>
          <Settings2 size={14} />
          Adjust Limit
        </button>
      </div>

      <div className="progress-track" role="progressbar" aria-valuenow={clampedPercent} aria-valuemin={0} aria-valuemax={100}>
        <div className={statusMeta.progressClass} style={{ width: `${clampedPercent}%` }} />
      </div>

      <div className="budget-footer">
        <span>
          <strong>{formatMoney(totals.activeMonthlySpend, budget.currency)}</strong> spent of{' '}
          <strong>{formatMoney(budget.monthlyBudget, budget.currency)}</strong> monthly limit (
          {budget.utilizationPercent}%)
        </span>
        <span>
          {budget.remainingBudget >= 0
            ? `${formatMoney(budget.remainingBudget, budget.currency)} remaining`
            : `${formatMoney(Math.abs(budget.remainingBudget), budget.currency)} over limit`}
        </span>
      </div>
    </section>
  );
}
