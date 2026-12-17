export const money = (n, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n || 0);
  } catch {
    return `${currency} ${(n || 0).toFixed(2)}`;
  }
};

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

export const daysFromNow = (d) => Math.ceil((new Date(d) - new Date()) / 86400000);

export const CURRENCIES = ['USD', 'LKR', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'SGD', 'AED'];
