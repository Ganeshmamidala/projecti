import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export default function BudgetModal({ isOpen, currentBudget, currencies, onClose, onSave }) {
  const [monthlyBudget, setMonthlyBudget] = useState('200');
  const [currency, setCurrency] = useState('USD');
  const [alertThresholdPercent, setAlertThresholdPercent] = useState('80');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !currentBudget) return;
    setError('');
    setMonthlyBudget(String(currentBudget.monthlyBudget ?? 200));
    setCurrency(currentBudget.currency || 'USD');
    setAlertThresholdPercent(String(currentBudget.alertThresholdPercent ?? 80));
  }, [isOpen, currentBudget]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const parsedBudget = Number(monthlyBudget);
    const parsedThreshold = Number(alertThresholdPercent);
    if (Number.isNaN(parsedBudget) || parsedBudget < 1) {
      setError('Monthly budget must be at least 1.');
      return;
    }
    if (Number.isNaN(parsedThreshold) || parsedThreshold < 10 || parsedThreshold > 100) {
      setError('Alert threshold must be between 10% and 100%.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        monthlyBudget: parsedBudget,
        currency,
        alertThresholdPercent: parsedThreshold,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update budget settings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="budget-modal-title">
      <div className="modal" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h2 id="budget-modal-title" className="modal-title">
            Budget Guardrail Settings
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-banner alert-error">{error}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="budget-limit">
                Monthly Budget Limit
              </label>
              <input
                id="budget-limit"
                className="input"
                type="number"
                step="1"
                min="1"
                required
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="budget-currency">
                Display Currency
              </label>
              <select
                id="budget-currency"
                className="select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {(currencies || ['USD', 'EUR', 'GBP', 'INR']).map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="budget-threshold">
                Warning Threshold (%)
              </label>
              <input
                id="budget-threshold"
                className="input"
                type="number"
                min="10"
                max="100"
                required
                value={alertThresholdPercent}
                onChange={(e) => setAlertThresholdPercent(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
