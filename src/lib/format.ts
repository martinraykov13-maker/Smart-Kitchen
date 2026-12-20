import type { CanonicalUnit, FreshnessInfo, InputUnit } from '../types';

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function trimNumber(value: number, maxDecimals = 2): string {
  const rounded = Number(value.toFixed(maxDecimals));
  return String(rounded);
}

/** Human-friendly quantity, upgrading g→kg and ml→L at 1000. */
export function formatQuantity(quantity: number, unit: CanonicalUnit): string {
  if (unit === 'g') {
    if (Math.abs(quantity) >= 1000) return `${trimNumber(quantity / 1000)} kg`;
    return `${trimNumber(quantity, 1)} g`;
  }
  if (unit === 'ml') {
    if (Math.abs(quantity) >= 1000) return `${trimNumber(quantity / 1000)} L`;
    return `${trimNumber(quantity, 1)} ml`;
  }
  return `${trimNumber(quantity)} pcs`;
}

export function formatInputQuantity(quantity: number, unit: InputUnit): string {
  if (unit === 'kg' || unit === 'L') return `${trimNumber(quantity)} ${unit}`;
  return `${trimNumber(quantity)} ${unit}`;
}

export function formatEuro(value: number): string {
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundQuantity(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function unitsForIngredient(unit: CanonicalUnit): InputUnit[] {
  if (unit === 'g') return ['g', 'kg'];
  if (unit === 'ml') return ['ml', 'L'];
  return ['pcs'];
}

/** Convert a chosen input unit into the catalog canonical unit. */
export function toCanonical(quantity: number, from: InputUnit, target: CanonicalUnit): number {
  if (from === target) return quantity;
  if (from === 'kg' && target === 'g') return quantity * 1000;
  if (from === 'L' && target === 'ml') return quantity * 1000;
  if (from === 'g' && target === 'g') return quantity;
  if (from === 'ml' && target === 'ml') return quantity;
  return quantity;
}

/* ----------------------------- Dates ------------------------------ */

export function toDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateOffset(days: number, base = new Date()): string {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + days);
  return toDateInput(copy);
}

export function parseLocalDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Whole days from today (negative = already past). */
export function daysUntil(dateStr: string, today = startOfToday()): number | null {
  const date = parseLocalDate(dateStr);
  if (!date) return null;
  const diff = date.getTime() - today.getTime();
  return Math.round(diff / 86_400_000);
}

export function formatDateShort(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr;
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date);
}

/** Freshness rules from the product spec. */
export function getFreshness(expiryDate?: string): FreshnessInfo {
  if (!expiryDate) {
    return { level: 'none', days: null, label: 'No expiry set', detail: 'Add a date to track freshness' };
  }
  const days = daysUntil(expiryDate);
  if (days === null) {
    return { level: 'none', days: null, label: 'No expiry set', detail: 'Add a date to track freshness' };
  }
  if (days < 0) {
    return {
      level: 'expired',
      days,
      label: days === -1 ? 'Expired yesterday' : `Expired ${Math.abs(days)} days ago`,
      detail: `Best before ${formatDateShort(expiryDate)}`,
    };
  }
  if (days === 0) {
    return { level: 'urgent', days, label: 'Expiring today', detail: 'Use it today' };
  }
  if (days === 1) {
    return { level: 'urgent', days, label: 'Expiring tomorrow', detail: 'Use it within 24 hours' };
  }
  if (days <= 3) {
    return {
      level: 'soon',
      days,
      label: `Use within ${days} days`,
      detail: `Best before ${formatDateShort(expiryDate)}`,
    };
  }
  return { level: 'fresh', days, label: 'Fresh', detail: `Best before ${formatDateShort(expiryDate)}` };
}

export function formatLongDate(date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

/** ISO-week key, used to reset the Free generation counter. */
export function getWeekKey(date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normaliseText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function timerLabel(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds} sec`;
  const minutes = Math.round(totalSeconds / 60);
  return `${minutes} min`;
}
