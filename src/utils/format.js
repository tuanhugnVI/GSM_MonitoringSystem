// Utility functions for formatting numbers, currency, multipliers, and percentages

export function formatVnd(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '0đ';
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + 'đ';
}

export function formatMultiplier(val) {
  if (val === undefined || val === null || isNaN(val)) return '1.0x';
  const num = Number(val);
  return num.toFixed(1) + 'x';
}

export function formatPercent(val, digits = 0) {
  if (val === undefined || val === null || isNaN(val)) return '0%';
  const num = Number(val);
  const percentage = num <= 1 && num > 0 ? num * 100 : num;
  return percentage.toFixed(digits) + '%';
}

export function formatTime(isoString) {
  if (!isoString) return '--:--';
  try {
    const date = new Date(isoString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  } catch {
    return '--:--';
  }
}
