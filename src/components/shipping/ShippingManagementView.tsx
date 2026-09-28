import React, { useState, useMemo, useEffect } from 'react';
import { useOrderStore } from '../../context/OrderContext';
import { useIncomingGoodsStore } from '../../context/IncomingGoodsContext';
import { useSettingsStore } from '../../context/SettingsContext';
import { MasterOrder, ShippingStatus, normalizeOrderStatus } from '../../types';
import {
  Truck,
  Package,
  Search,
  Printer,
  CheckCircle2,
  Clock,
  MapPin,
  ExternalLink,
  Edit2,
  Check,
  Eye,
  AlertCircle,
  Inbox,
  ChevronDown,
  Upload,
  RotateCcw,
  Image as ImageIcon,
  Lock,
} from 'lucide-react';
import { StatusBadge, TierBadge, getPickingBadgeClass, getPackingBadgeClass } from '../orders/OrderBadges';
import { ModalShippingLabel } from './ModalShippingLabel';
import { ModalUploadResi } from './ModalUploadResi';
import { BarangDatangView } from './BarangDatangView';
import { SafeImage } from '../common/SafeImage';

interface ShippingManagementViewProps {
  onSelectOrder: (orderId: string) => void;
  onShowToast: (msg: string) => void;
  initialSubmenu?: 'PENGIRIMAN' | 'BARANG_DATANG';
  onNavigateToProducts?: () => void;
}

export const ShippingManagementView: React.FC<ShippingManagementViewProps> = ({
  onSelectOrder,
  onShowToast,
  initialSubmenu = 'PENGIRIMAN',
  onNavigateToProducts,
}) => {
  const {
    orders,
    updateShippingDetails,
    resetShippingResi,
    updateOrderStatus,
    updateWarehouseFulfillment,
  } = useOrderStore();
  const { shipments } = useIncomingGoodsStore();
  const { currentUser, activeRole, hasModuleAccess } = useSettingsStore();
  const canEditShipping = hasModuleAccess('shipping', 'edit');

  const [activeSubView, setActiveSubView] = useState<'PENGIRIMAN' | 'BARANG_DATANG'>(
    initialSubmenu
  );

  useEffect(() => {
    if (initialSubmenu) {
      setActiveSubView(initialSubmenu);
    }
  }, [initialSubmenu]);

  const pendingIncomingCount = shipments.filter((s) => s.status === 'MENUNGGU_VERIFIKASI').length;

  const [activeTab, setActiveTab] = useState<'ALL' | 'SIAP_PACKING' | 'BUTUH_RESI' | 'DIKIRIM' | 'SELESAI'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [courierFilter, setCourierFilter] = useState('ALL');

  // Modal upload resi
  const [selectedOrderForResi, setSelectedOrderForResi] = useState<MasterOrder | null>(null);

  // Modal print label
  const [selectedOrderForLabel, setSelectedOrderForLabel] = useState<MasterOrder | null>(null);

  // Filter orders that have at least reached PAID or beyond (or are in fulfillment pipeline)
  const fulfillmentOrders = useMemo(() => {
    return orders.filter((o) => {
      const norm = normalizeOrderStatus(o.status);
      // Exclude DRAFT or CANCELLED from logistics fulfillment dashboard unless searching specifically
      if (activeTab === 'ALL') {
        return norm !== 'DRAFT' && norm !== 'DIBATALKAN (CANCELED)';
      }
      if (activeTab === 'SIAP_PACKING') {
        return (
          norm === 'DIBAYAR (PAID)' ||
          norm === 'DIPROSES GUDANG' ||
          o.shipping.packing_status === 'Siap Packing'
        );
      }
      if (activeTab === 'BUTUH_RESI') {
        return (
          (norm === 'SIAP KIRIM' || o.shipping.packing_status === 'Selesai Packing') &&
          (!o.shipping.tracking_number || o.shipping.tracking_number.trim() === '')
        );
      }
      if (activeTab === 'DIKIRIM') {
        return norm === 'DIKIRIM (SHIPPED)' || o.shipping.shipping_status === 'DALAM_PENGIRIMAN';
      }
      if (activeTab === 'SELESAI') {
        return norm === 'SELESAI (FINISH)' || o.shipping.shipping_status === 'DITERIMA';
      }
      return true;
    });
  }, [orders, activeTab]);

  // Apply search and courier filter
  const displayedOrders = useMemo(() => {
    return fulfillmentOrders.filter((o) => {
      const courierName = o.shipping?.courier_name || '';
      if (courierFilter !== 'ALL' && !courierName.toLowerCase().includes(courierFilter.toLowerCase())) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchId = (o.id || '').toLowerCase().includes(q);
        const matchName = (o.customer_snapshot?.name || '').toLowerCase().includes(q);
        const matchCity = (o.shipping?.city || '').toLowerCase().includes(q);
        const matchResi = (o.shipping?.tracking_number || '').toLowerCase().includes(q);
        const matchMotif = (o.items || []).some(
          (it) =>
            (it.sub_code || '').toLowerCase().includes(q) ||
            (it.motif_name || '').toLowerCase().includes(q)
        );
        if (!matchId && !matchName && !matchCity && !matchResi && !matchMotif) return false;
      }
      return true;
    });
  }, [fulfillmentOrders, courierFilter, searchQuery]);

  // Metrics
  const metrics = useMemo(() => {
    const packingCount = orders.filter((o) => {
      const n = normalizeOrderStatus(o.status);
      return n === 'DIBAYAR (PAID)' || n === 'DIPROSES GUDANG' || n === 'SIAP KIRIM';
    }).length;
    const inTransitCount = orders.filter((o) => normalizeOrderStatus(o.status) === 'DIKIRIM (SHIPPED)').length;
    const completedCount = orders.filter((o) => normalizeOrderStatus(o.status) === 'SELESAI (FINISH)').length;
    const totalPcsShipped = orders
      .filter((o) => {
        const n = normalizeOrderStatus(o.status);
        return n === 'DIKIRIM (SHIPPED)' || n === 'SELESAI (FINISH)';
      })
      .reduce((sum, o) => sum + o.total_qty, 0);

    return { packingCount, inTransitCount, completedCount, totalPcsShipped };
  }, [orders]);

  const handleSaveResiModal = (data: {
    tracking_number: string;
    receipt_image?: string;
    shipping_notes_receipt?: string;
  }) => {
    if (!selectedOrderForResi) return;
    const res = updateShippingDetails(
      selectedOrderForResi.id,
      {
        tracking_number: data.tracking_number,
        receipt_image: data.receipt_image,
        shipping_notes_receipt: data.shipping_notes_receipt,
        shipping_status: 'DALAM_PENGIRIMAN',
      },
      currentUser.name
    );
    if (res.success) {
      onShowToast(
        `Nomor resi berhasil diupload! Status pesanan ${selectedOrderForResi.id} otomatis beralih ke DIKIRIM (SHIPPED).`
      );
      setSelectedOrderForResi(null);
    } else {
      onShowToast(res.error || 'Gagal menyimpan data resi.');
    }
  };

  const handleResetResiModal = () => {
    if (!selectedOrderForResi) return;
    const res = resetShippingResi(selectedOrderForResi.id, currentUser.name);
    if (res.success) {
      onShowToast(
        `Data resi pesanan ${selectedOrderForResi.id} berhasil direset. Status pesanan dikembalikan ke SIAP KIRIM.`
      );
      setSelectedOrderForResi(null);
    } else {
      onShowToast(res.error || 'Gagal mereset data resi.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Submenu Navigation: Pengiriman Pesanan vs Barang Datang */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-2xl w-fit border border-slate-300/70 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveSubView('PENGIRIMAN')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeSubView === 'PENGIRIMAN'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
          }`}
        >
          <Truck className="w-4 h-4 text-blue-600" />
          <span>Pengiriman Pesanan (Logistik)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('BARANG_DATANG')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeSubView === 'BARANG_DATANG'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
          }`}
        >
          <Inbox className="w-4 h-4 text-emerald-600" />
          <span>Barang Datang (Gudang Masuk)</span>
          {pendingIncomingCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
              {pendingIncomingCount} Baru
            </span>
          )}
        </button>
      </div>

      {activeSubView === 'BARANG_DATANG' ? (
        <BarangDatangView
          onShowToast={onShowToast}
          onNavigateToProducts={onNavigateToProducts}
        />
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Manajemen Pengiriman &amp; Logistik
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Pusat operasional gudang: packing pesanan siap kirim, input nomor resi, dan cetak label pengiriman motif batik.
              </p>
            </div>
          </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-semibold">
            <Package className="w-4 h-4" />
            <span>Siap Packing &amp; Kirim</span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {metrics.packingCount} <span className="text-xs font-semibold text-slate-400">Order</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Menunggu proses gudang</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-purple-600 text-xs font-semibold">
            <Truck className="w-4 h-4" />
            <span>Dalam Perjalanan</span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {metrics.inTransitCount} <span className="text-xs font-semibold text-slate-400">Paket</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Sedang diantar kurir ekspedisi</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-emerald-600 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Terkirim &amp; Selesai</span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {metrics.completedCount} <span className="text-xs font-semibold text-slate-400">Order</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Telah diterima customer</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-blue-600 text-xs font-semibold">
            <Package className="w-4 h-4" />
            <span>Total Pcs Terkirim</span>
          </div>
          <p className="text-2xl font-black text-blue-600 mt-1">
            {metrics.totalPcsShipped.toLocaleString('id-ID')} <span className="text-xs font-semibold text-slate-500">pcs</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Motif batik terdistribusi</p>
        </div>
      </div>

      {/* Filters with Dropdown */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari No. Order, customer, kota tujuan, atau no resi..."
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 outline-none focus:border-blue-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          {/* Status Dropdown */}
          <select
            id="filter-status-pengiriman"
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as any)}
            className="w-full sm:w-56 text-xs bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:border-blue-500 cursor-pointer shadow-2xs transition-colors"
          >
            <option value="ALL">Status: Semua Pengiriman</option>
            <option value="SIAP_PACKING">Status: Siap Packing ({metrics.packingCount})</option>
            <option value="BUTUH_RESI">Status: Butuh Input Resi</option>
            <option value="DIKIRIM">Status: Dalam Perjalanan ({metrics.inTransitCount})</option>
            <option value="SELESAI">Status: Selesai / Terkirim ({metrics.completedCount})</option>
          </select>

          {/* Kurir Dropdown */}
          <select
            id="filter-kurir-pengiriman"
            value={courierFilter}
            onChange={(e) => setCourierFilter(e.target.value)}
            className="w-full sm:w-48 text-xs bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:border-blue-500 cursor-pointer shadow-2xs transition-colors"
          >
            <option value="ALL">Kurir: Semua Ekspedisi</option>
            <option value="JNE">JNE / JTR</option>
            <option value="J&T">J&amp;T Express / Cargo</option>
            <option value="SiCepat">SiCepat</option>
            <option value="Baraka">Baraka Kargo</option>
          </select>
        </div>
      </div>

      {/* Shipping Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5">No. Order &amp; Status</th>
                <th className="p-3.5">Penerima &amp; Alamat</th>
                <th className="p-3.5">Kurir &amp; Estimasi Paket</th>
                <th className="p-3.5">Picking</th>
                <th className="p-3.5">Packing</th>
                <th className="p-3.5">Upload Resi &amp; Bukti</th>
                <th className="p-3.5">Status Pengiriman</th>
                <th className="p-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400">
                    <Truck className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
                    <p className="font-semibold text-slate-600">Tidak ada pengiriman sesuai filter</p>
                  </td>
                </tr>
              ) : (
                displayedOrders.map((order) => {
                  const normStatus = normalizeOrderStatus(order.status);
                  const isDiprosesGudangOrBeyond =
                    normStatus === 'DIPROSES GUDANG' ||
                    normStatus === 'SIAP KIRIM' ||
                    normStatus === 'DIKIRIM (SHIPPED)' ||
                    normStatus === 'SELESAI (FINISH)';

                  const isPackingDone =
                    order.shipping.packing_status === 'Selesai Packing' ||
                    normStatus === 'SIAP KIRIM' ||
                    normStatus === 'DIKIRIM (SHIPPED)' ||
                    normStatus === 'SELESAI (FINISH)';

                  const hasResi = Boolean(
                    order.shipping.tracking_number && order.shipping.tracking_number.trim().length > 0
                  );

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      onClick={() => onSelectOrder(order.id)}
                    >
                      {/* Order & Status */}
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <span className="font-mono font-bold text-slate-900 hover:text-blue-600">
                            {order.id}
                          </span>
                          <div>
                            <StatusBadge status={order.status} />
                          </div>
                          <p className="text-[10px] text-slate-400">
                            {new Date(order.created_at).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                      </td>

                      {/* Recipient & Address */}
                      <td className="p-3.5 max-w-xs">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900">
                              {order.shipping.recipient_name}
                            </span>
                            <TierBadge tier={order.customer_snapshot.tier} />
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium">
                            {order.shipping.recipient_phone}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate" title={order.shipping.shipping_address}>
                            {order.shipping.city} • {order.shipping.shipping_address}
                          </p>
                        </div>
                      </td>

                      {/* Courier & Weight */}
                      <td className="p-3.5">
                        <div className="space-y-0.5">
                          <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                            {order.shipping.courier_name}
                          </span>
                          <p className="text-[11px] font-bold text-blue-600 mt-1">
                            {order.total_qty} pcs (~{(order.shipping.estimated_weight_grams / 1000).toFixed(1)} kg)
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Ongkir: Rp {order.shipping_cost.toLocaleString('id-ID')}
                          </p>
                        </div>
                      </td>

                      {/* Kolom Picking */}
                      <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                        {!canEditShipping ? (
                          <div
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-default ${getPickingBadgeClass(order.shipping.picking_status)}`}
                            title="Akses Lihat Saja (Read-Only)"
                          >
                            <span>{order.shipping.picking_status || 'Menunggu'}</span>
                            <Lock className="w-3 h-3 opacity-60" />
                          </div>
                        ) : (
                          <div className="relative inline-block w-full min-w-[130px]">
                            <select
                              id={`picking-status-${order.id}`}
                              value={order.shipping.picking_status || 'Menunggu'}
                              onChange={(e) => {
                                const nextVal = e.target.value as any;
                                const res = updateWarehouseFulfillment(
                                  order.id,
                                  { picking_status: nextVal },
                                  currentUser.name,
                                  activeRole
                                );
                                if (res.success) {
                                  if (nextVal === 'Selesai Picking') {
                                    onShowToast(`Picking selesai! Status Packing otomatis beralih ke 'Siap Packing'.`);
                                  } else {
                                    onShowToast(`Status Picking order ${order.id} diubah ke ${nextVal}`);
                                  }
                                } else {
                                  onShowToast(res.error || 'Gagal mengubah status picking');
                                }
                              }}
                              className={`w-full text-xs font-bold pl-2.5 pr-6 py-1.5 rounded-xl border outline-none cursor-pointer appearance-none shadow-2xs transition-all ${getPickingBadgeClass(order.shipping.picking_status)}`}
                            >
                              <option value="Menunggu">Menunggu</option>
                              <option value="Siap Picking">Siap Picking</option>
                              <option value="Selesai Picking">Selesai Picking</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                          </div>
                        )}
                      </td>

                      {/* Kolom Packing */}
                      <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                        {!canEditShipping ? (
                          <div
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-default ${getPackingBadgeClass(order.shipping.packing_status)}`}
                            title="Akses Lihat Saja (Read-Only)"
                          >
                            <span>{order.shipping.packing_status || 'Menunggu'}</span>
                            <Lock className="w-3 h-3 opacity-60" />
                          </div>
                        ) : (
                          <div className="relative inline-block w-full min-w-[130px]">
                            <select
                              id={`packing-status-${order.id}`}
                              value={order.shipping.packing_status || 'Menunggu'}
                              disabled={order.shipping.picking_status !== 'Selesai Picking'}
                              onChange={(e) => {
                                const nextVal = e.target.value as any;
                                if (order.shipping.picking_status !== 'Selesai Picking') {
                                  onShowToast(
                                    'Kolom packing tidak bisa diatur manual KECUALI aktivitas picking sebelumnya sudah selesai.'
                                  );
                                  return;
                                }
                                const res = updateWarehouseFulfillment(
                                  order.id,
                                  { packing_status: nextVal },
                                  currentUser.name,
                                  activeRole
                                );
                                if (res.success) {
                                  if (nextVal === 'Selesai Packing') {
                                    onShowToast(
                                      `Packing selesai! Status order ${order.id} beralih ke SIAP KIRIM dan siap upload resi.`
                                    );
                                  } else {
                                    onShowToast(`Status Packing order ${order.id} diubah ke ${nextVal}`);
                                  }
                                } else {
                                  onShowToast(res.error || 'Gagal mengubah status packing');
                                }
                              }}
                              className={`w-full text-xs font-bold pl-2.5 pr-6 py-1.5 rounded-xl border outline-none appearance-none shadow-2xs transition-all ${
                                order.shipping.picking_status !== 'Selesai Picking'
                                  ? 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200'
                                  : `cursor-pointer ${getPackingBadgeClass(order.shipping.packing_status)}`
                              }`}
                              title={
                                order.shipping.picking_status !== 'Selesai Picking'
                                  ? 'Kolom packing tidak bisa diatur manual KECUALI aktivitas picking sebelumnya sudah selesai.'
                                  : 'Atur status packing pesanan'
                              }
                            >
                              <option value="Menunggu">Menunggu</option>
                              <option value="Siap Packing">Siap Packing</option>
                              <option value="Selesai Packing">Selesai Packing</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                          </div>
                        )}
                      </td>

                      {/* Kolom Upload Resi & Bukti */}
                      <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                        {!isPackingDone ? (
                          <div
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400 bg-slate-100/80 px-2.5 py-1.5 rounded-xl font-medium"
                            title="Upload resi dapat dilakukan setelah Packing selesai (Selesai Packing)"
                          >
                            <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>Menunggu Packing Selesai</span>
                          </div>
                        ) : !canEditShipping ? (
                          hasResi ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {order.shipping.tracking_number}
                              </span>
                              {order.shipping.receipt_image && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrderForResi(order)}
                                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200 cursor-pointer"
                                  title="Lihat foto bukti struk fisik"
                                >
                                  <ImageIcon className="w-3 h-3 text-emerald-600" />
                                  <span>Struk ✓</span>
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Belum diinput</span>
                          )
                        ) : !hasResi ? (
                          <button
                            type="button"
                            onClick={() => setSelectedOrderForResi(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                            title="Upload gambar resi dan nomor resi kurir"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Resi</span>
                          </button>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {order.shipping.tracking_number}
                              </span>
                              {order.shipping.receipt_image && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrderForResi(order)}
                                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200 cursor-pointer"
                                  title="Lihat foto bukti struk fisik"
                                >
                                  <ImageIcon className="w-3 h-3 text-emerald-600" />
                                  <span>Struk ✓</span>
                                </button>
                              )}
                            </div>
                            <div className="flex items-center gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderForResi(order)}
                                className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                              >
                                Edit / Upload Ulang
                              </button>
                              <span className="text-slate-300">•</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = resetShippingResi(order.id, currentUser.name);
                                  if (res.success) {
                                    onShowToast(
                                      `Data resi pesanan ${order.id} berhasil direset. Status kembali ke SIAP KIRIM.`
                                    );
                                  } else {
                                    onShowToast(res.error || 'Gagal reset resi');
                                  }
                                }}
                                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                                title="Reset nomor resi dan foto jika keliru data"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Reset</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Shipping Status */}
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                          <Truck className="w-3 h-3 text-purple-500" />
                          {order.shipping.shipping_status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          {isDiprosesGudangOrBeyond && (
                            <button
                              type="button"
                              onClick={() => setSelectedOrderForLabel(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg shadow-2xs transition-colors cursor-pointer"
                              title="Cetak Label Pengiriman & Slip Packing (Muncul saat status Diproses Gudang)"
                            >
                              <Printer className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Label</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectOrder(order.id)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Buka Detail Order"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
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

      {/* MODAL SHIPPING LABEL */}
      {selectedOrderForLabel && (
        <ModalShippingLabel
          isOpen={!!selectedOrderForLabel}
          onClose={() => setSelectedOrderForLabel(null)}
          order={selectedOrderForLabel}
        />
      )}

      {/* MODAL UPLOAD RESI */}
      {selectedOrderForResi && (
        <ModalUploadResi
          isOpen={!!selectedOrderForResi}
          order={selectedOrderForResi}
          onClose={() => setSelectedOrderForResi(null)}
          onSave={handleSaveResiModal}
          onReset={handleResetResiModal}
        />
      )}
        </>
      )}
    </div>
  );
};
