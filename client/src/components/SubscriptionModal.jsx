import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { toDateInputValue } from '../utils/formatters';

const DEFAULT_FORM = {
  name: '',
  provider: '',
  category: 'Cloud & Dev',
  amount: '',
  currency: 'USD',
  billingCycle: 'monthly',
  nextRenewalDate: toDateInputValue(),
  status: 'active',
  reminderDays: 7,
  autoRenew: true,
  websiteUrl: '',
  notes: '',
};

export default function SubscriptionModal({ isOpen, initialData, meta, onClose, onSubmit }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        name: initialData.name || '',
        provider: initialData.provider || '',
        category: initialData.category || 'Other',
        amount: String(initialData.amount ?? ''),
        currency: initialData.currency || 'USD',
        billingCycle: initialData.billingCycle || 'monthly',
        nextRenewalDate: toDateInputValue(initialData.nextRenewalDate),
        status: initialData.status || 'active',
        reminderDays: initialData.reminderDays ?? 7,
        autoRenew: Boolean(initialData.autoRenew),
        websiteUrl: initialData.websiteUrl || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({ ...DEFAULT_FORM, nextRenewalDate: toDateInputValue() });
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialData?._id);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(form.amount);
    if (!form.name.trim() || !form.provider.trim()) {
      setError('Service name and provider are required.');
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          name: form.name.trim(),
          provider: form.provider.trim(),
          category: form.category,
          amount: parsedAmount,
          currency: form.currency,
          billingCycle: form.billingCycle,
          nextRenewalDate: new Date(`${form.nextRenewalDate}T00:00:00.000Z`).toISOString(),
          status: form.status,
          reminderDays: Number(form.reminderDays) || 0,
          autoRenew: form.autoRenew,
          websiteUrl: form.websiteUrl.trim(),
          notes: form.notes.trim(),
        },
        initialData?._id
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save subscription');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="sub-modal-title">
      <div className="modal">
        <div className="modal-header">
          <h2 id="sub-modal-title" className="modal-title">
            {isEditing ? 'Edit Subscription' : 'Add Subscription'}
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-banner alert-error">{error}</div>}

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="sub-name">
                  Service Name *
                </label>
                <input
                  id="sub-name"
                  className="input"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. GitHub Copilot"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-provider">
                  Provider / Vendor *
                </label>
                <input
                  id="sub-provider"
                  className="input"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. GitHub"
                  value={form.provider}
                  onChange={(e) => updateField('provider', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-category">
                  Category
                </label>
                <select
                  id="sub-category"
                  className="select"
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                >
                  {(meta?.categories || []).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-cycle">
                  Billing Cycle
                </label>
                <select
                  id="sub-cycle"
                  className="select"
                  value={form.billingCycle}
                  onChange={(e) => updateField('billingCycle', e.target.value)}
                >
                  {(meta?.billingCycles || []).map((cycle) => (
                    <option key={cycle} value={cycle}>
                      {cycle.charAt(0).toUpperCase() + cycle.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-amount">
                  Amount *
                </label>
                <input
                  id="sub-amount"
                  className="input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="10.00"
                  value={form.amount}
                  onChange={(e) => updateField('amount', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-currency">
                  Currency
                </label>
                <select
                  id="sub-currency"
                  className="select"
                  value={form.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                >
                  {(meta?.currencies || ['USD', 'EUR', 'GBP', 'INR']).map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-date">
                  Next Renewal Date *
                </label>
                <input
                  id="sub-date"
                  className="input"
                  type="date"
                  required
                  value={form.nextRenewalDate}
                  onChange={(e) => updateField('nextRenewalDate', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-status">
                  Status
                </label>
                <select
                  id="sub-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  {(meta?.statuses || ['active', 'paused', 'cancelled']).map((st) => (
                    <option key={st} value={st}>
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-reminder">
                  Remind Days Before
                </label>
                <input
                  id="sub-reminder"
                  className="input"
                  type="number"
                  min="0"
                  max="90"
                  value={form.reminderDays}
                  onChange={(e) => updateField('reminderDays', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sub-url">
                  Billing Portal URL
                </label>
                <input
                  id="sub-url"
                  className="input"
                  type="url"
                  placeholder="https://..."
                  value={form.websiteUrl}
                  onChange={(e) => updateField('websiteUrl', e.target.value)}
                />
              </div>

              <div className="form-field form-field-full">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.autoRenew}
                    onChange={(e) => updateField('autoRenew', e.target.checked)}
                  />
                  Auto-renew enabled on card/account
                </label>
              </div>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="sub-notes">
                  Notes
                </label>
                <textarea
                  id="sub-notes"
                  className="textarea"
                  rows={2}
                  maxLength={500}
                  placeholder="Plan tier, seat count, or cancellation reminder..."
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
