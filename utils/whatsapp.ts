import { Linking } from 'react-native';

import { CustomerOrder } from '@/types/order';
import { formatPrice } from '@/utils/formatters';

function normalizeWhatsAppDigits(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppOrderMessage(
  order: CustomerOrder,
  boutiqueName = 'V2 BOUTIQUE'
): string {
  const itemLines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.productNameSnapshot} (Size: ${item.selectedSize}, Colour: ${item.selectedColour}) x${item.quantity} — ${formatPrice(item.lineTotal, 'USD')}`
  );

  const addr = order.deliveryAddress;
  const name = String(addr.fullName || '');
  const phone = String(addr.mobileNumber || '');
  const addressParts = [
    addr.houseFlat,
    addr.street,
    addr.area,
    addr.city,
    addr.state,
    addr.pinCode,
  ]
    .filter(Boolean)
    .map(String)
    .join(', ');

  return [
    `Hello ${boutiqueName}, I have placed an order:`,
    `Order ID: ${order.orderNumber}`,
    '',
    'Items:',
    ...itemLines,
    '',
    `Total Amount: ${formatPrice(order.totalAmount, 'USD')}`,
    `Payment Status: ${order.paymentStatus}`,
    '',
    `Customer: ${name} (${phone})`,
    `Delivery Address: ${addressParts}`,
    '',
    'Please share payment details to confirm my order.',
  ].join('\n');
}

export async function openWhatsAppOrder(
  order: CustomerOrder,
  contactPhone?: string | null,
  boutiqueName = 'V2 BOUTIQUE'
): Promise<boolean> {
  const digits = normalizeWhatsAppDigits(contactPhone);
  if (!digits) return false;

  const message = buildWhatsAppOrderMessage(order, boutiqueName);
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
