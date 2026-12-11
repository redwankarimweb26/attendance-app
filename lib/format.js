export const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('bn-BD', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' }) : '—';

export const fmtDate = (day) =>
  day ? new Date(day + 'T00:00:00').toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export function ago(iso, now = Date.now()) {
  if (!iso) return '—';
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'এইমাত্র';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m.toLocaleString('bn-BD')} মিনিট আগে`;
  return `${Math.floor(m / 60).toLocaleString('bn-BD')} ঘণ্টা আগে`;
}
