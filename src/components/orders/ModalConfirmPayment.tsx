import React, { useState } from 'react';
import { MasterOrder, PaymentMethod } from '../../types';
import { useOrderStore } from '../../context/OrderContext';
import { useSettingsStore } from '../../context/SettingsContext';
import {
  CheckCircle2,
  X,
  CreditCard,
  Upload,
  Image as ImageIcon,
  Check,
  AlertCircle,
  FileText,
  Loader2,
} from 'lucide-react';
import { uploadFileToStorage, deleteFileFromStorage } from '../../services/storageService';
import { SafeImage } from '../common/SafeImage';

interface ModalConfirmPaymentProps {
  isOpen: boolean;
  onClose: () => void;
  order: MasterOrder;
  onSuccess?: () => void;
}

const SAMPLE_RECEIPTS = [
  {
    name: 'Struk Transfer BCA',
    url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600&auto=format&fit=crop&q=80',
    method: 'Transfer BCA' as PaymentMethod,
  },
  {
    name: 'Struk Transfer Mandiri',
    url: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=600&auto=format&fit=crop&q=80',
    method: 'Transfer Mandiri' as PaymentMethod,
  },
  {
    name: 'Struk QRIS',
    url: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=600&auto=format&fit=crop&q=80',
    method: 'QRIS' as PaymentMethod,
  },
];

export const ModalConfirmPayment: React.FC<ModalConfirmPaymentProps> = ({
  isOpen,
  onClose,
  order,
  onSuccess,
}) => {
  const { recordPayment } = useOrderStore();
  const { currentUser, activeRole } = useSettingsStore();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    order?.payment?.payment_method || 'Transfer BCA'
  );
  const [paymentReference, setPaymentReference] = useState(
    order?.payment?.payment_reference || `TRF-${(order?.id || '').replace('MO-2026-', '')}-LUNAS`
  );
  const [paymentProofImage, setPaymentProofImage] = useState<string>(
    order?.payment?.payment_proof_image || ''
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !order) return null;

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Hanya file gambar (JPG, PNG, WEBP) yang didukung.');
      return;
    }
    setIsUploading(true);
    const res = await uploadFileToStorage({
      file,
      featureName: 'payments',
      itemId: order.id,
    });
    setIsUploading(false);
    if (res.error) {
      alert(res.error);
    } else if (res.path) {
      if (paymentProofImage && paymentProofImage !== res.path) {
        deleteFileFromStorage(paymentProofImage);
      }
      setPaymentProofImage(res.path);
    }
  };

  const handleRemoveProof = () => {
    if (paymentProofImage) {
      deleteFileFromStorage(paymentProofImage);
      setPaymentProofImage('');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmPayment = () => {
    setIsSubmitting(true);
    try {
      const res = recordPayment(
        order.id,
        {
          payment_method: paymentMethod,
          payment_reference: paymentReference.trim() || `TRF-${order.id.replace('MO-2026-', '')}`,
          payment_proof_image: paymentProofImage || undefined,
          amount: order.grand_total,
          isVerified: true,
        },
        currentUser.name,
        activeRole
      );

      if (res.success) {
        if (typeof onSuccess === 'function') {
          onSuccess();
        }
        onClose();
      } else {
        alert(res.error || 'Gagal memverifikasi pembayaran.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs text-white flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Konfirmasi Pembayaran (PAID)
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                Master Order <span className="font-mono font-bold">{order.id}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
          {/* Order Snapshot Summary */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  Customer
                </span>
                <span className="text-xs font-bold text-slate-900">
                  {order.customer_snapshot?.name || 'Customer'}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {order.customer_snapshot?.phone || '-'} • {order.customer_snapshot?.city || '-'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  Total Tagihan
                </span>
                <span className="text-base font-black text-emerald-700">
                  Rp {(order.grand_total || 0).toLocaleString('id-ID')}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 block">
                  ({order.total_qty || 0} pcs • {order.shipping?.courier_name || '-'})
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="text-[11px]">Subtotal Produk:</span>
              <span className="font-semibold text-slate-800">
                Rp {(order.subtotal_amount || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="text-[11px]">Ongkos Kirim:</span>
              <span className="font-semibold text-slate-800">
                Rp {(order.shipping_cost || 0).toLocaleString('id-ID')}
              </span>
            </div>
            {(order.discount_amount || 0) > 0 && (
              <div className="flex items-center justify-between text-xs text-rose-600">
                <span className="text-[11px]">Diskon:</span>
                <span className="font-semibold">
                  - Rp {(order.discount_amount || 0).toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            {/* Payment Method */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                <span>Metode Pembayaran <span className="text-rose-500">*</span></span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800 cursor-pointer"
              >
                <option value="Transfer BCA">Transfer BCA (BCA 7820192831 a/n Grosir Batik Abdurrahman)</option>
                <option value="Transfer Mandiri">Transfer Mandiri (Mandiri 137001928311 a/n Grosir Batik Abdurrahman)</option>
                <option value="Transfer BRI">Transfer BRI</option>
                <option value="Transfer BNI">Transfer BNI</option>
                <option value="QRIS">QRIS / E-Wallet</option>
                <option value="Tunai / COD">Tunai / COD Kasir</option>
              </select>
            </div>

            {/* Payment Reference */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Nomor Referensi Transfer / Struk <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="text"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="Contoh: TRF-BCA-9831 atau nama pengirim rekening"
                className="w-full text-xs bg-white border border-slate-300 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800 placeholder:text-slate-400"
              />
            </div>

            {/* Payment Proof / Receipt Image */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Foto Bukti Bayar / Struk Transfer</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">
                  (Opsional tapi disarankan)
                </span>
              </label>

              {isUploading ? (
                <div className="p-8 border-2 border-dashed border-emerald-400 rounded-xl text-center bg-emerald-50/40 flex flex-col items-center justify-center">
                  <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mb-2" />
                  <p className="text-xs font-semibold text-emerald-800">Mengunggah ke Supabase Storage "master-batik"...</p>
                </div>
              ) : paymentProofImage ? (
                <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-900 flex items-center justify-center max-h-48 group">
                  <SafeImage
                    src={paymentProofImage}
                    alt="Bukti Bayar"
                    className="max-h-48 w-auto object-contain"
                  />
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleRemoveProof}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Hapus Foto
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`p-4 border-2 border-dashed rounded-xl text-center transition-all ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-300 bg-slate-50/70 hover:bg-slate-50 hover:border-slate-400'
                  }`}
                >
                  <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-700 font-semibold">
                    Tarik &amp; lepas gambar struk di sini, atau{' '}
                    <label className="text-emerald-700 hover:text-emerald-800 font-bold underline cursor-pointer">
                      pilih file
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleFileUpload(e.target.files[0]);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Mendukung JPG, PNG, WEBP
                  </p>
                </div>
              )}

              {/* Sample Receipt Presets for quick convenience */}
              {!paymentProofImage && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] text-slate-500 font-medium block">
                    Gunakan contoh struk siap pakai:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {SAMPLE_RECEIPTS.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPaymentProofImage(s.url);
                          setPaymentMethod(s.method);
                          setPaymentReference(`TRF-${s.method.replace('Transfer ', '').toUpperCase()}-${order.id.replace('MO-2026-', '')}`);
                        }}
                        className="px-2.5 py-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                      >
                        + {s.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Note & Workflow Info */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-[11px] leading-relaxed">
                <p className="font-bold text-emerald-800">
                  Dampak Aksi Konfirmasi:
                </p>
                <p>
                  Status pesanan akan langsung berubah menjadi <strong>DIBAYAR (PAID)</strong>. Pesanan akan otomatis dialihkan ke antrian Gudang untuk proses cetak label/slip, picking, dan packing.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 border border-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmPayment}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSubmitting ? 'Memproses...' : 'Verifikasi & Tandai LUNAS (PAID)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
