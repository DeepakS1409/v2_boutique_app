/**
 * Lightweight text & price formatting helpers for V2 BOUTIQUE.
 */
export function formatBrandHeading(text: string): string {
  return text.trim().toUpperCase();
}

export function formatPrice(amount: number, currency = 'INR'): string {
  const symbol = currency.toUpperCase() === 'USD' ? '$' : '₹';
  const rounded = Number.isInteger(amount) ? amount.toString() : amount.toFixed(2);
  return `${symbol}${rounded}`;
}
