import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ProductVariant } from '../types';
import { useProductStore } from '../context/ProductContext';

interface ModalNonaktifkanMotifProps {
  isOpen: boolean;
  onClose: () => void;
  variant: ProductVariant | null;
  onSuccess?: () => void;
}

export const ModalNonaktifkanMotif: React.FC<ModalNonaktifkanMotifProps> = ({
  isOpen,
  onClose,
  variant,
  onSuccess,
}) => {
  const { deactivateVariant } = useProductStore();

  if (!isOpen || !variant) return null;

  const handleConfirm = () => {
    deactivateVariant(variant.id);
    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 text-amber-600">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-slate-800">
                Nonaktifkan Motif {variant.sub_code}?
              </h3>
              <div className="flex items-center gap-2 mt-1 mb-2">
                <span className="font-semibold text-xs text-slate-700">{variant.motif_name}</span>
                <span className="text-[11px] text-slate-400">&bull; Stok {variant.stock_qty} pcs</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                Motif ini akan dinonaktifkan dan tidak dapat dipilih untuk order baru. Histori transaksi tetap tersimpan.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              id="btn-batal-nonaktif"
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              id="btn-confirm-nonaktif"
              type="button"
              onClick={handleConfirm}
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm shadow-amber-500/20 transition-colors"
            >
              Nonaktifkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
