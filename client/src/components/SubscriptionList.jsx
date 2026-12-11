import { useState } from 'react';
import {
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Pencil,
  Trash2,
  History,
  ExternalLink,
} from 'lucide-react';
import { formatDate, formatMoney, getRenewalBadge } from '../utils/formatters';

export default function SubscriptionList({
  subscriptions,
  loading,
  busyId,
  onEdit,
  onSelectDetail,
  onRenew,
  onTogglePause,
  onDelete,
  onAddFirst,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  if (loading && subscriptions.length === 0) {
    return (
      <section className="card empty-state">
        <p>Loading subscriptions from MongoDB...</p>
      </section>
    );
  }

  if (subscriptions.length === 0) {
    return (
      <section className="card empty-state">
        <p style={{ marginBottom: 12 }}>
          No subscriptions match your current filters.
        </p>
        <button type="button" className="btn btn-primary" onClick={onAddFirst}>
          Add Subscription
        </button>
      </section>
    );
  }

  return (
    <section className="card" aria-label="Subscriptions Table">
      <div className="table-wrap">
        <table className="sub-table">
          <thead>
            <tr>
              <th>Service</th>
              <th>Category</th>
              <th>Billing</th>
              <th>Monthly Eq.</th>
              <th>Next Renewal</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map((sub) => {
              const renewalBadge = getRenewalBadge(sub.nextRenewalDate, sub.status);
              const isBusy = busyId === sub._id;
              const isConfirmingDelete = confirmDeleteId === sub._id;

              return (
                <tr key={sub._id}>
                  <td>
                    <div className="sub-name-cell">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          className="sub-name-link"
                          onClick={() => onSelectDetail(sub._id)}
                        >
                          {sub.name}
                        </button>
                        {sub.websiteUrl && (
                          <a
                            href={sub.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${sub.name} billing page`}
                            style={{ color: 'var(--text-subtle)', display: 'inline-flex' }}
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                      <span className="sub-provider">{sub.provider}</span>
                    </div>
                  </td>

                  <td>
                    <span className="badge badge-neutral">{sub.category}</span>
                  </td>

                  <td>
                    <span className="mono">{formatMoney(sub.amount, sub.currency)}</span>
                    <div className="sub-provider">
                      per {sub.billingCycle.replace('ly', '')}
                    </div>
                  </td>

                  <td className="mono">
                    {formatMoney(sub.monthlyEquivalent, sub.currency)}/mo
                  </td>

                  <td>
                    <div>{formatDate(sub.nextRenewalDate)}</div>
                    <span className={`badge badge-${renewalBadge.tone}`} style={{ marginTop: 4 }}>
                      {renewalBadge.label}
                    </span>
                  </td>

                  <td>
                    <span className={`badge badge-${sub.status}`}>
                      {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                    </span>
                  </td>

                  <td>
                    <div className="row-actions">
                      {sub.status === 'active' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onRenew(sub._id)}
                          disabled={isBusy}
                          title="Mark renewed & advance cycle"
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      )}

                      {sub.status !== 'cancelled' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            onTogglePause(sub._id, sub.status === 'active' ? 'paused' : 'active')
                          }
                          disabled={isBusy}
                          title={sub.status === 'active' ? 'Pause subscription' : 'Resume subscription'}
                        >
                          {sub.status === 'active' ? (
                            <PauseCircle size={15} />
                          ) : (
                            <PlayCircle size={15} />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onSelectDetail(sub._id)}
                        title="View details & renewal history"
                      >
                        <History size={15} />
                      </button>

                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEdit(sub)}
                        disabled={isBusy}
                        title="Edit subscription"
                      >
                        <Pencil size={15} />
                      </button>

                      {isConfirmingDelete ? (
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDelete(sub._id);
                          }}
                          disabled={isBusy}
                        >
                          Confirm?
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => setConfirmDeleteId(sub._id)}
                          disabled={isBusy}
                          title="Delete subscription"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
