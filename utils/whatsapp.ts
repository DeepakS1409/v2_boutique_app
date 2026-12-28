import Constants from 'expo-constants';
import { Linking } from 'react-native';

import { CustomerOrder } from '@/types/order';
import { formatPrice } from '@/utils/formatters';

function normalizeWhatsAppDigits(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  return digits;
}

export function resolveBoutiqueWhatsAppNumber(
  storeContactPhone?: string | null
): string | null {
  const fromStore = normalizeWhatsAppDigits(storeContactPhone);
  if (fromStore) return fromStore;

  const fromEnv = normalizeWhatsAppDigits(
    process.env.EXPO_PUBLIC_BOUTIQUE_WHATSAPP_NUMBER
  );
  if (fromEnv) return fromEnv;

  const extra = Constants.expoConfig?.extra as
    | { whatsappNumber?: string }
    | undefined;
  return normalizeWhatsAppDigits(extra?.whatsappNumber);
}

export function buildWhatsAppOrderMessage(
  order: CustomerOrder,
  boutiqueName = 'V2 BOUTIQUE'
): string {
  const itemLines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.productNameSnapshot} (Size: ${item.selectedSize}, Colour: ${item.selectedColour}) x${item.quantity} — ${formatPrice(item.lineTotal, 'INR')}`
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
    addr.pinCode ? `- ${addr.pinCode}` : '',
    addr.landmark ? `(Landmark: ${addr.landmark})` : '',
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
    `Subtotal: ${formatPrice(order.subtotal, 'INR')}`,
    `Delivery Charge: ${order.deliveryCharge === 0 ? 'Free' : formatPrice(order.deliveryCharge, 'INR')}`,
    `Total Amount: ${formatPrice(order.totalAmount, 'INR')}`,
    `Payment Status: ${order.paymentStatus}`,
    '',
    `Customer: ${name} (${phone})`,
    `Delivery Address: ${addressParts}`,
    '',
    'Please share payment details to confirm my order.',
  ].join('\n');
}

export function buildWhatsAppClickToChatUrl(
  order: CustomerOrder,
  contactPhone?: string | null,
  boutiqueName = 'V2 BOUTIQUE'
): string | null {
  const digits = resolveBoutiqueWhatsAppNumber(contactPhone);
  if (!digits || !/^\d{10,15}$/.test(digits)) {
    return null;
  }

  const encodedMessage = encodeURIComponent(
    buildWhatsAppOrderMessage(order, boutiqueName)
  );
  const url = `https://wa.me/${digits}?text=${encodedMessage}`;
  return /^https:\/\/wa\.me\/\d{10,15}\?text=.+/.test(url) ? url : null;
}

export interface WhatsAppLaunchResult {
  opened: boolean;
  errorMessage?: string;
}

export async function openWhatsAppOrder(
  order: CustomerOrder,
  contactPhone?: string | null,
  boutiqueName = 'V2 BOUTIQUE'
): Promise<WhatsAppLaunchResult> {
  const url = buildWhatsAppClickToChatUrl(order, contactPhone, boutiqueName);
  if (!url) {
    return {
      opened: false,
      errorMessage:
        'Boutique WhatsApp number is not configured. Your order is saved safely in My Orders.',
    };
  }

  try {
    await Linking.openURL(url);
    return { opened: true };
  } catch {
    return {
      opened: false,
      errorMessage:
        'Could not open WhatsApp or your browser. Your order is saved safely in My Orders.',
    };
  }
}
