export const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const statusLabel = (status = '') =>
  status
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const statusTone = (status) => {
  switch (status) {
    case 'delivered':
      return 'badge bg-emerald-50 text-emerald-700';
    case 'cancelled':
    case 'rejected':
      return 'badge bg-red-50 text-red-700';
    case 'out_for_delivery':
    case 'ready':
      return 'badge bg-blue-50 text-blue-700';
    case 'preparing':
    case 'confirmed':
      return 'badge bg-amber-50 text-amber-700';
    case 'paid':
      return 'badge bg-emerald-50 text-emerald-700';
    case 'pending':
      return 'badge bg-amber-50 text-amber-700';
    case 'failed':
      return 'badge bg-red-50 text-red-700';
    default:
      return 'badge bg-maroon-50 text-maroon-800';
  }
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const addDaysISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
