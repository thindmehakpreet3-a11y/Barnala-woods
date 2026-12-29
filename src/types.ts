export type FurnitureId =
  | 'deccan-sofa'
  | 'malabar-chair'
  | 'sahyadri-table'
  | 'aravalli-credenza'
  | 'vindhya-bed'
  | 'kaveri-coffee-table'
  | 'konkan-armchair'
  | 'nalanda-bookshelf'
  | 'jaipur-tv-console'
  | 'udaipur-nightstand'
  | 'nilgiri-desk'
  | 'godavari-bench'
  | 'hampi-bar-cabinet'
  | 'mysore-ottoman'
  | 'coromandel-dresser'
  | 'lutyens-side-table';

export type FurnitureCategory =
  | 'All'
  | 'Living'
  | 'Dining'
  | 'Bedroom'
  | 'Storage'
  | 'Office';

export type AppPage =
  | 'home'
  | 'showroom'
  | 'studio'
  | 'planner'
  | 'owner'
  | 'orders'
  | 'craft'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'refunds';

export type WoodFinishId = 'walnut' | 'teak' | 'smoked-oak' | 'natural-ash';
export type FabricFinishId =
  | 'ivory-boucle'
  | 'oat-linen'
  | 'forest-velvet'
  | 'cognac-leather'
  | 'slate-weave';
export type MetalFinishId = 'brushed-brass' | 'matte-black' | 'antique-bronze';
export type StoneFinishId = 'carrara-marble' | 'warm-travertine' | 'nero-marquina';

export interface FinishOption<T extends string = string> {
  id: T;
  name: string;
  swatch: string;
  priceDelta: number;
  detail: string;
}

export interface ProductConfiguration {
  wood: WoodFinishId;
  fabric: FabricFinishId;
  metal: MetalFinishId;
  stone: StoneFinishId;
}

export interface FurnitureDimensions {
  widthCm: number;
  depthCm: number;
  heightCm: number;
  weightKg: number;
  modelWidthM: number;
  modelDepthM: number;
  modelHeightM: number;
}

export interface FurnitureProduct {
  id: FurnitureId;
  name: string;
  series: string;
  category: Exclude<FurnitureCategory, 'All'>;
  basePriceInr: number;
  leadTime: string;
  warranty: string;
  stockNote: string;
  image?: string;
  shortDesc: string;
  craftNote: string;
  dimensions: FurnitureDimensions;
  defaultConfig: ProductConfiguration;
  configurableLayers: Array<'wood' | 'fabric' | 'metal' | 'stone'>;
  materialsSummary: string;
  /** Baseline historical units sold for owner analytics */
  baseUnitsSold: number;
}

export type LightingMood = 'gallery' | 'golden' | 'evening';
export type CameraPreset = 'hero' | 'front' | 'side' | 'top' | 'detail';

export type RoomSizeId = 'compact' | 'standard' | 'grand';
export type RoomFloorId = 'herringbone-oak' | 'italian-marble' | 'microcement' | 'dark-slate';
export type RoomWallId = 'gallery-chalk' | 'stone-greige' | 'sage-plaster' | 'midnight-ink';

export interface RoomPlacement {
  uid: string;
  productId: FurnitureId;
  x: number;
  z: number;
  rotationY: number;
  config: ProductConfiguration;
}

export interface CartItem {
  key: string;
  productId: FurnitureId;
  name: string;
  image?: string;
  unitPriceInr: number;
  quantity: number;
  config: ProductConfiguration;
  configSummary: string;
  dimensionsText: string;
}

export type AccentThemeId = 'forest' | 'umber' | 'navy' | 'charcoal';

export interface ShopBrandConfig {
  shopName: string;
  tagline: string;
  city: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  gstin: string;
  upiId?: string;
  accentTheme: AccentThemeId;
}

export type PaymentMethod =
  | 'GPAY'
  | 'PHONEPE'
  | 'PAYTM'
  | 'UPI'
  | 'CARD'
  | 'COD'
  | 'SHOWROOM';

export type PaymentStatus = 'paid' | 'awaiting-verification' | 'pending';

export interface OrderRecord {
  orderId: string;
  placedAt: string;
  isoDate?: string;
  customerName: string;
  phone: string;
  address: string;
  pincode: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  upiRefNumber?: string;
  advanceMode?: 'full' | 'token';
  paidAmount?: number;
  balanceDue?: number;
  subtotal: number;
  discount: number;
  gst: number;
  total: number;
  items: CartItem[];
}

export interface DailySalesPoint {
  dateKey: string; // YYYY-MM-DD
  label: string; // e.g. 22 Dec
  revenue: number;
  orders: number;
  recovered: number;
}

export interface InventoryItem {
  productId: FurnitureId;
  sku: string;
  stockQty: number;
  reorderPoint: number;
  reorderQty: number;
  incomingQty: number;
  supplierName: string;
  supplierPhone: string;
  unitCostInr: number;
  avgDailySales: number;
  lastRestocked: string;
}

export type RecoveryStatus = 'needs-followup' | 'contacted' | 'recovered';

export interface LostCustomerLead {
  id: string;
  customerName: string;
  phone: string;
  city: string;
  productId: FurnitureId;
  productName: string;
  estimatedValue: number;
  daysIdle: number;
  dropStage: 'Abandoned Bag' | 'WhatsApp Quote Unconfirmed' | 'Showroom Visit Pending';
  status: RecoveryStatus;
  lastNote: string;
}

export type LoyaltyTier = 'Bronze' | 'Silver' | 'Gold' | 'Atelier';

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  city: string;
  ordersCount: number;
  lifetimeSpend: number;
  loyaltyPoints: number;
  tier: LoyaltyTier;
  lastPurchaseDate: string;
  nextCareDue: string;
  favoriteCategory: Exclude<FurnitureCategory, 'All'>;
  reminderSent: boolean;
}

export interface ShowroomAppointment {
  id: string;
  name: string;
  phone: string;
  date: string;
  slot: string;
  interest: string;
  notes: string;
  createdAt: string;
}

export interface PurchaseOrderLog {
  poNumber: string;
  productId: FurnitureId;
  productName: string;
  qty: number;
  costTotal: number;
  supplierName: string;
  createdAt: string;
}
