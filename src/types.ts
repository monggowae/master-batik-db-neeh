export type ProductStatus = 'Aktif' | 'Nonaktif';

export interface ProductModel {
  id: number;
  model_code: string; // Unique, e.g. "KMSF"
  model_name: string; // e.g. "Kemeja Batik Slim Fit"
  category_id: string; // "Kemeja", "Blouse", "Hem", "Outer", "Casual", etc.
  description: string;
  main_image: string;
  status: ProductStatus;
  base_price?: number; // Acuan harga tiap motif varian di bawahnya (dapat disesuaikan per motif)
  base_hpp?: number; // Acuan HPP tiap motif varian di bawahnya (dapat disesuaikan per motif)
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: number;
  model_id: number;
  sub_code: string; // Unique, e.g. "KMSF-01" (Auto-generated & read-only)
  motif_name: string; // e.g. "Kawung Coklat"
  image: string;
  stock_qty: number; // STOK SIAP JUAL
  selling_price: number; // in IDR
  hpp?: number; // HPP (Harga Pokok Penjualan) per motif in IDR
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface ModelSequenceCounter {
  [modelCode: string]: number; // Tracks max sequence ever generated for this model
}

export type SortOption =
  | 'name_asc'
  | 'name_desc'
  | 'stock_desc'
  | 'stock_asc'
  | 'newest'
  | 'oldest';

export interface FilterState {
  search: string;
  category: string;
  modelStatus: string; // 'Semua' | 'Aktif' | 'Nonaktif'
  variantStatus: string; // 'Semua' | 'Aktif' | 'Nonaktif'
  sortBy: SortOption;
}

// ==========================================
// MASTER ORDER & DAFTAR PEMBELIAN TYPES
// ==========================================

export type CustomerTier = 'Regular' | 'Priority' | 'VIP';

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  tier: CustomerTier;
  store_name?: string; // e.g. "Boutique Heritage Solo"
  city: string;
  address: string;
  postal_code: string;
  notes?: string;
  status?: 'Aktif' | 'Nonaktif';
  joined_date?: string;
}

// ==========================================
// PENGATURAN & USER MANAGEMENT TYPES
// ==========================================

export interface StoreSettings {
  store_name: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postal_code: string;
  shipping_policy: string;
  tax_rate_percent: number;
}

export type UserRole = string;

export type AppModuleId =
  | 'products' // Manajemen Produk
  | 'orders' // Pesanan / Master Order
  | 'shipping' // Pengiriman & Ekspedisi
  | 'inbound' // Barang Datang (Gudang)
  | 'customers' // Manajemen Customer
  | 'analytics' // Laporan & Dashboard Analitik
  | 'settings'; // Pengaturan Sistem

export interface ModulePermission {
  view: boolean;
  edit: boolean;
}

export interface GranularPermissions {
  can_upload_images: boolean; // Bisa upload gambar di menu daftar produk
  can_delete_products: boolean; // Bisa delete produk model dan motif
  can_view_hpp: boolean; // Bisa melihat HPP produk
  can_delete_orders: boolean; // Bisa membatalkan/menghapus pesanan
  can_manage_users: boolean; // Khusus Super Admin untuk kelola user & role
}

export interface RolePermissions {
  role_name: string;
  is_system_role?: boolean;
  description?: string;
  modules: Record<AppModuleId, ModulePermission>;
  actions: GranularPermissions;
}

export interface SystemUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone: string;
  role: string;
  password?: string;
  status: 'Aktif' | 'Nonaktif';
  created_at: string;
  avatar?: string;
  custom_permissions?: Partial<RolePermissions>;
}

export interface PaymentAccount {
  id: string;
  provider_name: string; // "BCA", "Mandiri", "BRI", "QRIS", "Tempo VIP"
  account_type: 'BANK_TRANSFER' | 'QRIS' | 'TEMPO';
  account_number: string; // e.g. "7820192831"
  account_holder: string; // e.g. "PT NUSANTARA BATIK HERITAGE"
  branch?: string; // e.g. "KCU Slamet Riyadi Solo"
  is_active: boolean;
  notes?: string;
}

export type PickingStatus = 'Menunggu' | 'Siap Picking' | 'Selesai Picking';
export type PackingStatus = 'Menunggu' | 'Siap Packing' | 'Selesai Packing';

export type OrderStatus =
  | 'DRAFT'
  | 'KUNCI & SIAP BAYAR'
  | 'MENUNGGU PEMBAYARAN'
  | 'DIBAYAR (PAID)'
  | 'DIPROSES GUDANG'
  | 'SIAP KIRIM'
  | 'DIKIRIM (SHIPPED)'
  | 'SELESAI (FINISH)'
  | 'DIBATALKAN (CANCELED)'
  // Legacy aliases
  | 'SIAP_PROSES'
  | 'MENUNGGU_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'DRAFT',
  'KUNCI & SIAP BAYAR',
  'MENUNGGU PEMBAYARAN',
  'DIBAYAR (PAID)',
  'DIPROSES GUDANG',
  'SIAP KIRIM',
  'DIKIRIM (SHIPPED)',
  'SELESAI (FINISH)',
  'DIBATALKAN (CANCELED)',
];

export function normalizeOrderStatus(raw: string): OrderStatus {
  if (!raw) return 'DRAFT';
  if (raw === 'SIAP_PROSES' || raw === 'KUNCI & SIAP BAYAR') return 'KUNCI & SIAP BAYAR';
  if (raw === 'MENUNGGU_PAYMENT' || raw === 'MENUNGGU PEMBAYARAN') return 'MENUNGGU PEMBAYARAN';
  if (raw === 'PAID' || raw === 'DIBAYAR (PAID)') return 'DIBAYAR (PAID)';
  if (raw === 'PROCESSING' || raw === 'DIPROSES GUDANG') return 'DIPROSES GUDANG';
  if (raw === 'SIAP_KIRIM' || raw === 'SIAP KIRIM') return 'SIAP KIRIM';
  if (raw === 'SHIPPED' || raw === 'DIKIRIM (SHIPPED)') return 'DIKIRIM (SHIPPED)';
  if (raw === 'COMPLETED' || raw === 'SELESAI (FINISH)' || raw === 'SELESAI') return 'SELESAI (FINISH)';
  if (raw === 'CANCELLED' || raw === 'DIBATALKAN (CANCELED)' || raw === 'DIBATALKAN') return 'DIBATALKAN (CANCELED)';
  return raw as OrderStatus;
}

export type PaymentStatus =
  | 'UNPAID'
  | 'PENDING_VERIFICATION'
  | 'PAID'
  | 'EXPIRED'
  | 'REFUNDED';

export type PaymentMethod =
  | 'Transfer BCA'
  | 'Transfer Mandiri'
  | 'Transfer BRI'
  | 'QRIS'
  | 'COD'
  | 'Tempo VIP (14 Hari)';

export type ShippingStatus =
  | 'MENUNGGU_PACKING'
  | 'SIAP_KIRIM'
  | 'DALAM_PENGIRIMAN'
  | 'DITERIMA';

export interface MasterOrderItem {
  id: string; // e.g. "ITEM-101"
  variant_id: number;
  sub_code: string; // snapshot: "KMSF-01"
  motif_name: string; // snapshot: "Kawung Coklat"
  model_name: string; // snapshot: "Kemeja Batik Slim Fit"
  image: string; // snapshot motif image
  unit_price: number; // snapshot selling_price
  qty: number;
  subtotal: number;
  added_at: string; // ISO string
  added_by: string; // e.g. "Rian Sales"
  batch_no: number; // 1 for initial, 2+ for incremental additions
}

export interface OrderHistoryEntry {
  id: string;
  timestamp: string; // ISO string
  user_name: string; // e.g. "Rian Sales", "Siti Finance", "Gudang Solo"
  user_role: string; // e.g. "Sales", "Finance", "Gudang", "Admin"
  action_type: string; // e.g. "DRAFT_CREATED", "ITEM_ADDED", "STATUS_CHANGED", "PAYMENT_CONFIRMED", "SHIPPING_UPDATED", "CANCELLED"
  description: string;
  stock_impact?: string; // e.g. "KMSF-01: -5 pcs (Stok siap jual: 20 -> 15)"
}

export interface ShippingInfo {
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  city: string;
  postal_code: string;
  shipping_notes?: string;
  courier_name: string; // e.g. "JNE Reguler", "J&T Express", "SiCepat BEST", "Kargo Baraka", or custom courier
  tracking_number?: string;
  estimated_weight_grams: number; // 250g per pcs
  shipping_cost: number;
  shipping_status: ShippingStatus;
  picking_status?: PickingStatus;
  packing_status?: PackingStatus;
  receipt_image?: string; // Foto / gambar struk bukti resi fisik
  shipping_notes_receipt?: string; // Catatan tambahan saat upload resi oleh admin gudang
  shipped_at?: string;
  delivered_at?: string;
  is_dropship?: boolean;
  dropship_sender_name?: string;
  dropship_sender_phone?: string;
}

export type LogisticServiceType =
  | 'Reguler'
  | 'Kargo / Trucking'
  | 'Express / Next Day'
  | 'Instan / Sameday'
  | 'Ambil Sendiri'
  | 'Lainnya';

export interface LogisticService {
  id: string;
  name: string; // e.g. "JNE Reguler", "JNE Trucking", "Baraka Cargo"
  code: string; // e.g. "JNE-REG", "JNE-JTR", "BARAKA"
  service_type: LogisticServiceType;
  default_cost: number; // in IDR, e.g. 18000 (0 jika dihitung dinamis)
  is_active: boolean; // if true, displayed in order creation dropdown
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentInfo {
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  amount: number;
  payment_deadline: string; // ISO string
  payment_reference?: string;
  payment_proof_image?: string;
  paid_at?: string;
  verified_by?: string;
}

export interface MasterOrder {
  id: string; // e.g. "MO-2026-0012"
  customer_id: number;
  customer_snapshot: Customer;
  items: MasterOrderItem[];
  total_qty: number;
  subtotal_amount: number;
  discount_amount: number;
  shipping_cost: number;
  grand_total: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  created_by: string; // e.g. "Rian Sales"
  notes?: string;
  shipping: ShippingInfo;
  payment: PaymentInfo;
  history: OrderHistoryEntry[];
}

export type OrderTabOption =
  | 'SEMUA'
  | 'DRAFT'
  | 'SIAP_PROSES'
  | 'MENUNGGU_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED';

// ==========================================
// BARANG DATANG (INCOMING GOODS) TYPES
// ==========================================

export type IncomingGoodsStatus = 'MENUNGGU_VERIFIKASI' | 'DITERIMA' | 'DITOLAK';

export interface IncomingGoodsItem {
  model_id?: number;
  model_name: string;
  model_code: string;
  variant_id?: number;
  sub_code: string;
  motif_name: string;
  image: string;
  qty_received: number; // Jumlah pcs datang
  hpp_cost?: number; // HPP per pcs
  notes?: string;
  // Pending fields (new model / new motif waiting for verification before entering master catalog)
  is_new_model?: boolean;
  is_new_motif?: boolean;
  new_category?: string;
  new_selling_price?: number;
  new_model_name?: string;
  new_model_code?: string;
}

export interface IncomingGoods {
  id: string; // e.g. "INB-20260913-001"
  date: string; // YYYY-MM-DD
  batch_code: string; // e.g. "BATCH-KMSF-0913"
  workshop_name: string; // e.g. "Workshop Batik Danar Solo"
  received_by: string; // e.g. "Budi (Gudang Solo)"
  status: IncomingGoodsStatus;
  items: IncomingGoodsItem[];
  total_qty: number;
  notes?: string;
  receipt_image?: string; // URL / Base64 foto nota dari mitra pengrajin
  receipt_number?: string; // Nomor nota/surat jalan dari mitra pengrajin
  accepted_at?: string;
  accepted_by?: string;
  accepted_option?: 'MASUK_STOK_JUAL' | 'HANYA_CATAT';
  created_at: string;
}


