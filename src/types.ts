export const MEDICINE_CATEGORIES = [
  'Tablets',
  'Capsules',
  'Syrups',
  'Injections',
  'Creams',
  'Healthcare Products',
  'Medical Equipment',
  'Other Pharmaceutical Products',
] as const;

export type MedicineCategory = (typeof MEDICINE_CATEGORIES)[number];

export type OrderStatus =
  | 'Pending'
  | 'Verified'
  | 'Processing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Verified',
  'Processing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export interface Product {
  id: string;
  name: string;
  genericName: string;
  description: string;
  manufacturer: string;
  category: MedicineCategory;
  originalPricePkr: number;
  discountPricePkr: number | null;
  stock: number;
  sku: string;
  dosageForm: string;
  requiresPrescription: boolean;
  safetyInfo: string;
  featured: boolean;
  latest: boolean;
  images: string[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  manufacturer: string;
  category: string;
  sku: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
  requiresPrescription: boolean;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  prescriptionImageUrl: string | null;
  items: OrderItem[];
  subtotalPkr: number;
  deliveryFeePkr: number;
  totalPkr: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SiteBanner {
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaText: string;
  promoNotice: string;
  freeDeliveryThresholdPkr: number;
  deliveryFeePkr: number;
}

export interface ContactSettings {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
  licenseNumber: string;
}

export interface SiteSettings {
  banner: SiteBanner;
  contact: ContactSettings;
}

export interface CustomerSummary {
  customerPhone: string;
  customerName: string;
  deliveryAddress: string;
  orderCount: number;
  totalSpentPkr: number;
  lastOrderAt: string;
}

export interface SalesReport {
  totalRevenuePkr: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  categoryBreakdown: { category: string; count: number; totalStock: number; revenuePkr: number }[];
  recentOrders: Order[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}
