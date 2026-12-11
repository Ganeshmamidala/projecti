import { useEffect, useState } from 'react';
import { X, CheckCircle2, ExternalLink } from 'lucide-react';
import { formatDate, formatMoney } from '../utils/formatters';

export default function RenewalHistoryDrawer({ detail, loading, onClose, onRenew }) {
  const [note, setNote] = useState('');
  const [renewing, setRenewing] = useState(false);

  useEffect(() => {
    setNote('');
  }, [detail?.subscription?._id]);

  if (!detail && !loading) return null;

  const sub = detail?.subscription;
  const history = detail?.renewalHistory || [];

  async function handleRenewSubmit(e) {
    e.preventDefault();
    if (!sub) return;
    setRenewing(true);
    try {
      await onRenew(sub._id, note.trim());
      setNote('');
    } finally {
      setRenewing(false);
    }
  }

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Subscription Details">
      <div className="drawer">
        <div className="modal-header">
          <h2 className="modal-title">{sub ? sub.name : 'Loading...'}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {loading || !sub ? (
            <p className="kpi-meta">Loading subscription details...</p>
          ) : (
            <>
              <div className="detail-grid">
                <div>
                  <div className="detail-label">Provider</div>
                  <div className="detail-value">{sub.provider}</div>
                </div>
                <div>
                  <div className="detail-label">Category</div>
                  <div className="detail-value">{sub.category}</div>
                </div>
                <div>
                  <div className="detail-label">Billing</div>
                  <div className="detail-value mono">
                    {formatMoney(sub.amount, sub.currency)} / {sub.billingCycle}
                  </div>
                </div>
                <div>
                  <div className="detail-label">Monthly / Yearly</div>
                  <div className="detail-value mono">
                    {formatMoney(sub.monthlyEquivalent, sub.currency)} /{' '}
                    {formatMoney(sub.yearlyEquivalent, sub.currency)}
                  </div>
                </div>
                <div>
                  <div className="detail-label">Next Renewal</div>
                  <div className="detail-value">{formatDate(sub.nextRenewalDate)}</div>
                </div>
                <div>
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    {sub.status} · {sub.autoRenew ? 'Auto-renew' : 'Manual'}
                  </div>
                </div>
              </div>

              {sub.websiteUrl && (
                <a
                  href={sub.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ alignSelf: 'flex-start', textDecoration: 'none' }}
                >
                  <ExternalLink size={14} />
                  Open Billing Portal
                </a>
              )}

              {sub.notes && (
                <div>
                  <div className="detail-label" style={{ marginBottom: 4 }}>
                    Notes
                  </div>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    {sub.notes}
                  </p>
                </div>
              )}

              {sub.status === 'active' && (
                <form
                  onSubmit={handleRenewSubmit}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: 14,
                    background: 'var(--bg)',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="form-label">Record Renewal Payment</div>
                  <input
                    className="input"
                    placeholder="Optional note (e.g. Invoice #4021)"
                    maxLength={250}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={renewing}>
                    <CheckCircle2 size={14} />
                    {renewing ? 'Recording...' : 'Mark Renewed & Advance Cycle'}
                  </button>
                </form>
              )}

              <div>
                <div className="detail-label" style={{ marginBottom: 8 }}>
                  Renewal Audit History ({history.length})
                </div>
                {history.length === 0 ? (
                  <p className="kpi-meta">No renewals recorded yet for this subscription.</p>
                ) : (
                  <div className="upcoming-list">
                    {history.map((log) => (
                      <div key={log._id} className="upcoming-item" style={{ alignItems: 'flex-start' }}>
                        <div>
                          <div className="upcoming-name mono">
                            {formatMoney(log.amount, log.currency)} ({log.billingCycle})
                          </div>
                          <div className="upcoming-sub">
                            {formatDate(log.previousRenewalDate)} → {formatDate(log.newRenewalDate)}
                          </div>
                          {log.note && (
                            <div className="upcoming-sub" style={{ marginTop: 2 }}>
                              {log.note}
                            </div>
                          )}
                        </div>
                        <span className="upcoming-sub">{formatDate(log.renewedAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
