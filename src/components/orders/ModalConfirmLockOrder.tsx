import React from 'react';
import { MasterOrder } from '../../types';
import { useOrderStore } from '../../context/OrderContext';
import { useSettingsStore } from '../../context/SettingsContext';
import { AlertTriangle, Lock, X } from 'lucide-react';

interface ModalConfirmLockOrderProps {
  isOpen: boolean;
  onClose: () => void;
  order: MasterOrder;
  onConfirm?: () => void;
  onSuccess?: () => void;
}

export const ModalConfirmLockOrder: React.FC<ModalConfirmLockOrderProps> = ({
  isOpen,
  onClose,
  order,
  onConfirm,
  onSuccess,
}) => {
  const { updateOrderStatus } = useOrderStore();
  const { currentUser, activeRole } = useSettingsStore();

  if (!isOpen) return null;

  const handleConfirmLock = () => {
    updateOrderStatus(
      order.id,
      'KUNCI & SIAP BAYAR',
      `Pesanan dikunci dan stok dialokasikan oleh ${currentUser.name} (${activeRole})`,
      currentUser.name,
      activeRole
    );
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
    if (typeof onSuccess === 'function') {
      onSuccess();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-amber-500/10 border-b border-amber-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Peringatan: Kunci &amp; Siap Bayar
              </h3>
              <p className="text-xs text-amber-900 font-medium">
                Konfirmasi penguncian Master Order <span className="font-mono font-bold">{order.id}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {/* Warning Banner */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-amber-950">
                <p className="font-bold text-sm text-amber-900">
                  Perhatian: Proses akan dilanjutkan &amp; Stok Terkunci!
                </p>
                <p className="leading-relaxed">
                  Saat Anda mengunci orderan ini:
                </p>
                <ul className="list-disc pl-4 space-y-1 font-medium">
                  <li>
                    <span className="font-bold">Stok sebanyak {order.total_qty} pcs</span> ({order.items.length} motif) telah <span className="font-bold underline text-amber-900">terkunci</span> di sistem dan siap dialokasikan.
                  </li>
                  <li>
                    Sales <span className="font-bold text-rose-700 underline">tidak dapat lagi</span> mengedit kuantitas, menambah, atau menghapus produk dari pesanan ini.
                  </li>
                  <li>
                    Status order beralih menjadi <span className="font-bold text-blue-700">KUNCI &amp; SIAP BAYAR</span> dan pesanan harus segera diproses ke tahap pembayaran customer.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Order Summary Snapshot */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <div className="flex justify-between items-center text-slate-500">
              <span>Customer:</span>
              <span className="font-bold text-slate-900">{order.customer_snapshot.name} ({order.customer_snapshot.tier})</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Total Item:</span>
              <span className="font-bold text-blue-600">{order.total_qty} pcs ({order.items.length} motif)</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Total Tagihan:</span>
              <span className="font-extrabold text-slate-900 text-sm">Rp {order.grand_total.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 text-center">
            Apakah Anda yakin ingin melanjutkan dan mengunci pesanan ini sekarang?
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 bg-white border border-slate-300 rounded-xl transition-colors"
          >
            Batal / Periksa Kembali
          </button>
          <button
            type="button"
            onClick={handleConfirmLock}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Ya, Kunci &amp; Siap Bayar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
