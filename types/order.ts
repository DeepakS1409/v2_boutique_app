export interface DeliveryAddressInput {
  fullName: string;
  mobileNumber: string;
  houseFlat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pinCode: string;
  landmark?: string;
}

export interface OrderItemPayload {
  product_id: string;
  slug?: string;
  size: string;
  colour: string;
  quantity: number;
}

export interface PlaceOrderPayload {
  address: DeliveryAddressInput;
  items: OrderItemPayload[];
  paymentMethod: 'whatsapp';
  idempotencyKey: string;
  isBuyNow?: boolean;
}

export interface CustomerOrderItem {
  id: string;
  productId: string;
  productNameSnapshot: string;
  productImageSnapshot: string;
  selectedSize: string;
  selectedColour: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  deliveryAddress: Partial<DeliveryAddressInput> & Record<string, unknown>;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  estimatedDeliveryDate?: string | null;
  createdAt?: string | null;
  items: CustomerOrderItem[];
}

export interface PlaceOrderResponseData {
  orderId: string;
  orderNumber: string;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  order: CustomerOrder;
}

export interface StoreSettings {
  boutiqueName: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  showFeaturedCollections?: boolean;
  showDiscounts?: boolean;
  lowStockThreshold?: number;
  deliveryCharge?: number;
  estimatedDeliveryDays?: number;
}

export interface SavedAddress {
  id: string;
  full_name?: string;
  fullName?: string;
  mobile_number?: string;
  mobileNumber?: string;
  house_flat?: string;
  houseFlat?: string;
  street?: string;
  area?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  pinCode?: string;
  landmark?: string | null;
  is_default?: boolean;
}
