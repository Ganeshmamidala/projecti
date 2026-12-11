export function formatMoney(amount, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function toDateInputValue(dateInput) {
  if (!dateInput) {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  }
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function getDaysUntil(dateInput) {
  const target = new Date(dateInput);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const targetUtc = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function getRenewalBadge(dateInput, status) {
  if (status !== 'active') {
    return { label: status === 'paused' ? 'Paused' : 'Cancelled', tone: 'neutral' };
  }
  const days = getDaysUntil(dateInput);
  if (days < 0) {
    return { label: `Overdue ${Math.abs(days)}d`, tone: 'danger' };
  }
  if (days === 0) {
    return { label: 'Due today', tone: 'danger' };
  }
  if (days <= 7) {
    return { label: `Due in ${days}d`, tone: 'warning' };
  }
  return { label: `In ${days}d`, tone: 'primary' };
}

export function exportSubscriptionsCsv(subscriptions) {
  const headers = [
    'Name',
    'Provider',
    'Category',
    'Amount',
    'Currency',
    'Billing Cycle',
    'Monthly Equivalent',
    'Next Renewal Date',
    'Status',
    'Auto Renew',
    'Notes',
  ];

  const escapeCsv = (value) => {
    const str = String(value ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = subscriptions.map((sub) => [
    sub.name,
    sub.provider,
    sub.category,
    sub.amount,
    sub.currency,
    sub.billingCycle,
    sub.monthlyEquivalent,
    toDateInputValue(sub.nextRenewalDate),
    sub.status,
    sub.autoRenew ? 'Yes' : 'No',
    sub.notes || '',
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `subsentry-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
