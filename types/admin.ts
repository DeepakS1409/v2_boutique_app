export interface AdminDashboardMetrics {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
}

export interface AdminLowStockAlert {
  id: string;
  name: string;
  category: string;
  image: string;
  stockQuantity: number;
  status: string;
}

export interface AdminDashboardRecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
}

export interface AdminDashboardData {
  metrics: AdminDashboardMetrics;
  orderStatusSummary: Record<string, number>;
  recentOrders: AdminDashboardRecentOrder[];
  lowStockAlerts: AdminLowStockAlert[];
}

export interface AdminSizeStock {
  size: string;
  stock: number;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  sellingPrice: number;
  originalPrice: number | null;
  stock: number;
  primaryColour: string;
  primaryColourHex: string;
  sizes: string[];
  sizeStocks: AdminSizeStock[];
  preservedSizes: AdminSizeStock[];
  colours: string[];
  status: 'active' | 'draft';
  images: string[];
}

export interface AdminProductPayload {
  name: string;
  category: string;
  description?: string;
  sellingPrice: number;
  originalPrice?: number | null;
  primaryColour: string;
  primaryColourHex?: string;
  stock?: number;
  sizeStocks?: AdminSizeStock[];
  status: 'active' | 'draft';
  images: [string, string];
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: 'active' | 'archived';
}

export interface AdminOrderItem {
  productId?: string;
  productName: string;
  productImage?: string;
  size?: string;
  colour?: string;
  quantity: number;
  price: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  deliveryCity: string;
  deliveryAddress: string;
  itemsSummary: string;
  items: AdminOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  estimatedDeliveryDate?: string | null;
  createdAt: string;
}

export type AdminNextOrderStatus =
  | 'accepted'
  | 'packed'
  | 'dispatched'
  | 'delivered';

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  mobileNumber: string;
  isActive: boolean;
  ordersCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface AdminCustomerMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  total_registered: number;
  active_count: number;
  deactivated_count: number;
}

export interface AdminCustomerListResponse {
  customers: AdminCustomer[];
  meta: AdminCustomerMeta;
}

export interface AdminCustomerOrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
}

export interface AdminCustomerDetail {
  customer: AdminCustomer;
  orders: AdminCustomerOrderSummary[];
}

export interface StoreSettings {
  boutiqueName: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  showFeaturedCollections: boolean;
  showDiscounts: boolean;
  lowStockThreshold: number;
}

export interface AdminVisualSearchMatch {
  id: string;
  name: string;
  slug: string;
  category: string;
  sellingPrice: number;
  stock: number;
  status: 'active' | 'draft';
  availabilityStatus: string;
  secondImage: string;
  similarityPercent: number;
  sizeStocks: AdminSizeStock[];
}

export interface AdminVisualSearchResult {
  matches: AdminVisualSearchMatch[];
  comparedCount: number;
  thresholdPercent: number;
}

export interface AdminShippingLabelRow {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerMobile: string;
  deliveryCity: string;
  orderStatus: string;
  paymentStatus: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string | null;
  estimatedDeliveryDate: string | null;
  hasLabel: boolean;
  labelCode: string | null;
  invoiceNumber: string | null;
  generatedCount: number;
  lastGeneratedAt: string | null;
}

export interface AdminShippingLabelPayload {
  brandName: string;
  seller: {
    name: string;
    businessAddress: string;
    contactNumber: string;
  };
  order: {
    id: string;
    orderNumber: string;
    orderDate: string | null;
    orderDateFormatted: string;
    estimatedDeliveryDate: string | null;
    estimatedDeliveryFormatted: string;
    orderStatus: string;
    paymentMethod: string;
    paymentStatus: string;
  };
  label: {
    hasLabel: boolean;
    labelCode: string;
    invoiceNumber: string;
    generatedCount: number;
    lastGeneratedAt: string | null;
    barcodeDataUri: string;
    qrDataUri: string;
  };
  customer: {
    name: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    landmark: string;
  };
  items: Array<{
    productId: string;
    sku: string;
    name: string;
    category: string;
    size: string;
    colour: string;
    quantity: number;
    sellingPrice: number;
    lineTotal: number;
  }>;
  invoice: {
    totalQuantity: number;
    grossAmount: number;
    discount: number;
    deliveryCharge: number;
    otherCharges: number;
    finalTotal: number;
  };
}

export interface AdminShippingLabelDetail {
  label: AdminShippingLabelPayload;
  html: string;
}
