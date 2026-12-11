import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { exportSubscriptionsCsv } from './utils/formatters';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import BudgetBanner from './components/BudgetBanner';
import CategoryBreakdown from './components/CategoryBreakdown';
import FilterBar from './components/FilterBar';
import SubscriptionList from './components/SubscriptionList';
import SubscriptionModal from './components/SubscriptionModal';
import BudgetModal from './components/BudgetModal';
import RenewalHistoryDrawer from './components/RenewalHistoryDrawer';

const INITIAL_FILTERS = {
  search: '',
  category: 'all',
  status: 'all',
  billingCycle: 'all',
  sortBy: 'nextRenewalDate',
  order: 'asc',
};

export default function App() {
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [toast, setToast] = useState('');

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);

  const notify = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? '' : current));
    }, 3500);
  }, []);

  const loadMeta = useCallback(async () => {
    const data = await api.getMeta();
    setMeta(data);
  }, []);

  const refreshData = useCallback(async (activeFilters) => {
    setLoading(true);
    setErrorBanner('');
    try {
      const [summaryData, listData] = await Promise.all([
        api.getSummary(),
        api.listSubscriptions(activeFilters),
      ]);
      setSummary(summaryData);
      setSubscriptions(listData);
    } catch (err) {
      setErrorBanner(err.message || 'Unable to connect to SubSentry API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeta().catch(() => {});
  }, [loadMeta]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      refreshData(filters);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [filters, refreshData]);

  function handleFilterChange(key, value) {
    if (key === 'sort') {
      setFilters((prev) => ({ ...prev, sortBy: value.sortBy, order: value.order }));
      return;
    }
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveSubscription(payload, existingId) {
    if (existingId) {
      await api.updateSubscription(existingId, payload);
      notify(`Updated "${payload.name}"`);
    } else {
      await api.createSubscription(payload);
      notify(`Added "${payload.name}"`);
    }
    await refreshData(filters);
  }

  async function handleOpenDetail(id) {
    setDetailLoading(true);
    setSelectedDetail(null);
    try {
      const detail = await api.getSubscriptionDetail(id);
      setSelectedDetail(detail);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleRenew(id, note = '') {
    setBusyId(id);
    setErrorBanner('');
    try {
      await api.renewSubscription(id, note);
      notify('Renewal logged and next billing date updated');
      await refreshData(filters);
      if (selectedDetail?.subscription?._id === id) {
        const refreshed = await api.getSubscriptionDetail(id);
        setSelectedDetail(refreshed);
      }
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleTogglePause(id, nextStatus) {
    setBusyId(id);
    setErrorBanner('');
    try {
      await api.updateStatus(id, nextStatus);
      notify(`Subscription marked as ${nextStatus}`);
      await refreshData(filters);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setErrorBanner('');
    try {
      await api.deleteSubscription(id);
      notify('Subscription deleted');
      if (selectedDetail?.subscription?._id === id) {
        setSelectedDetail(null);
      }
      await refreshData(filters);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveBudget(payload) {
    await api.updateBudget(payload);
    notify('Monthly budget guardrail updated');
    await refreshData(filters);
  }

  return (
    <div className="app-shell">
      <Header
        onAddClick={() => {
          setEditingSub(null);
          setSubModalOpen(true);
        }}
        onBudgetClick={() => setBudgetModalOpen(true)}
        onExportClick={() => exportSubscriptionsCsv(subscriptions)}
        canExport={subscriptions.length > 0}
      />

      <main className="container main-content">
        {errorBanner && (
          <div className="alert-banner alert-error" role="alert">
            <span>{errorBanner}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setErrorBanner('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {toast && (
          <div className="alert-banner alert-success" role="status">
            <span>{toast}</span>
          </div>
        )}

        <SummaryCards summary={summary} />

        <BudgetBanner summary={summary} onEditBudget={() => setBudgetModalOpen(true)} />

        <CategoryBreakdown summary={summary} onQuickRenew={handleRenew} busyId={busyId} />

        <FilterBar
          filters={filters}
          meta={meta}
          onChange={handleFilterChange}
          onReset={() => setFilters(INITIAL_FILTERS)}
        />

        <SubscriptionList
          subscriptions={subscriptions}
          loading={loading}
          busyId={busyId}
          onEdit={(sub) => {
            setEditingSub(sub);
            setSubModalOpen(true);
          }}
          onSelectDetail={handleOpenDetail}
          onRenew={handleRenew}
          onTogglePause={handleTogglePause}
          onDelete={handleDelete}
          onAddFirst={() => {
            setEditingSub(null);
            setSubModalOpen(true);
          }}
        />
      </main>

      <SubscriptionModal
        isOpen={subModalOpen}
        initialData={editingSub}
        meta={meta}
        onClose={() => setSubModalOpen(false)}
        onSubmit={handleSaveSubscription}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        currentBudget={summary?.budget}
        currencies={meta?.currencies}
        onClose={() => setBudgetModalOpen(false)}
        onSave={handleSaveBudget}
      />

      <RenewalHistoryDrawer
        detail={selectedDetail}
        loading={detailLoading}
        onClose={() => setSelectedDetail(null)}
        onRenew={handleRenew}
      />
    </div>
  );
}
