import React, { useState, useEffect } from 'react';
import { MasterOrder, OrderStatus, PaymentMethod, normalizeOrderStatus } from '../../types';
import { useOrderStore } from '../../context/OrderContext';
import { useSettingsStore } from '../../context/SettingsContext';
import { useLogisticsStore } from '../../context/LogisticsContext';
import { generateSampleReceipt } from '../../utils/samplePaymentReceipts';
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  Phone,
  MapPin,
  Truck,
  CreditCard,
  History,
  FileText,
  Plus,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Edit2,
  Copy,
  ExternalLink,
  ChevronRight,
  Package,
  Trash2,
  Lock,
  ChevronDown,
  Upload,
  Image as ImageIcon,
  Maximize2,
  Sparkles,
  Eye,
  Save,
  Check,
  X,
  FileUp,
  Download,
  Loader2,
} from 'lucide-react';
import {
  StatusBadge,
  TierBadge,
  PaymentDeadlineBadge,
  DraftAgeBadge,
  getOrderStatusBadgeClass,
} from './OrderBadges';
import { ModalAddItemToOrder } from './ModalAddItemToOrder';
import { ModalCancelOrder } from './ModalCancelOrder';
import { ModalConfirmLockOrder } from './ModalConfirmLockOrder';
import { ModalConfirmPayment } from './ModalConfirmPayment';
import { ModalShippingLabel } from '../shipping/ModalShippingLabel';
import { ModalUploadResi } from '../shipping/ModalUploadResi';
import { SafeImage } from '../common/SafeImage';
import { uploadFileToStorage, deleteFileFromStorage } from '../../services/storageService';

interface OrderDetailViewProps {
  order: MasterOrder;
  onBack: () => void;
  onShowToast: (msg: string) => void;
  fromShipping?: boolean;
}

export const OrderDetailView: React.FC<OrderDetailViewProps> = ({
  order: initialOrder,
  onBack,
  onShowToast,
  fromShipping = false,
}) => {
  const {
    orders,
    updateOrderItemQty,
    removeOrderItem,
    updateOrderStatus,
    updateShippingDetails,
    resetShippingResi,
    recordPayment,
  } = useOrderStore();
  const { currentUser, activeRole, hasModuleAccess } = useSettingsStore();

  const canEditOrders = hasModuleAccess('orders', 'edit');
  const canEditShipping = hasModuleAccess('shipping', 'edit');
  const canEditContext = fromShipping ? canEditShipping : canEditOrders;

  const isAdminGudang = activeRole === 'Admin Gudang';
  const isSuperAdmin = activeRole === 'Super Admin';
  const isSales = activeRole === 'Sales';

  // Keep order reactive with live store updates
  const order = orders.find((o) => o.id === initialOrder.id) || initialOrder;

  const [activeTab, setActiveTab] = useState<'DETAIL' | 'HISTORY' | 'PAYMENT' | 'PENGIRIMAN'>('DETAIL');

  // Modals state
  const [isAddItemsModalOpen, setIsAddItemsModalOpen] = useState(false);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isConfirmPaymentModalOpen, setIsConfirmPaymentModalOpen] = useState(false);
  const [isShippingLabelModalOpen, setIsShippingLabelModalOpen] = useState(false);
  const [isUploadResiModalOpen, setIsUploadResiModalOpen] = useState(false);

  // Edit Ongkir state in Detail tab
  const [isEditingOngkir, setIsEditingOngkir] = useState(false);
  const [tempOngkir, setTempOngkir] = useState(order.shipping_cost);

  // Edit Resi in Shipping tab
  const [isEditingResi, setIsEditingResi] = useState(false);
  const [tempResi, setTempResi] = useState(order.shipping.tracking_number || '');

  // Logistics Store
  const { activeLogistics } = useLogisticsStore();

  // Payment Verification & Proof Upload state in Payment tab
  const [payRef, setPayRef] = useState(order.payment.payment_reference || '');
  const [payMethod, setPayMethod] = useState<PaymentMethod>(order.payment.payment_method);
  const [paymentProofImage, setPaymentProofImage] = useState<string>(order.payment.payment_proof_image || '');
  const [isProofDragging, setIsProofDragging] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);

  const handleUploadProofFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onShowToast('Hanya file gambar (JPG, PNG, WEBP) yang didukung.');
      return;
    }
    setIsUploadingProof(true);
    const res = await uploadFileToStorage({
      file,
      featureName: 'payments',
      itemId: order.id,
    });
    setIsUploadingProof(false);
    if (res.error) {
      onShowToast(res.error);
    } else if (res.path) {
      if (paymentProofImage && paymentProofImage !== res.path) {
        deleteFileFromStorage(paymentProofImage);
      }
      setPaymentProofImage(res.path);
      onShowToast('Foto bukti transfer tersimpan ke Supabase Storage!');
    }
  };

  const handleRemoveProofImage = () => {
    if (paymentProofImage) {
      deleteFileFromStorage(paymentProofImage);
      setPaymentProofImage('');
      onShowToast('Foto bukti transfer dihapus.');
    }
  };

  // Modal for previewing images full size (bukti bayar or resi)
  const [viewingImage, setViewingImage] = useState<{ url: string; title: string } | null>(null);

  // Sync payment proof image if order updates
  useEffect(() => {
    setPaymentProofImage(order.payment.payment_proof_image || '');
  }, [order.payment.payment_proof_image]);

  // Shipping & Logistics Edit state in Shipping Tab (Admin & Sales)
  const [isEditingShipping, setIsEditingShipping] = useState(false);
  const [editCourierMode, setEditCourierMode] = useState<string>(order.shipping.courier_name);
  const [editCourierName, setEditCourierName] = useState(order.shipping.courier_name);
  const [editShippingCost, setEditShippingCost] = useState(order.shipping_cost);
  const [editRecipientName, setEditRecipientName] = useState(order.shipping.recipient_name);
  const [editRecipientPhone, setEditRecipientPhone] = useState(order.shipping.recipient_phone);
  const [editShippingAddress, setEditShippingAddress] = useState(order.shipping.shipping_address);
  const [editCity, setEditCity] = useState(order.shipping.city);
  const [editPostalCode, setEditPostalCode] = useState(order.shipping.postal_code);
  const [editShippingNotes, setEditShippingNotes] = useState(order.shipping.shipping_notes || '');
  const [editIsDropship, setEditIsDropship] = useState(order.shipping.is_dropship || false);
  const [editDropshipSenderName, setEditDropshipSenderName] = useState(order.shipping.dropship_sender_name || '');
  const [editDropshipSenderPhone, setEditDropshipSenderPhone] = useState(order.shipping.dropship_sender_phone || '');

  // Reset shipping edit state from current order
  const handleStartEditShipping = () => {
    const isMatch = activeLogistics.some((l) => l.name === order.shipping.courier_name);
    setEditCourierMode(isMatch ? order.shipping.courier_name : '__CUSTOM__');
    setEditCourierName(order.shipping.courier_name);
    setEditShippingCost(order.shipping_cost);
    setEditRecipientName(order.shipping.recipient_name);
    setEditRecipientPhone(order.shipping.recipient_phone);
    setEditShippingAddress(order.shipping.shipping_address);
    setEditCity(order.shipping.city);
    setEditPostalCode(order.shipping.postal_code);
    setEditShippingNotes(order.shipping.shipping_notes || '');
    setEditIsDropship(order.shipping.is_dropship || false);
    setEditDropshipSenderName(order.shipping.dropship_sender_name || '');
    setEditDropshipSenderPhone(order.shipping.dropship_sender_phone || '');
    setIsEditingShipping(true);
  };

  const handleSaveShippingEdit = () => {
    const finalCourier = editCourierName.trim() || order.shipping.courier_name;
    const res = updateShippingDetails(
      order.id,
      {
        courier_name: finalCourier,
        shipping_cost: editShippingCost,
        recipient_name: editRecipientName.trim() || order.shipping.recipient_name,
        recipient_phone: editRecipientPhone.trim() || order.shipping.recipient_phone,
        shipping_address: editShippingAddress.trim() || order.shipping.shipping_address,
        city: editCity.trim() || order.shipping.city,
        postal_code: editPostalCode.trim() || order.shipping.postal_code,
        shipping_notes: editShippingNotes.trim(),
        is_dropship: editIsDropship,
        dropship_sender_name: editIsDropship ? editDropshipSenderName.trim() : '',
        dropship_sender_phone: editIsDropship ? editDropshipSenderPhone.trim() : '',
      },
      currentUser.name,
      activeRole
    );
    if (res.success) {
      setIsEditingShipping(false);
      onShowToast('Data pengiriman & logistik berhasil diperbarui!');
    } else {
      onShowToast(res.error || 'Gagal memperbarui data pengiriman.');
    }
  };

  // Group items by batch for VIP/Priority continuous ordering visualization
  const groupedBatches = React.useMemo(() => {
    const map = new Map<number, typeof order.items>();
    order.items.forEach((item) => {
      const b = item.batch_no || 1;
      if (!map.has(b)) map.set(b, []);
      map.get(b)!.push(item);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a - b);
  }, [order.items]);

  // Copy WhatsApp Summary
  const handleCopyWhatsApp = () => {
    const text = `*RINCIAN MASTER ORDER GROSIR BATIK ABDURRAHMAN*
No. Order: ${order.id}
Customer: ${order.customer_snapshot.name} (${order.customer_snapshot.tier})
Tanggal: ${new Date(order.created_at).toLocaleDateString('id-ID')}

*Daftar Motif:*
${order.items.map((it) => `- ${it.sub_code} (${it.motif_name}) x${it.qty} pcs = Rp ${it.subtotal.toLocaleString('id-ID')}`).join('\n')}

Total Item: ${order.total_qty} pcs
Subtotal: Rp ${order.subtotal_amount.toLocaleString('id-ID')}
Ongkos Kirim (${order.shipping.courier_name}): Rp ${order.shipping_cost.toLocaleString('id-ID')}
Diskon: Rp ${order.discount_amount.toLocaleString('id-ID')}
*TOTAL TAGIHAN: Rp ${order.grand_total.toLocaleString('id-ID')}*

Transfer ke:
BCA 8830-1928-4421 a.n Grosir Batik Abdurrahman
Batas Pembayaran: ${new Date(order.payment.payment_deadline).toLocaleString('id-ID')}
Terima kasih!`;

    navigator.clipboard.writeText(text);
    onShowToast('Format rincian pesanan WhatsApp berhasil disalin ke clipboard!');
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-base sm:text-lg font-black text-slate-900">
                {order.id}
              </span>
              <StatusBadge status={order.status} />
              <TierBadge tier={order.customer_snapshot.tier} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Dibuat oleh <span className="font-medium text-slate-700">{order.created_by}</span> • {new Date(order.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          </div>
        </div>

        {/* Dynamic Action Buttons & Super Admin Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {fromShipping ? (
            /* Di menu pengiriman, di detil pesanan: section Admin Status dihapus, disisakan Cetak Label */
            <button
              type="button"
              onClick={() => setIsShippingLabelModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
              title="Cetak Label Pengiriman & Slip Packing"
            >
              <Printer className="w-4 h-4 text-indigo-600" />
              <span>Cetak Label Pengiriman &amp; Slip Packing</span>
            </button>
          ) : !canEditContext ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Mode Akses: Hanya Lihat (View-Only)</span>
            </div>
          ) : isAdminGudang ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>Mode Akses: Admin Gudang (Hanya Lihat Pesanan)</span>
            </div>
          ) : (
            <>
              {/* Direct Super Admin Status Selector */}
              {isSuperAdmin && (
                <div className="flex items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-600 pl-1.5 whitespace-nowrap">Admin Status:</span>
                  <div className="relative">
                    <select
                      id="detail-order-status-select"
                      value={normalizeOrderStatus(order.status)}
                      onChange={(e) => {
                        const nextVal = e.target.value as OrderStatus;
                        if (nextVal === 'KUNCI & SIAP BAYAR' && normalizeOrderStatus(order.status) === 'DRAFT') {
                          setIsLockModalOpen(true);
                        } else if (nextVal === 'DIBATALKAN (CANCELED)') {
                          setIsCancelModalOpen(true);
                        } else {
                          updateOrderStatus(order.id, nextVal, `Status diubah oleh Super Admin menjadi ${nextVal}`, currentUser.name, activeRole);
                          onShowToast(`Status order berhasil diubah menjadi ${nextVal}`);
                        }
                      }}
                      className={`text-xs font-bold pl-2.5 pr-6 py-1.5 rounded-lg border outline-none cursor-pointer appearance-none shadow-2xs ${getOrderStatusBadgeClass(order.status)}`}
                      title="Super Admin dapat mengubah status pesanan kapan saja"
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
                </div>
              )}

              {/* If DRAFT */}
              {normalizeOrderStatus(order.status) === 'DRAFT' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsAddItemsModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Item (Batch)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLockModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>KUNCI &amp; SIAP BAYAR →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsCancelModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Batalkan</span>
                  </button>
                </>
              )}

              {/* If KUNCI & SIAP BAYAR */}
              {normalizeOrderStatus(order.status) === 'KUNCI & SIAP BAYAR' && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Salin WA Tagihan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(order.id, 'MENUNGGU PEMBAYARAN', 'Tagihan invoice diterbitkan. Menunggu transfer customer.', currentUser.name, activeRole);
                      onShowToast('Status order beralih ke MENUNGGU PEMBAYARAN.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Terbitkan Tagihan →</span>
                  </button>

                  <button
                    type="button"
                    id="btn-confirm-payment-kunci"
                    onClick={() => setIsConfirmPaymentModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Konfirmasi Pembayaran (PAID) →</span>
                  </button>

                  {/* Hanya Super Admin yang bisa batalkan setelah Kunci & Siap Bayar */}
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsCancelModalOpen(true)}
                      className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl cursor-pointer"
                    >
                      Batalkan
                    </button>
                  )}
                </>
              )}

              {/* If MENUNGGU PEMBAYARAN */}
              {normalizeOrderStatus(order.status) === 'MENUNGGU PEMBAYARAN' && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin WA Invoice</span>
                  </button>

                  <button
                    type="button"
                    id="btn-confirm-payment-header"
                    onClick={() => setIsConfirmPaymentModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Konfirmasi Pembayaran (PAID) →</span>
                  </button>

                  {/* Hanya Super Admin yang bisa batalkan setelah Kunci & Siap Bayar */}
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsCancelModalOpen(true)}
                      className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl cursor-pointer"
                    >
                      Batalkan
                    </button>
                  )}
                </>
              )}

              {/* If DIBAYAR (PAID) */}
              {normalizeOrderStatus(order.status) === 'DIBAYAR (PAID)' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsShippingLabelModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Cetak Label &amp; Slip</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(order.id, 'DIPROSES GUDANG', 'Pesanan masuk ke antrian gudang.', currentUser.name, activeRole);
                      onShowToast('Status order dialihkan ke DIPROSES GUDANG.');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <Package className="w-4 h-4" />
                    <span>Mulai Proses di Gudang →</span>
                  </button>
                </>
              )}

              {/* If DIPROSES GUDANG */}
              {normalizeOrderStatus(order.status) === 'DIPROSES GUDANG' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsShippingLabelModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Cetak Packing Slip</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(order.id, 'SIAP KIRIM', 'Pesanan telah selesai dipacking dan siap diserahkan ke kurir.', currentUser.name, activeRole);
                      onShowToast('Status order beralih ke SIAP KIRIM.');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tandai Siap Kirim →</span>
                  </button>
                </>
              )}

              {/* If SIAP KIRIM */}
              {normalizeOrderStatus(order.status) === 'SIAP KIRIM' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsShippingLabelModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Cetak Label Pengiriman</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUploadResiModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Upload Resi &amp; Kirim (SHIPPED) →</span>
                  </button>
                </>
              )}

              {/* If DIKIRIM (SHIPPED) - Flow F */}
              {normalizeOrderStatus(order.status) === 'DIKIRIM (SHIPPED)' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsShippingLabelModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Cetak Label</span>
                  </button>

                  {/* Flow F: Tombol Barang Diterima di order pesanan */}
                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(
                        order.id,
                        'SELESAI (FINISH)',
                        `Barang telah diterima oleh customer, dikonfirmasi oleh ${currentUser.name} (${activeRole})`,
                        currentUser.name,
                        activeRole
                      );
                      onShowToast('Barang Diterima: Status pesanan berhasil diselesaikan (FINISH)!');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                    title="Klik saat customer telah menerima barang"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Konfirmasi Barang Diterima (Selesai)</span>
                  </button>
                </>
              )}
            </>
          )}

          {/* Cetak untuk status SELESAI / BATAL atau Admin Gudang jika paket siap cetak */}
          {((normalizeOrderStatus(order.status) === 'SELESAI (FINISH)' || normalizeOrderStatus(order.status) === 'DIBATALKAN (CANCELED)') ||
            (isAdminGudang && order.status !== 'DRAFT')) && (
            <button
              type="button"
              onClick={() => setIsShippingLabelModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Cetak Label / Slip</span>
            </button>
          )}
        </div>
      </div>

      {/* Highlights Bar: Customer, Total Qty, Total Amount, Usia Draft */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
            <User className="w-3.5 h-3.5" />
            <span>Customer</span>
          </div>
          <p className="text-sm font-bold text-slate-900 mt-1 truncate">
            {order.customer_snapshot.name}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {order.customer_snapshot.store_name || order.customer_snapshot.phone}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
            <Package className="w-3.5 h-3.5" />
            <span>Total Kuantitas</span>
          </div>
          <p className="text-sm font-extrabold text-blue-600 mt-1">
            {order.total_qty} pcs <span className="text-xs font-normal text-slate-500">({order.items.length} motif)</span>
          </p>
          <p className="text-xs text-slate-500">
            Est. Berat: {(order.shipping.estimated_weight_grams / 1000).toFixed(1)} kg
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Total Tagihan</span>
          </div>
          <p className="text-sm font-black text-slate-900 mt-1">
            Rp {order.grand_total.toLocaleString('id-ID')}
          </p>
          <p className="text-xs text-slate-500">
            {order.payment.payment_method}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>Usia Draft / Invoice</span>
          </div>
          <div className="mt-1">
            <DraftAgeBadge
              createdAtStr={order.created_at}
              status={order.status}
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Dibuat: {new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* 4 Tabs Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center border-b border-slate-200 px-4 bg-slate-50/70 overflow-x-auto">
          {[
            { id: 'DETAIL', label: '1. Detail & Daftar Item', count: order.items.length },
            { id: 'HISTORY', label: '2. Histori & Audit Trail', count: order.history.length },
            { id: 'PAYMENT', label: '3. Status & Bukti Bayar' },
            { id: 'PENGIRIMAN', label: '4. Pengiriman & Logistik' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3.5 px-4 text-xs font-bold whitespace-nowrap transition-colors relative flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'text-blue-600 bg-white'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                    activeTab === tab.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
              )}
            </button>
          ))}
        </div>

        {/* TAB 1: DETAIL ITEM ORDER */}
        {activeTab === 'DETAIL' && (
          <div className="p-6 space-y-6">
            {/* DRAFT Live Sales Edit Notification Banner */}
            {normalizeOrderStatus(order.status) === 'DRAFT' && (
              <div className="p-3.5 bg-blue-50/90 border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-900 shadow-2xs">
                <div className="flex items-start sm:items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse mt-0.5 sm:mt-0 shrink-0" />
                  <div>
                    <p className="font-bold text-blue-950">Mode DRAFT Sales Aktif</p>
                    <p className="text-blue-700 text-[11px]">
                      Sales masih dapat mengedit, menambah kuantitas (+/-), atau menghapus motif. Stok siap jual tersinkronisasi otomatis.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLockModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs shrink-0 cursor-pointer text-xs"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>KUNCI &amp; SIAP BAYAR</span>
                </button>
              </div>
            )}

            {/* VIP / Priority Incremental Batch Information */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Daftar Item Motif yang Dipesan
                </h3>
                <p className="text-xs text-slate-500">
                  Semua stok motif telah dipotong otomatis pada tingkat Master Produk saat DRAFT.
                </p>
              </div>

              {normalizeOrderStatus(order.status) === 'DRAFT' && !isAdminGudang && (
                <button
                  type="button"
                  onClick={() => setIsAddItemsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors cursor-pointer border border-blue-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Tambah Batch Item</span>
                </button>
              )}
            </div>

            {/* Render Batches */}
            <div className="space-y-4">
              {groupedBatches.map(([batchNo, batchItems]) => {
                const firstItem = batchItems[0];
                const batchTotalPcs = batchItems.reduce((s, it) => s + it.qty, 0);
                const batchSubtotal = batchItems.reduce((s, it) => s + it.subtotal, 0);
                const canEditBatchItems = normalizeOrderStatus(order.status) === 'DRAFT' && !isAdminGudang && canEditOrders;

                return (
                  <div
                    key={batchNo}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs"
                  >
                    {/* Batch Header */}
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-blue-100 text-blue-800">
                          Batch {batchNo}
                        </span>
                        <span className="font-semibold text-slate-700">
                          Ditambahkan oleh {firstItem.added_by}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500">
                          {new Date(firstItem.added_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>
                      <div className="font-bold text-slate-700">
                        {batchTotalPcs} pcs (Rp {batchSubtotal.toLocaleString('id-ID')})
                      </div>
                    </div>

                    {/* Batch Items Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50/50 text-slate-500 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="p-3">Motif Batik</th>
                            <th className="p-3">Subkode</th>
                            <th className="p-3">Model Parent</th>
                            <th className="p-3 text-right">Harga Satuan</th>
                            <th className="p-3 text-right">Kuantitas</th>
                            <th className="p-3 text-right">Subtotal</th>
                            {canEditBatchItems && <th className="p-3 text-center">Aksi</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {batchItems.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                                    <SafeImage src={item.image} alt={item.motif_name} className="w-full h-full object-cover" />
                                  </div>
                                  <span className="font-bold text-slate-900">
                                    {item.motif_name}
                                  </span>
                                </div>
                              </td>
                              <td className="p-3 font-mono font-bold text-blue-600">
                                {item.sub_code}
                              </td>
                              <td className="p-3 text-slate-500">
                                {item.model_name}
                              </td>
                              <td className="p-3 text-right text-slate-700 font-medium">
                                Rp {item.unit_price.toLocaleString('id-ID')}
                              </td>
                              <td className="p-3 text-right">
                                {canEditBatchItems ? (
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (item.qty > 1) {
                                          const res = updateOrderItemQty(order.id, item.id, item.qty - 1, currentUser.name);
                                          if (!res.success) onShowToast(res.error || 'Gagal mengubah kuantitas');
                                        } else {
                                          const res = removeOrderItem(order.id, item.id, currentUser.name);
                                          if (res.success) onShowToast(`Item ${item.motif_name} dihapus dari order & stok dikembalikan.`);
                                        }
                                      }}
                                      className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs cursor-pointer border border-slate-300 transition-colors"
                                      title="Kurangi kuantitas (kembalikan 1 pcs ke stok)"
                                    >
                                      -
                                    </button>
                                    <span className="font-black text-slate-900 min-w-[26px] text-center text-xs">
                                      {item.qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = updateOrderItemQty(order.id, item.id, item.qty + 1, currentUser.name);
                                        if (!res.success) {
                                          onShowToast(res.error || 'Gagal menambah kuantitas (stok siap jual tidak mencukupi)');
                                        }
                                      }}
                                      className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs cursor-pointer border border-slate-300 transition-colors"
                                      title="Tambah kuantitas (potong 1 pcs dari stok)"
                                    >
                                      +
                                    </button>
                                    <span className="text-[10px] text-slate-400 font-medium">pcs</span>
                                  </div>
                                ) : (
                                  <span className="font-extrabold text-slate-900">{item.qty} pcs</span>
                                )}
                              </td>
                              <td className="p-3 text-right font-bold text-blue-600">
                                Rp {item.subtotal.toLocaleString('id-ID')}
                              </td>
                              {canEditBatchItems && (
                                <td className="p-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (order.items.length === 1) {
                                        if (!window.confirm('Ini adalah item terakhir dalam order. Menghapus item ini akan mengembalikan stok. Lanjutkan?')) {
                                          return;
                                        }
                                      }
                                      const res = removeOrderItem(order.id, item.id, currentUser.name);
                                      if (res.success) {
                                        onShowToast(`Item ${item.motif_name} (${item.sub_code}) berhasil dihapus dan stok dikembalikan!`);
                                      } else {
                                        onShowToast(res.error || 'Gagal menghapus item');
                                      }
                                    }}
                                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Hapus produk dari orderan draft (stok kembali)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Financial Summary & Address Snapshot Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              {/* Snapshot Alamat Pengiriman */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    <span>Snapshot Alamat Pengiriman</span>
                  </div>
                  {order.shipping.is_dropship && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                      DROPSHIP
                    </span>
                  )}
                </div>

                {order.shipping.is_dropship && (
                  <div className="p-2.5 bg-blue-50/80 border border-blue-200 rounded-lg text-[11px] text-blue-900 space-y-0.5">
                    <span className="font-bold block text-[10px] uppercase text-blue-700">Pengirim (Dropship):</span>
                    <p className="font-semibold">{order.shipping.dropship_sender_name} ({order.shipping.dropship_sender_phone})</p>
                  </div>
                )}

                <div className="space-y-1 text-slate-700">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Penerima:</span>
                  <p className="font-bold text-slate-900">{order.shipping.recipient_name} ({order.shipping.recipient_phone})</p>
                  <p className="leading-relaxed">{order.shipping.shipping_address}</p>
                  <p className="font-semibold text-slate-800">{order.shipping.city} {order.shipping.postal_code}</p>
                  <div className="pt-2 flex items-center gap-2 text-[11px]">
                    <span className="text-slate-500">Kurir:</span>
                    <span className="font-bold bg-white px-2 py-0.5 rounded border border-slate-200">{order.shipping.courier_name}</span>
                  </div>
                </div>
              </div>

              {/* Ringkasan Total Tagihan */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold text-slate-800 border-b border-slate-200 pb-2">
                  <span>Rincian Pembayaran</span>
                  <span className="text-[11px] font-normal text-slate-500">Status: {order.payment.payment_status}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Subtotal ({order.total_qty} pcs):</span>
                  <span className="font-semibold text-slate-800">Rp {order.subtotal_amount.toLocaleString('id-ID')}</span>
                </div>

                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Potongan / Diskon:</span>
                    <span>-Rp {order.discount_amount.toLocaleString('id-ID')}</span>
                  </div>
                )}

                {/* Ongkir with editable inline control */}
                <div className="flex justify-between items-center text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span>Biaya Ongkir:</span>
                    {(order.status === 'DRAFT' || order.status === 'SIAP_PROSES') && !isAdminGudang && canEditOrders && (
                      <button
                        type="button"
                        onClick={() => setIsEditingOngkir(!isEditingOngkir)}
                        className="text-[10px] text-blue-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <Edit2 className="w-2.5 h-2.5" />
                        <span>{isEditingOngkir ? 'Tutup' : 'Ubah'}</span>
                      </button>
                    )}
                  </div>
                  {isEditingOngkir ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={tempOngkir}
                        onChange={(e) => setTempOngkir(parseInt(e.target.value, 10) || 0)}
                        className="w-24 text-xs font-bold p-1 bg-white border border-blue-400 rounded outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateShippingDetails(order.id, { shipping_cost: tempOngkir }, currentUser.name);
                          setIsEditingOngkir(false);
                          onShowToast('Biaya ongkir berhasil diperbarui.');
                        }}
                        className="px-2 py-1 bg-blue-600 text-white rounded text-[10px] font-bold"
                      >
                        Simpan
                      </button>
                    </div>
                  ) : (
                    <span className="font-semibold text-slate-800">
                      Rp {order.shipping_cost.toLocaleString('id-ID')}
                    </span>
                  )}
                </div>

                <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="text-blue-600">Rp {order.grand_total.toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AUDIT HISTORY TIMELINE */}
        {activeTab === 'HISTORY' && (
          <div className="p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Audit Trail &amp; Catatan Perubahan Stok
              </h3>
              <p className="text-xs text-slate-500">
                Setiap tindakan, penambahan item, perubahan status, dan pemotongan/pemulihan stok dicatat secara permanen dengan tanggal dan jam.
              </p>
            </div>

            <div className="relative pl-6 border-l-2 border-slate-200 space-y-6 pt-2">
              {order.history.map((hist) => (
                <div key={hist.id} className="relative group">
                  {/* Timeline Dot */}
                  <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-blue-600 group-hover:scale-110 transition-transform" />

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">
                          {hist.user_name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-700">
                          {hist.user_role}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 text-blue-800">
                          {hist.action_type}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(hist.timestamp).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' })}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {hist.description}
                    </p>

                    {hist.stock_impact && (
                      <div className="mt-2 p-2 rounded-lg bg-blue-50/70 border border-blue-200 text-[11px] text-blue-900 flex items-start gap-2">
                        <span className="font-bold shrink-0">Dampak Stok:</span>
                        <span>{hist.stock_impact}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PAYMENT & PROOF */}
        {activeTab === 'PAYMENT' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Payment Info & Official Accounts */}
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Informasi Tagihan Pembayaran
                    </h4>
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {order.payment.payment_status}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Nominal Tagihan:</p>
                    <p className="text-2xl font-black text-slate-900">
                      Rp {order.grand_total.toLocaleString('id-ID')}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Metode Bayar:</span>
                      <span className="font-semibold text-slate-800">{order.payment.payment_method}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Batas Waktu Pembayaran:</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(order.payment.payment_deadline).toLocaleString('id-ID')}
                      </span>
                    </div>
                    {order.payment.paid_at && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Waktu Pembayaran:</span>
                        <span className="font-semibold">{new Date(order.payment.paid_at).toLocaleString('id-ID')}</span>
                      </div>
                    )}
                    {order.payment.verified_by && (
                      <div className="flex justify-between text-slate-600">
                        <span>Diverifikasi Oleh:</span>
                        <span className="font-semibold">{order.payment.verified_by}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bank Account Details */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-blue-950 text-white space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Rekening Resmi Grosir Batik Abdurrahman</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                      Pusat Solo
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Bank Central Asia (BCA)</p>
                    <p className="font-mono text-lg font-bold tracking-wider text-amber-300 mt-0.5">
                      8830-1928-4421
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5">a.n Grosir Batik Abdurrahman</p>
                  </div>
                </div>

                {/* Payment proof current preview if available */}
                {paymentProofImage && (
                  <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Bukti Pembayaran Terlampir
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setViewingImage({
                            url: paymentProofImage,
                            title: `Bukti Bayar - ${order.id} (${order.customer_snapshot.name})`,
                          })
                        }
                        className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Lihat Gambar Penuh
                      </button>
                    </div>
                    <div className="relative group rounded-lg overflow-hidden border border-emerald-300 bg-white max-h-48 flex items-center justify-center">
                      <SafeImage
                        src={paymentProofImage}
                        alt="Bukti Bayar"
                        className="max-h-48 w-full object-contain cursor-pointer transition-transform group-hover:scale-102"
                        onClick={() =>
                          setViewingImage({
                            url: paymentProofImage,
                            title: `Bukti Bayar - ${order.id}`,
                          })
                        }
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 pointer-events-none">
                        <span className="text-white text-xs font-bold bg-black/60 px-2 py-1 rounded">
                          Klik untuk memperbesar
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Upload & Verifikasi Bukti Bayar Form */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Upload &amp; Verifikasi Bukti Pembayaran
                    </h4>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold">
                    Admin &amp; Sales
                  </span>
                </div>

                <div className="space-y-3.5">
                  {/* File Upload Area */}
                  <div>
                    <label className="font-bold text-slate-700 flex items-center justify-between mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-blue-600" />
                        Unggah Foto / Screenshot Bukti Transfer
                      </span>
                      {paymentProofImage && (
                        <button
                          type="button"
                          onClick={handleRemoveProofImage}
                          className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </label>

                    {isUploadingProof ? (
                      <div className="border-2 border-dashed border-blue-400 rounded-xl p-6 text-center bg-blue-50/50 flex flex-col items-center justify-center">
                        <Loader2 className="w-7 h-7 text-blue-600 animate-spin mb-1.5" />
                        <p className="font-semibold text-blue-800 text-xs">Mengunggah ke Supabase Storage "master-batik"...</p>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsProofDragging(true);
                        }}
                        onDragLeave={() => setIsProofDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsProofDragging(false);
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            handleUploadProofFile(file);
                          }
                        }}
                        className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors cursor-pointer ${
                          isProofDragging
                            ? 'border-blue-500 bg-blue-50/50'
                            : 'border-slate-300 hover:border-blue-400 bg-slate-50/60'
                        }`}
                        onClick={() => document.getElementById('payment-proof-file-input')?.click()}
                      >
                        <input
                          id="payment-proof-file-input"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleUploadProofFile(file);
                            }
                          }}
                        />
                        <FileUp className="w-7 h-7 text-slate-400 mx-auto mb-1.5" />
                        <p className="font-semibold text-slate-700 text-xs">
                          Klik untuk upload foto struk atau seret file ke sini
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Mendukung format JPG, PNG, WEBP (Tersimpan aman di Supabase Storage)
                        </p>
                      </div>
                    )}

                    {/* Quick Preset Buttons for Instant Testing */}
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">Contoh Cepat:</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const sample = generateSampleReceipt('BCA', order.id, order.grand_total, order.customer_snapshot.name);
                            setPaymentProofImage(sample);
                            setPayMethod('Transfer BCA');
                            setPayRef(`BCA-${Math.floor(100000 + Math.random() * 900000)}`);
                            onShowToast('Bukti transfer BCA otomatis diisi!');
                          }}
                          className="px-2 py-0.5 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded font-semibold text-[10px] cursor-pointer transition-colors"
                        >
                          + Struk BCA
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const sample = generateSampleReceipt('MANDIRI', order.id, order.grand_total, order.customer_snapshot.name);
                            setPaymentProofImage(sample);
                            setPayMethod('Transfer Mandiri');
                            setPayRef(`MDR-${Math.floor(100000 + Math.random() * 900000)}`);
                            onShowToast('Bukti transfer Mandiri otomatis diisi!');
                          }}
                          className="px-2 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded font-semibold text-[10px] cursor-pointer transition-colors"
                        >
                          + Struk Mandiri
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const sample = generateSampleReceipt('QRIS', order.id, order.grand_total, order.customer_snapshot.name);
                            setPaymentProofImage(sample);
                            setPayMethod('QRIS');
                            setPayRef(`QRIS-${Math.floor(100000 + Math.random() * 900000)}`);
                            onShowToast('Bukti pembayaran QRIS otomatis diisi!');
                          }}
                          className="px-2 py-0.5 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded font-semibold text-[10px] cursor-pointer transition-colors"
                        >
                          + QRIS Sukses
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Metode Pembayaran:</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 mt-1 outline-none focus:border-blue-500 font-medium"
                    >
                      <option value="Transfer BCA">Transfer BCA</option>
                      <option value="Transfer Mandiri">Transfer Mandiri</option>
                      <option value="Transfer BRI">Transfer BRI</option>
                      <option value="QRIS">QRIS</option>
                      <option value="COD">Cash On Delivery (COD)</option>
                      <option value="Tempo VIP (14 Hari)">Tempo VIP (14 Hari)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Nomor Referensi / No. Bukti Transfer:</label>
                    <input
                      type="text"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="Contoh: BCA-992019482 / Ref ID 88402"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 mt-1 outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-[11px] text-blue-800 space-y-1">
                    <p className="font-bold">Aturan Pemotongan Stok:</p>
                    <p>
                      Stok sudah dipotong sejak order DRAFT dibuat. Status PAID ini <strong>TIDAK AKAN</strong> memotong stok untuk kedua kalinya.
                    </p>
                  </div>

                  {isAdminGudang || !canEditOrders ? (
                    <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-medium text-center">
                      Role Anda tidak memiliki izin edit untuk memverifikasi atau mencatat pembayaran.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!paymentProofImage && !payRef.trim()) {
                            onShowToast('Silakan lampirkan foto bukti atau nomor referensi.');
                            return;
                          }
                          const res = recordPayment(
                            order.id,
                            {
                              payment_method: payMethod,
                              payment_reference: payRef.trim() || 'TRF-UPLOAD',
                              payment_proof_image: paymentProofImage,
                              amount: order.grand_total,
                              isVerified: false,
                            },
                            currentUser.name,
                            activeRole
                          );
                          if (res.success) {
                            onShowToast('Bukti pembayaran berhasil disimpan! Menunggu verifikasi.');
                          } else {
                            onShowToast(res.error || 'Gagal menyimpan bukti pembayaran.');
                          }
                        }}
                        className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl border border-slate-300 transition-colors flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                      >
                        <Save className="w-4 h-4 text-slate-600" />
                        <span>Simpan Bukti Saja</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const res = recordPayment(
                            order.id,
                            {
                              payment_method: payMethod,
                              payment_reference: payRef.trim() || 'TRF-VERIFIED',
                              payment_proof_image: paymentProofImage || undefined,
                              amount: order.grand_total,
                              isVerified: true,
                            },
                            currentUser.name,
                            activeRole
                          );
                          if (res.success) {
                            onShowToast('Pembayaran berhasil diverifikasi dan status diubah menjadi PAID!');
                          } else {
                            onShowToast(res.error || 'Gagal verifikasi pembayaran.');
                          }
                        }}
                        className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verifikasi LUNAS (PAID)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PENGIRIMAN & LOGISTIK */}
        {activeTab === 'PENGIRIMAN' && (
          <div className="p-6 space-y-6">
            {/* Header with Edit Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Pengiriman &amp; Ekspedisi Logistik
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Kelola opsi kurir, tarif ongkos kirim, alamat tujuan, nomor resi, dan status pengiriman paket.
                  </p>
                </div>
              </div>

              {!isAdminGudang && order.status !== 'BATAL' && !isEditingShipping && canEditContext && (
                <button
                  type="button"
                  onClick={handleStartEditShipping}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 text-xs self-start sm:self-auto cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Pengiriman &amp; Logistik</span>
                </button>
              )}

              {isEditingShipping && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold bg-amber-100 text-amber-900 px-2 py-1 rounded-md border border-amber-300">
                    Mode Edit Aktif
                  </span>
                </div>
              )}
            </div>

            {/* IF EDITING SHIPPING IS ACTIVE: SHOW COMPLETE EDIT FORM */}
            {isEditingShipping ? (
              <div className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg space-y-5 animate-fade-in text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Edit2 className="w-4 h-4 text-blue-600" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Form Edit Data Pengiriman &amp; Logistik
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Perubahan langsung tercatat di riwayat pesanan
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Left Column: Courier & Cost */}
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-blue-600" />
                        Pilihan Ekspedisi &amp; Ongkir
                      </h5>

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">
                          Pilihan Jenis Logistik <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={editCourierMode}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditCourierMode(val);
                            if (val === '__CUSTOM__') {
                              if (activeLogistics.some((l) => l.name === editCourierName)) {
                                setEditCourierName('');
                              }
                            } else {
                              const match = activeLogistics.find((l) => l.name === val);
                              if (match) {
                                setEditCourierName(match.name);
                                if (match.default_cost > 0) {
                                  setEditShippingCost(match.default_cost);
                                }
                              }
                            }
                          }}
                          className="w-full bg-white border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 font-medium cursor-pointer"
                        >
                          <optgroup label="Ekspedisi Terdaftar (Master Logistik)">
                            {activeLogistics.map((l) => (
                              <option key={l.id} value={l.name}>
                                {l.name} ({l.service_type}){l.default_cost > 0 ? ` - Acuan: Rp ${l.default_cost.toLocaleString('id-ID')}` : ''}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Pilihan Bebas">
                            <option value="__CUSTOM__">⚡ CUSTOM (Isi Bebas Kurir &amp; Tarif)</option>
                          </optgroup>
                        </select>
                      </div>

                      {/* Custom Courier Input if CUSTOM chosen */}
                      {editCourierMode === '__CUSTOM__' && (
                        <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl space-y-1.5">
                          <label className="font-bold text-purple-900 block text-[11px]">
                            Nama Logistik Custom <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={editCourierName}
                            onChange={(e) => setEditCourierName(e.target.value)}
                            placeholder="Contoh: Baraka Express Solo, Travel Joglosemar, dsb."
                            className="w-full bg-white border border-purple-300 rounded-lg p-2 outline-none focus:border-purple-600 font-medium"
                          />
                        </div>
                      )}

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">
                          Biaya Ongkir (Rp) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={editShippingCost}
                          onChange={(e) => setEditShippingCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                          className="w-full bg-white border border-slate-300 rounded-lg p-2.5 outline-none focus:border-blue-500 font-bold text-slate-900"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">
                          Mengubah ongkir akan otomatis memperbarui total tagihan pembayaran (Grand Total).
                        </p>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Catatan Pengiriman / Ekspedisi:</label>
                        <textarea
                          rows={2}
                          value={editShippingNotes}
                          onChange={(e) => setEditShippingNotes(e.target.value)}
                          placeholder="Instruksi khusus, packing kayu, fragile, dsb..."
                          className="w-full bg-white border border-slate-300 rounded-lg p-2 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Recipient & Dropship */}
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                        <User className="w-4 h-4 text-blue-600" />
                        Data Penerima &amp; Alamat Tujuan
                      </h5>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Nama Penerima:</label>
                          <input
                            type="text"
                            value={editRecipientName}
                            onChange={(e) => setEditRecipientName(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">No. Telp Penerima:</label>
                          <input
                            type="text"
                            value={editRecipientPhone}
                            onChange={(e) => setEditRecipientPhone(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Alamat Pengiriman Lengkap:</label>
                        <textarea
                          rows={2}
                          value={editShippingAddress}
                          onChange={(e) => setEditShippingAddress(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg p-2 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Kota / Kabupaten:</label>
                          <input
                            type="text"
                            value={editCity}
                            onChange={(e) => setEditCity(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Kode Pos:</label>
                          <input
                            type="text"
                            value={editPostalCode}
                            onChange={(e) => setEditPostalCode(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {/* Dropship Options */}
                      <div className="pt-2 border-t border-slate-200">
                        <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                          <input
                            type="checkbox"
                            checked={editIsDropship}
                            onChange={(e) => setEditIsDropship(e.target.checked)}
                            className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                          />
                          <span>Kirim Sebagai Dropship</span>
                        </label>

                        {editIsDropship && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2.5 p-3 bg-blue-50/70 border border-blue-200 rounded-xl">
                            <div>
                              <label className="font-semibold text-blue-900 block mb-1">Nama Pengirim (Dropshipper):</label>
                              <input
                                type="text"
                                value={editDropshipSenderName}
                                onChange={(e) => setEditDropshipSenderName(e.target.value)}
                                placeholder="Toko Batik Anda"
                                className="w-full bg-white border border-blue-300 rounded-lg p-2 outline-none focus:border-blue-600"
                              />
                            </div>
                            <div>
                              <label className="font-semibold text-blue-900 block mb-1">No Telp Pengirim:</label>
                              <input
                                type="text"
                                value={editDropshipSenderPhone}
                                onChange={(e) => setEditDropshipSenderPhone(e.target.value)}
                                placeholder="08123456789"
                                className="w-full bg-white border border-blue-300 rounded-lg p-2 outline-none focus:border-blue-600"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Edit Form Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsEditingShipping(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveShippingEdit}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Perubahan Pengiriman</span>
                  </button>
                </div>
              </div>
            ) : (
              /* READ-ONLY SHIPPING DISPLAY */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Shipping Details */}
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-slate-900">
                      <Truck className="w-4 h-4 text-blue-600" />
                      <span>Detail Ekspedisi &amp; Resi</span>
                    </div>
                    <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                      {order.shipping.shipping_status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {order.shipping.is_dropship && (
                      <div className="p-2.5 bg-blue-50/80 border border-blue-200 rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold text-blue-900">
                          <span>Mode Dropship Aktif</span>
                          <span className="text-[10px] bg-blue-200 text-blue-800 px-1.5 py-0.5 rounded font-bold">DROPSHIP</span>
                        </div>
                        <p className="text-[11px] text-blue-800">
                          Nama Pengirim: <strong>{order.shipping.dropship_sender_name}</strong>
                        </p>
                        <p className="text-[11px] text-blue-800">
                          Nomor Telp: <strong>{order.shipping.dropship_sender_phone}</strong>
                        </p>
                      </div>
                    )}

                    <div className="flex justify-between">
                      <span className="text-slate-500">Ekspedisi Kurir:</span>
                      <span className="font-bold text-slate-800">{order.shipping.courier_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Penerima Paket:</span>
                      <span className="font-bold text-slate-800">
                        {order.shipping.recipient_name} ({order.shipping.recipient_phone})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Alamat Kirim:</span>
                      <span className="font-medium text-slate-800 text-right max-w-[220px]">
                        {order.shipping.shipping_address}, {order.shipping.city} {order.shipping.postal_code}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Kuantitas:</span>
                      <span className="font-bold text-slate-800">{order.total_qty} pcs</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Estimasi Berat Paket:</span>
                      <span className="font-bold text-slate-800">{(order.shipping.estimated_weight_grams / 1000).toFixed(1)} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Biaya Ongkir:</span>
                      <span className="font-bold text-slate-800">Rp {order.shipping_cost.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                      <span className="text-slate-500 font-semibold">Nomor Resi Pelacakan:</span>
                      {order.shipping.tracking_number ? (
                        <span className="font-mono font-black text-blue-600 text-sm bg-white px-2 py-0.5 rounded border border-blue-200">
                          {order.shipping.tracking_number}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Belum diinput</span>
                      )}
                    </div>

                    {/* Foto Bukti Resi Preview if uploaded */}
                    {order.shipping.receipt_image && (
                      <div className="pt-2 border-t border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-semibold block">Foto Bukti Resi / Paket:</span>
                          <button
                            type="button"
                            onClick={() =>
                              setViewingImage({
                                url: order.shipping.receipt_image!,
                                title: `Foto Bukti Resi - ${order.id} (${order.shipping.courier_name})`,
                              })
                            }
                            className="text-[10px] text-blue-600 hover:underline font-semibold cursor-pointer"
                          >
                            Lihat Penuh
                          </button>
                        </div>
                        <div
                          className="w-36 h-24 rounded-lg border border-slate-200 overflow-hidden bg-white cursor-pointer hover:border-blue-400 transition-colors"
                          onClick={() =>
                            setViewingImage({
                              url: order.shipping.receipt_image!,
                              title: `Foto Bukti Resi - ${order.id}`,
                            })
                          }
                        >
                          <SafeImage
                            src={order.shipping.receipt_image}
                            alt="Bukti Resi"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}

                    {order.shipping.shipping_notes_receipt && (
                      <div className="p-2 bg-slate-100 rounded-lg text-[11px] text-slate-600 italic">
                        Catatan Resi: {order.shipping.shipping_notes_receipt}
                      </div>
                    )}
                    {order.shipping.shipping_notes && (
                      <div className="p-2 bg-blue-50/60 rounded-lg text-[11px] text-blue-800">
                        Catatan Pengiriman: {order.shipping.shipping_notes}
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setIsShippingLabelModalOpen(true)}
                      className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-800 font-bold rounded-xl border border-slate-200 shadow-2xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-slate-500" />
                      <span>Preview &amp; Cetak Label Pengiriman / Packing Slip</span>
                    </button>
                  </div>
                </div>

                {/* Upload Resi Section (Accessible to Admin Gudang & Super Admin) */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900">
                      Upload &amp; Pengelolaan Resi Pengiriman
                    </h4>
                    {order.shipping.tracking_number && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        Resi Tersedia
                      </span>
                    )}
                  </div>

                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    Sesuai alur operasional: Admin Gudang dapat mengupload nomor resi dan foto bukti fisik paket. Mengupload resi akan otomatis mengubah status menjadi <strong>DIKIRIM (SHIPPED)</strong>.
                  </p>

                  {canEditContext ? (
                    <div className="space-y-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsUploadResiModalOpen(true)}
                        className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Truck className="w-4 h-4" />
                        <span>{order.shipping.tracking_number ? 'Ubah / Upload Ulang Bukti Resi' : 'Upload Nomor Resi & Foto Bukti →'}</span>
                      </button>

                      {order.shipping.tracking_number && (isSuperAdmin || isAdminGudang) && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = resetShippingResi(order.id, currentUser.name);
                            if (res.success) {
                              onShowToast('Nomor resi dan foto bukti berhasil direset. Status kembali ke SIAP KIRIM.');
                            } else {
                              onShowToast(res.error || 'Gagal reset resi.');
                            }
                          }}
                          className="w-full py-2 text-rose-600 hover:bg-rose-50 font-semibold rounded-xl border border-rose-200 transition-colors text-xs cursor-pointer"
                        >
                          Reset Nomor Resi
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-medium text-center">
                      Akses Lihat Saja (Read-Only) - Tidak dapat mengunggah atau mengubah resi pengiriman.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODALS */}
      {isAddItemsModalOpen && (
        <ModalAddItemToOrder
          isOpen={isAddItemsModalOpen}
          onClose={() => setIsAddItemsModalOpen(false)}
          order={order}
          onSuccess={() => {
            setIsAddItemsModalOpen(false);
            onShowToast('Batch item baru berhasil ditambahkan ke Master Order & stok siap jual terpotong!');
          }}
        />
      )}

      {isLockModalOpen && (
        <ModalConfirmLockOrder
          isOpen={isLockModalOpen}
          onClose={() => setIsLockModalOpen(false)}
          order={order}
          onConfirm={() => {
            setIsLockModalOpen(false);
            onShowToast(`Pesanan ${order.id} berhasil dikunci dan berstatus KUNCI & SIAP BAYAR!`);
          }}
          onSuccess={() => {
            setIsLockModalOpen(false);
            onShowToast(`Pesanan ${order.id} berhasil dikunci dan berstatus KUNCI & SIAP BAYAR!`);
          }}
        />
      )}

      {isCancelModalOpen && (
        <ModalCancelOrder
          isOpen={isCancelModalOpen}
          onClose={() => setIsCancelModalOpen(false)}
          order={order}
          onSuccess={() => {
            setIsCancelModalOpen(false);
            onShowToast('Master Order telah dibatalkan dan seluruh stok item telah dikembalikan!');
          }}
        />
      )}

      {isConfirmPaymentModalOpen && (
        <ModalConfirmPayment
          isOpen={isConfirmPaymentModalOpen}
          onClose={() => setIsConfirmPaymentModalOpen(false)}
          order={order}
          onSuccess={() => {
            setIsConfirmPaymentModalOpen(false);
            setActiveTab('PAYMENT');
            onShowToast(`Pembayaran pesanan ${order.id} berhasil diverifikasi dan ditandai LUNAS (PAID)!`);
          }}
        />
      )}

      {isShippingLabelModalOpen && (
        <ModalShippingLabel
          isOpen={isShippingLabelModalOpen}
          onClose={() => setIsShippingLabelModalOpen(false)}
          order={order}
        />
      )}

      {isUploadResiModalOpen && (
        <ModalUploadResi
          isOpen={isUploadResiModalOpen}
          order={order}
          onClose={() => setIsUploadResiModalOpen(false)}
          onSave={(data) => {
            updateShippingDetails(
              order.id,
              {
                tracking_number: data.tracking_number,
                receipt_image: data.receipt_image,
                shipping_notes_receipt: data.shipping_notes_receipt,
                shipping_status: 'DALAM_PENGIRIMAN',
              },
              currentUser.name
            );
            setIsUploadResiModalOpen(false);
            onShowToast(`Nomor resi ${data.tracking_number} berhasil disimpan & diupload! Status menjadi SHIPPED.`);
          }}
          onReset={() => {
            resetShippingResi(order.id, currentUser.name);
            setIsUploadResiModalOpen(false);
            onShowToast('Nomor resi dan foto bukti resi berhasil direset.');
          }}
        />
      )}

      {/* LIGHTBOX MODAL: FULL IMAGE PREVIEW FOR BUKTI BAYAR / RESI */}
      {viewingImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs animate-fade-in"
          onClick={() => setViewingImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 text-white bg-slate-900">
              <span className="text-xs font-bold truncate pr-4">{viewingImage.title}</span>
              <div className="flex items-center gap-2">
                <a
                  href={viewingImage.url}
                  download={`bukti-${order.id}.png`}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-xs flex items-center gap-1 cursor-pointer"
                  title="Unduh Gambar"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewingImage(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-slate-950 min-h-[300px]">
              <SafeImage
                src={viewingImage.url}
                alt={viewingImage.title}
                className="max-h-[75vh] w-auto object-contain rounded-lg shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
