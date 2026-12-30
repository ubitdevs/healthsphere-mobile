/**
 * Clinical & UI formatting utilities — prevents raw floats, raw ISO dates,
 * raw snake_case enums, and broken "Prof. Dr." initials from leaking into UI.
 */

export function formatNumber(val: unknown, maxDecimals = 1, fallback = '--'): string {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(maxDecimals)).toString();
}

export function formatPKR(amount: unknown): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 'PKR 0';
  return `PKR ${Math.round(n).toLocaleString('en-US')}`;
}

export function formatDate(value: unknown): string {
  if (!value) return '--';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value: unknown): string {
  if (!value) return '--';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return '--';
  const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timePart = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${datePart} · ${timePart}`;
}

export function formatEnum(value: unknown, fallback = ''): string {
  if (!value) return fallback;
  return String(value)
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function stripEmojis(text: unknown): string {
  if (!text) return '';
  return String(text)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function getInitials(name?: string | null): string {
  if (!name) return 'HS';
  // Strip any combination of leading "Prof." and "Dr." titles
  const cleaned = name
    .replace(/^(?:(?:Prof\.?|Dr\.?|Mr\.?|Ms\.?|Mrs\.?)\s+)+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function statusTone(
  status?: string | null,
): 'teal' | 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo' | 'slate' {
  const s = String(status || '').toLowerCase();
  if (['confirmed', 'completed', 'settled', 'active', 'complete', 'normal', 'resolved'].includes(s)) {
    return 'emerald';
  }
  if (['cancelled', 'voided', 'inactive', 'flagged', 'high', 'critical', 'error', 'declined'].includes(s)) {
    return 'rose';
  }
  if (['requested', 'pending', 'moderate', 'paused', 'in_progress'].includes(s)) {
    return 'amber';
  }
  if (['earned', 'clinician', 'doctor', 'lab_report', 'visit', 'imaging'].includes(s)) {
    return 'sky';
  }
  if (['admin', 'comprehensive', 'lab_summary', 'ai'].includes(s)) {
    return 'indigo';
  }
  return 'teal';
}

/** Rewrites legacy meet.jit.si / invalid meet.google.com links to open zero-login meet.ffmuc.net rooms */
export function safeMeetUrl(url?: string | null): string {
  if (!url) return '';
  return String(url).replace(/^https?:\/\/(meet\.jit\.si|meet\.google\.com)/i, 'https://meet.ffmuc.net');
}
