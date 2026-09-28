import React, { useState } from 'react';
import { MasterOrder } from '../../types';
import { useOrderStore } from '../../context/OrderContext';
import { X, AlertTriangle, RotateCcw } from 'lucide-react';

interface ModalCancelOrderProps {
  isOpen: boolean;
  onClose: () => void;
  order: MasterOrder;
  onSuccess: () => void;
}

export const ModalCancelOrder: React.FC<ModalCancelOrderProps> = ({
  isOpen,
  onClose,
  order,
  onSuccess,
}) => {
  const { cancelOrder } = useOrderStore();
  const [reason, setReason] = useState('Customer membatalkan pesanan');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleConfirmCancel = () => {
    if (!reason.trim()) {
      setErrorMsg('Harap isi alasan pembatalan order.');
      return;
    }

    setIsSubmitting(true);
    const res = cancelOrder(order.id, reason.trim(), 'Sales Admin');
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal membatalkan order.');
      return;
    }

    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">
              Batalkan Master Order {order.id}?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Customer: <span className="font-semibold text-slate-800">{order.customer_snapshot.name}</span> ({order.customer_snapshot.tier})
            </p>
          </div>

          <div className="p-3 bg-rose-50/80 border border-rose-200 rounded-xl space-y-1.5 text-xs text-rose-800">
            <p className="font-bold flex items-center gap-1.5 text-rose-900">
              <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
              <span>Pemulihan Stok Otomatis</span>
            </p>
            <p className="text-[11px] leading-relaxed">
              Sesuai aturan bisnis, seluruh kuantitas ({order.total_qty} pcs motif) yang sebelumnya dipotong saat DRAFT akan <strong>dikembalikan 100% ke Stok Siap Jual</strong> di Master Produk dan dicatat dalam audit trail.
            </p>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-600 font-semibold">{errorMsg}</p>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700">Alasan Pembatalan:</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tuliskan alasan pembatalan..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 mt-1 outline-none focus:border-rose-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-xs transition-colors"
            >
              Ya, Batalkan &amp; Kembalikan Stok
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
