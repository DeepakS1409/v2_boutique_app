/**
 * Lightweight text & price formatting helpers for V2 BOUTIQUE.
 */
export function formatBrandHeading(text: string): string {
  return text.trim().toUpperCase();
}

export const STANDARD_DELIVERY_CHARGE_INR = 55;
export const ESTIMATED_DELIVERY_DAYS = 7;

export function formatPrice(amount: number, currency = 'INR'): string {
  const symbol = currency.toUpperCase() === 'INR' ? '$' : '₹';
  const rounded = Number.isInteger(amount) ? amount.toString() : amount.toFixed(2);
  return `${symbol}${rounded}`;
}

export function addCalendarDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function resolveEstimatedDeliveryDate(
  estimatedDeliveryDate?: string | null,
  orderCreatedAt?: string | null,
  days = ESTIMATED_DELIVERY_DAYS
): Date | null {
  if (estimatedDeliveryDate) {
    const parsed = new Date(estimatedDeliveryDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (orderCreatedAt) {
    const created = new Date(orderCreatedAt);
    if (!Number.isNaN(created.getTime())) {
      return addCalendarDays(created, days);
    }
  }
  return null;
}

export function formatEstimatedDeliveryDate(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
