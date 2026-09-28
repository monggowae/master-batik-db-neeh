import React, { useState, useMemo } from 'react';
import { useOrderStore } from '../../context/OrderContext';
import { useSettingsStore } from '../../context/SettingsContext';
import { MasterOrder, OrderStatus, CustomerTier, normalizeOrderStatus, ORDER_STATUS_LIST } from '../../types';
import {
  Search,
  Filter,
  Plus,
  FileSpreadsheet,
  Calendar,
  Clock,
  User,
  ShoppingBag,
  CreditCard,
  Truck,
  ArrowUpDown,
  Eye,
  AlertCircle,
  Sparkles,
  Trash2,
  ChevronDown,
  Lock,
} from 'lucide-react';
import { StatusBadge, TierBadge, DraftAgeBadge, getOrderStatusBadgeClass } from './OrderBadges';
import { ModalCreateOrder } from './ModalCreateOrder';
import { ModalAddItemToOrder } from './ModalAddItemToOrder';
import { ModalShippingLabel } from '../shipping/ModalShippingLabel';
import { ModalConfirmLockOrder } from './ModalConfirmLockOrder';
import { ModalCancelOrder } from './ModalCancelOrder';
import { SafeImage } from '../common/SafeImage';

interface OrderListViewProps {
  onSelectOrder: (orderId: string) => void;
  onShowToast: (msg: string) => void;
}

export type PeriodRangeOption =
  | 'ALL'
  | 'TODAY'
  | 'LAST_7_DAYS'
  | 'LAST_30_DAYS'
  | 'THIS_MONTH'
  | 'CUSTOM';

export const OrderListView: React.FC<OrderListViewProps> = ({
  onSelectOrder,
  onShowToast,
}) => {
  const { orders, deleteOrder, updateOrderStatus } = useOrderStore();
  const { currentUser, activeRole, canDeleteOrders, hasModuleAccess } = useSettingsStore();
  const canEditOrders = hasModuleAccess('orders', 'edit');

  const [activeStatusTab, setActiveStatusTab] = useState<OrderStatus | 'SEMUA'>('SEMUA');
  const [selectedTierFilter, setSelectedTierFilter] = useState<CustomerTier | 'SEMUA'>('SEMUA');
  const [periodOption, setPeriodOption] = useState<PeriodRangeOption>('ALL');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'total_high' | 'total_low'>('newest');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [orderToQuickAdd, setOrderToQuickAdd] = useState<MasterOrder | null>(null);
  const [orderToPrintLabel, setOrderToPrintLabel] = useState<MasterOrder | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<MasterOrder | null>(null);
  const [orderToLock, setOrderToLock] = useState<MasterOrder | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<MasterOrder | null>(null);

  // Status counts (normalized to the 9 official statuses)
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      SEMUA: orders.length,
      DRAFT: 0,
      'KUNCI & SIAP BAYAR': 0,
      'MENUNGGU PEMBAYARAN': 0,
      'DIBAYAR (PAID)': 0,
      'DIPROSES GUDANG': 0,
      'SIAP KIRIM': 0,
      'DIKIRIM (SHIPPED)': 0,
      'SELESAI (FINISH)': 0,
      'DIBATALKAN (CANCELED)': 0,
    };
    orders.forEach((o) => {
      const norm = normalizeOrderStatus(o.status);
      if (counts[norm] !== undefined) {
        counts[norm]++;
      }
    });
    return counts;
  }, [orders]);

  // Handler for admin changing order status directly in table dropdown
  const handleTableStatusChange = (order: MasterOrder, newStatus: OrderStatus) => {
    const currentNorm = normalizeOrderStatus(order.status);
    const targetNorm = normalizeOrderStatus(newStatus);
    if (currentNorm === targetNorm) return;

    if (targetNorm === 'KUNCI & SIAP BAYAR') {
      setOrderToLock(order);
      return;
    }

    if (targetNorm === 'DIBATALKAN (CANCELED)') {
      setOrderToCancel(order);
      return;
    }

    const res = updateOrderStatus(
      order.id,
      newStatus,
      'Status diperbarui oleh Super Admin melalui dropdown tabel pesanan.',
      'Super Admin'
    );
    if (res.success) {
      onShowToast(`Status pesanan ${order.id} berhasil diubah menjadi "${newStatus}".`);
    } else {
      onShowToast(res.error || 'Gagal memperbarui status order.');
    }
  };

  // Filtered and sorted orders
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return orders
      .filter((o) => {
        // Dropdown Status filter
        if (activeStatusTab !== 'SEMUA') {
          if (normalizeOrderStatus(o.status) !== normalizeOrderStatus(activeStatusTab)) {
            return false;
          }
        }

        // Customer Tier filter
        if (selectedTierFilter !== 'SEMUA' && o.customer_snapshot.tier !== selectedTierFilter) {
          return false;
        }

        // Period range filter
        const orderDate = new Date(o.created_at);
        if (periodOption === 'TODAY') {
          if (o.created_at.slice(0, 10) !== todayStr) return false;
        } else if (periodOption === 'LAST_7_DAYS') {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(now.getDate() - 7);
          if (orderDate < sevenDaysAgo) return false;
        } else if (periodOption === 'LAST_30_DAYS') {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(now.getDate() - 30);
          if (orderDate < thirtyDaysAgo) return false;
        } else if (periodOption === 'THIS_MONTH') {
          if (
            orderDate.getMonth() !== now.getMonth() ||
            orderDate.getFullYear() !== now.getFullYear()
          ) {
            return false;
          }
        } else if (periodOption === 'CUSTOM') {
          if (customStartDate) {
            const start = new Date(customStartDate);
            start.setHours(0, 0, 0, 0);
            if (orderDate < start) return false;
          }
          if (customEndDate) {
            const end = new Date(customEndDate);
            end.setHours(23, 59, 59, 999);
            if (orderDate > end) return false;
          }
        }

        // Search Query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchId = (o.id || '').toLowerCase().includes(q);
          const matchCustomer = (o.customer_snapshot?.name || '').toLowerCase().includes(q);
          const matchStore = (o.customer_snapshot?.store_name || '').toLowerCase().includes(q);
          const matchPhone = (o.customer_snapshot?.phone || '').includes(q);
          const matchItems = (o.items || []).some(
            (it) =>
              (it.motif_name || '').toLowerCase().includes(q) ||
              (it.sub_code || '').toLowerCase().includes(q) ||
              (it.model_name || '').toLowerCase().includes(q)
          );
          const matchCourier = (o.shipping?.courier_name || '').toLowerCase().includes(q);
          const matchResi = (o.shipping?.tracking_number || '').toLowerCase().includes(q);

          if (
            !matchId &&
            !matchCustomer &&
            !matchStore &&
            !matchPhone &&
            !matchItems &&
            !matchCourier &&
            !matchResi
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        if (sortBy === 'total_high') {
          return b.grand_total - a.grand_total;
        }
        if (sortBy === 'total_low') {
          return a.grand_total - b.grand_total;
        }
        return 0;
      });
  }, [
    orders,
    activeStatusTab,
    selectedTierFilter,
    periodOption,
    customStartDate,
    customEndDate,
    searchQuery,
    sortBy,
  ]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'No Order',
      'Tanggal',
      'Customer',
      'Tier',
      'Total Pcs',
      'Subtotal',
      'Ongkir',
      'Diskon',
      'Grand Total',
      'Status Order',
      'Status Pembayaran',
      'No Resi',
    ];

    const rows = filteredOrders.map((o) => [
      o.id,
      new Date(o.created_at).toLocaleDateString('id-ID'),
      `"${o.customer_snapshot.name}"`,
      o.customer_snapshot.tier,
      o.total_qty,
      o.subtotal_amount,
      o.shipping_cost,
      o.discount_amount,
      o.grand_total,
      o.status,
      o.payment.payment_status,
      `"${o.shipping.tracking_number || '-'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rekap_Master_Order_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast('Rekap pesanan berhasil diexport ke CSV / Excel.');
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Daftar Pembelian &amp; Master Order
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola pesanan sales, pemotongan stok siap jual otomatis pada status DRAFT, dan penambahan bertahap VIP.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export Rekap</span>
          </button>

          {activeRole !== 'Admin Gudang' && canEditOrders && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Pesanan Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar - All in space-saving dropdowns */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          {/* Search */}
          <div className="sm:col-span-12 lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="filter-order-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari No. Order, customer, motif, subkode, HP..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2.5 outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Order Dropdown */}
          <div className="sm:col-span-6 md:col-span-3 lg:col-span-2">
            <select
              id="filter-order-status"
              value={activeStatusTab}
              onChange={(e) => setActiveStatusTab(e.target.value as any)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="SEMUA">Status: Semua ({statusCounts.SEMUA})</option>
              <option value="DRAFT">DRAFT ({statusCounts['DRAFT']})</option>
              <option value="KUNCI & SIAP BAYAR">KUNCI &amp; SIAP BAYAR ({statusCounts['KUNCI & SIAP BAYAR']})</option>
              <option value="MENUNGGU PEMBAYARAN">MENUNGGU PEMBAYARAN ({statusCounts['MENUNGGU PEMBAYARAN']})</option>
              <option value="DIBAYAR (PAID)">DIBAYAR (PAID) ({statusCounts['DIBAYAR (PAID)']})</option>
              <option value="DIPROSES GUDANG">DIPROSES GUDANG ({statusCounts['DIPROSES GUDANG']})</option>
              <option value="SIAP KIRIM">SIAP KIRIM ({statusCounts['SIAP KIRIM']})</option>
              <option value="DIKIRIM (SHIPPED)">DIKIRIM (SHIPPED) ({statusCounts['DIKIRIM (SHIPPED)']})</option>
              <option value="SELESAI (FINISH)">SELESAI (FINISH) ({statusCounts['SELESAI (FINISH)']})</option>
              <option value="DIBATALKAN (CANCELED)">DIBATALKAN (CANCELED) ({statusCounts['DIBATALKAN (CANCELED)']})</option>
            </select>
          </div>

          {/* Range Periode Dropdown */}
          <div className="sm:col-span-6 md:col-span-3 lg:col-span-2">
            <select
              id="filter-order-period"
              value={periodOption}
              onChange={(e) => setPeriodOption(e.target.value as PeriodRangeOption)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="ALL">Periode: Semua Waktu</option>
              <option value="TODAY">Periode: Hari Ini</option>
              <option value="LAST_7_DAYS">Periode: 7 Hari Terakhir</option>
              <option value="LAST_30_DAYS">Periode: 30 Hari Terakhir</option>
              <option value="THIS_MONTH">Periode: Bulan Ini</option>
              <option value="CUSTOM">Periode: Kustom Tanggal...</option>
            </select>
          </div>

          {/* Tier Filter */}
          <div className="sm:col-span-6 md:col-span-3 lg:col-span-2">
            <select
              id="filter-order-tier"
              value={selectedTierFilter}
              onChange={(e) => setSelectedTierFilter(e.target.value as any)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="SEMUA">Tier: Semua Customer</option>
              <option value="VIP">Khusus VIP</option>
              <option value="Priority">Khusus Priority</option>
              <option value="Regular">Khusus Regular</option>
            </select>
          </div>

          {/* Sort */}
          <div className="sm:col-span-6 md:col-span-3 lg:col-span-2">
            <select
              id="filter-order-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="newest">Urutan: Terbaru</option>
              <option value="oldest">Urutan: Terlama</option>
              <option value="total_high">Tagihan: Tertinggi</option>
              <option value="total_low">Tagihan: Terendah</option>
            </select>
          </div>
        </div>

        {/* Inline Custom Date Range Inputs if selected */}
        {periodOption === 'CUSTOM' && (
          <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-blue-900">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Rentang Tanggal:</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500"
              />
              <span className="text-slate-400 font-medium">s/d</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500"
              />
            </div>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setCustomStartDate('');
                  setCustomEndDate('');
                }}
                className="text-blue-600 hover:text-blue-800 underline text-xs font-medium"
              >
                Reset Tanggal
              </button>
            )}
          </div>
        )}

        {/* Active Filter Indicators */}
        {(activeStatusTab !== 'SEMUA' ||
          selectedTierFilter !== 'SEMUA' ||
          periodOption !== 'ALL' ||
          searchQuery) && (
          <div className="flex items-center gap-2 pt-1 border-t border-slate-100 flex-wrap text-[11px] text-slate-500">
            <span className="font-semibold text-slate-700">Filter Aktif:</span>
            {activeStatusTab !== 'SEMUA' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                Status: {activeStatusTab}
                <button onClick={() => setActiveStatusTab('SEMUA')} className="hover:text-blue-900 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            {periodOption !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100 font-medium">
                Periode: {periodOption}
                <button onClick={() => setPeriodOption('ALL')} className="hover:text-purple-900 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            {selectedTierFilter !== 'SEMUA' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-100 font-medium">
                Tier: {selectedTierFilter}
                <button onClick={() => setSelectedTierFilter('SEMUA')} className="hover:text-amber-900 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                Kata kunci: "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="hover:text-slate-900 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            <button
              onClick={() => {
                setActiveStatusTab('SEMUA');
                setSelectedTierFilter('SEMUA');
                setPeriodOption('ALL');
                setCustomStartDate('');
                setCustomEndDate('');
                setSearchQuery('');
              }}
              className="text-rose-600 hover:text-rose-800 font-bold ml-1 hover:underline"
            >
              Reset Semua
            </button>
          </div>
        )}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5">No. Order &amp; Tanggal</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Motif &amp; Qty</th>
                <th className="p-3.5 text-right">Total Tagihan</th>
                <th className="p-3.5">Status Order</th>
                <th className="p-3.5">Usia Draft</th>
                <th className="p-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
                    <p className="font-semibold text-slate-600">Tidak ada Master Order ditemukan</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Coba ganti filter status atau buat order baru.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                      onClick={() => onSelectOrder(order.id)}
                    >
                      {/* No Order & Date */}
                      <td className="p-3.5">
                        <div className="space-y-0.5">
                          <span className="font-mono font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {order.id}
                          </span>
                          <p className="text-[11px] text-slate-400">
                            {new Date(order.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            By {order.created_by}
                          </p>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900">
                              {order.customer_snapshot.name}
                            </span>
                            <TierBadge tier={order.customer_snapshot.tier} />
                          </div>
                          {order.customer_snapshot.store_name && (
                            <p className="text-[11px] text-slate-500 font-medium">
                              {order.customer_snapshot.store_name}
                            </p>
                          )}
                          <p className="text-[10px] text-slate-400">
                            {order.customer_snapshot.city} • {order.customer_snapshot.phone}
                          </p>
                        </div>
                      </td>

                      {/* Motifs & Qty */}
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-blue-600">
                              {order.total_qty} pcs
                            </span>
                            <span className="text-[11px] text-slate-400">
                              ({order.items.length} motif)
                            </span>
                          </div>

                          {/* Preview mini avatars of motifs */}
                          <div className="flex items-center -space-x-1.5 overflow-hidden">
                            {order.items.slice(0, 4).map((it) => (
                              <SafeImage
                                key={it.id}
                                src={it.image}
                                alt={it.motif_name}
                                title={`${it.sub_code} - ${it.motif_name} (${it.qty} pcs)`}
                                className="w-6 h-6 rounded-md object-cover border border-white shadow-2xs"
                              />
                            ))}
                            {order.items.length > 4 && (
                              <span className="w-6 h-6 rounded-md bg-slate-100 text-[9px] font-bold text-slate-600 flex items-center justify-center border border-white">
                                +{order.items.length - 4}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Grand Total */}
                      <td className="p-3.5 text-right">
                        <div className="space-y-0.5">
                          <p className="font-black text-slate-900">
                            Rp {order.grand_total.toLocaleString('id-ID')}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {order.payment.payment_method}
                          </p>
                        </div>
                      </td>

                      {/* Status Order Dropdown (Admin editable vs View-only) */}
                      <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                        {activeRole === 'Admin Gudang' || !canEditOrders ? (
                          <div
                            className="inline-flex items-center gap-1 cursor-default"
                            title="Role Anda hanya memiliki akses Lihat (View-Only) di menu Daftar Pembelian"
                          >
                            <StatusBadge status={order.status} />
                            <Lock className="w-3 h-3 text-slate-400" />
                          </div>
                        ) : (
                          <div className="relative inline-block w-full min-w-[170px]">
                            <select
                              id={`order-status-select-${order.id}`}
                              value={normalizeOrderStatus(order.status)}
                              onChange={(e) =>
                                handleTableStatusChange(order, e.target.value as OrderStatus)
                              }
                              className={`w-full text-xs font-bold pl-2.5 pr-6 py-1.5 rounded-xl border outline-none cursor-pointer appearance-none transition-all shadow-2xs ${getOrderStatusBadgeClass(order.status)}`}
                              title="Klik untuk mengubah status pesanan"
                            >
                              <option value="DRAFT">DRAFT</option>
                              <option value="KUNCI & SIAP BAYAR">KUNCI &amp; SIAP BAYAR</option>
                              <option value="MENUNGGU PEMBAYARAN">MENUNGGU PEMBAYARAN</option>
                              <option value="DIBAYAR (PAID)">DIBAYAR (PAID)</option>
                              <option value="DIPROSES GUDANG">DIPROSES GUDANG</option>
                              <option value="SIAP KIRIM">SIAP KIRIM</option>
                              <option value="DIKIRIM (SHIPPED)">DIKIRIM (SHIPPED)</option>
                              <option value="SELESAI (FINISH)">SELESAI (FINISH)</option>
                              <option value="DIBATALKAN (CANCELED)">DIBATALKAN (CANCELED)</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                          </div>
                        )}
                      </td>

                      {/* Usia Draft / Invoice */}
                      <td className="p-3.5">
                        <DraftAgeBadge
                          createdAtStr={order.created_at}
                          status={order.status}
                        />
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order.id)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Lihat Detail Pesanan"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* + Item: Hanya jika masih DRAFT, bukan Admin Gudang, dan punya akses edit */}
                          {activeRole !== 'Admin Gudang' &&
                            canEditOrders &&
                            (order.status === 'DRAFT' || order.status === 'SIAP_PROSES') && (
                              <button
                                type="button"
                                onClick={() => setOrderToQuickAdd(order)}
                                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                                title="Tambah Item Motif / Batch Baru"
                              >
                                + Item
                              </button>
                            )}

                          {/* Cetak Label */}
                          {(order.status === 'PAID' ||
                            order.status === 'PROCESSING' ||
                            order.status === 'SHIPPED' ||
                            order.status === 'DIPROSES GUDANG' ||
                            order.status === 'SIAP KIRIM' ||
                            order.status === 'DIKIRIM (SHIPPED)') && (
                            <button
                              type="button"
                              onClick={() => setOrderToPrintLabel(order)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                              title="Cetak Label Pengiriman"
                            >
                              Label
                            </button>
                          )}

                          {/* Hapus Pesanan: Sesuai RBAC */}
                          {activeRole !== 'Admin Gudang' && canEditOrders && (
                            <>
                              {activeRole === 'Super Admin' || order.status === 'DRAFT' ? (
                                <button
                                  type="button"
                                  onClick={() => setOrderToDelete(order)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus Pesanan"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled
                                  className="p-1.5 text-slate-300 cursor-not-allowed rounded-lg"
                                  title="Hanya Super Admin yang dapat menghapus pesanan yang sudah dikunci"
                                >
                                  <Lock className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ORDER MODAL */}
      {isCreateModalOpen && (
        <ModalCreateOrder
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(newOrderId) => {
            setIsCreateModalOpen(false);
            onSelectOrder(newOrderId);
            onShowToast(`Pesanan ${newOrderId} berhasil dibuat dan stok siap jual langsung dipotong!`);
          }}
          onOpenExistingOrder={(existingId) => {
            setIsCreateModalOpen(false);
            onSelectOrder(existingId);
          }}
        />
      )}

      {/* QUICK ADD ITEM MODAL */}
      {orderToQuickAdd && (
        <ModalAddItemToOrder
          isOpen={!!orderToQuickAdd}
          onClose={() => setOrderToQuickAdd(null)}
          order={orderToQuickAdd}
          onSuccess={() => {
            setOrderToQuickAdd(null);
            onShowToast('Batch item berhasil ditambahkan ke order dan stok terpotong!');
          }}
        />
      )}

      {/* SHIPPING LABEL MODAL */}
      {orderToPrintLabel && (
        <ModalShippingLabel
          isOpen={!!orderToPrintLabel}
          onClose={() => setOrderToPrintLabel(null)}
          order={orderToPrintLabel}
        />
      )}

      {/* DELETE ORDER CONFIRMATION MODAL */}
      {orderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hapus Pesanan?</h3>
                <p className="text-xs text-slate-500">Tindakan ini akan menghapus pesanan dari sistem.</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Nomor Pesanan:</span>
                <span className="font-mono font-bold text-slate-900">{orderToDelete.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-900">{orderToDelete.customer_snapshot.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status Saat Ini:</span>
                <StatusBadge status={orderToDelete.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Pesanan:</span>
                <span className="font-bold text-blue-600">
                  Rp {orderToDelete.grand_total.toLocaleString('id-ID')} ({orderToDelete.total_qty} pcs)
                </span>
              </div>
              {orderToDelete.status !== 'CANCELLED' && orderToDelete.status !== 'COMPLETED' && (
                <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200 mt-2">
                  ⚠️ Stok siap jual sebanyak <strong>{orderToDelete.total_qty} pcs</strong> akan otomatis dikembalikan ke Master Produk.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setOrderToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = deleteOrder(orderToDelete.id, true);
                  if (res.success) {
                    onShowToast(`Pesanan ${orderToDelete.id} berhasil dihapus & stok dipulihkan.`);
                  } else {
                    onShowToast(res.error || 'Gagal menghapus pesanan.');
                  }
                  setOrderToDelete(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                Ya, Hapus Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOCK & SIAP BAYAR WARNING MODAL */}
      {orderToLock && (
        <ModalConfirmLockOrder
          isOpen={!!orderToLock}
          onClose={() => setOrderToLock(null)}
          order={orderToLock}
          onConfirm={() => {
            setOrderToLock(null);
            onShowToast(`Pesanan ${orderToLock.id} telah DIKUNCI & SIAP BAYAR! Stok terkunci dan pesanan siap diproses pembayaran.`);
          }}
          onSuccess={() => {
            setOrderToLock(null);
            onShowToast(`Pesanan ${orderToLock.id} telah DIKUNCI & SIAP BAYAR! Stok terkunci dan pesanan siap diproses pembayaran.`);
          }}
        />
      )}

      {/* CANCEL ORDER MODAL */}
      {orderToCancel && (
        <ModalCancelOrder
          isOpen={!!orderToCancel}
          onClose={() => setOrderToCancel(null)}
          order={orderToCancel}
          onSuccess={() => {
            setOrderToCancel(null);
            onShowToast(`Pesanan ${orderToCancel.id} berhasil dibatalkan & stok dipulihkan.`);
          }}
        />
      )}
    </div>
  );
};
