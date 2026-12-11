import { ShieldCheck, Plus, Download, SlidersHorizontal } from 'lucide-react';

export default function Header({ onAddClick, onBudgetClick, onExportClick, canExport }) {
  return (
    <header className="app-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 className="brand-title">SubSentry</h1>
            <p className="brand-subtitle">Recurring Spend &amp; Renewal Tracker</p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onExportClick}
            disabled={!canExport}
            title="Export filtered subscriptions to CSV"
          >
            <Download size={16} />
            Export CSV
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBudgetClick}>
            <SlidersHorizontal size={16} />
            Budget
          </button>
          <button type="button" className="btn btn-primary" onClick={onAddClick}>
            <Plus size={16} />
            Add Subscription
          </button>
        </div>
      </div>
    </header>
  );
}
