import { Search, X } from 'lucide-react';

export default function FilterBar({ filters, meta, onChange, onReset }) {
  const hasActiveFilter =
    filters.search ||
    filters.category !== 'all' ||
    filters.status !== 'all' ||
    filters.billingCycle !== 'all';

  return (
    <section className="card filter-bar" aria-label="Filter Subscriptions">
      <div className="search-box">
        <Search size={16} className="search-icon" />
        <input
          type="search"
          className="input"
          placeholder="Search name, provider, or notes..."
          value={filters.search}
          onChange={(e) => onChange('search', e.target.value)}
          aria-label="Search subscriptions"
        />
      </div>

      <select
        className="select filter-select"
        value={filters.category}
        onChange={(e) => onChange('category', e.target.value)}
        aria-label="Filter by category"
      >
        <option value="all">All Categories</option>
        {(meta?.categories || []).map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <select
        className="select filter-select"
        value={filters.status}
        onChange={(e) => onChange('status', e.target.value)}
        aria-label="Filter by status"
      >
        <option value="all">All Statuses</option>
        {(meta?.statuses || []).map((status) => (
          <option key={status} value={status}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </option>
        ))}
      </select>

      <select
        className="select filter-select"
        value={filters.billingCycle}
        onChange={(e) => onChange('billingCycle', e.target.value)}
        aria-label="Filter by billing cycle"
      >
        <option value="all">All Cycles</option>
        {(meta?.billingCycles || []).map((cycle) => (
          <option key={cycle} value={cycle}>
            {cycle.charAt(0).toUpperCase() + cycle.slice(1)}
          </option>
        ))}
      </select>

      <select
        className="select filter-select"
        value={`${filters.sortBy}:${filters.order}`}
        onChange={(e) => {
          const [sortBy, order] = e.target.value.split(':');
          onChange('sort', { sortBy, order });
        }}
        aria-label="Sort subscriptions"
      >
        <option value="nextRenewalDate:asc">Renewal: Soonest</option>
        <option value="nextRenewalDate:desc">Renewal: Latest</option>
        <option value="monthlyEquivalent:desc">Monthly Cost: High → Low</option>
        <option value="monthlyEquivalent:asc">Monthly Cost: Low → High</option>
        <option value="name:asc">Name: A → Z</option>
      </select>

      {hasActiveFilter && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          <X size={14} />
          Clear
        </button>
      )}
    </section>
  );
}
