import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { ProductVariant } from '../types';
import { useProductStore } from '../context/ProductContext';
import { SafeImage } from './common/SafeImage';

interface ModalHapusMotifProps {
  isOpen: boolean;
  onClose: () => void;
  variant: ProductVariant | null;
  onSuccess?: () => void;
}

export const ModalHapusMotif: React.FC<ModalHapusMotifProps> = ({
  isOpen,
  onClose,
  variant,
  onSuccess,
}) => {
  const { deleteVariant } = useProductStore();

  if (!isOpen || !variant) return null;

  const handleDelete = () => {
    const res = deleteVariant(variant.id);
    if (res.success) {
      if (onSuccess) onSuccess();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        id="modal-hapus-motif"
        className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-rose-50/50">
          <div className="flex items-center gap-2 text-rose-700">
            <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center">
              <Trash2 className="w-4 h-4 text-rose-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-950">Hapus Motif</h3>
              <p className="text-[11px] text-rose-700 font-medium">Konfirmasi penghapusan motif batik</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <SafeImage
              src={variant.image}
              alt={variant.motif_name}
              className="w-14 h-14 object-cover rounded-lg border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                {variant.sub_code}
              </span>
              <h4 className="text-xs font-bold text-slate-900 mt-1 truncate">
                {variant.motif_name}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Stok saat ini: <span className="font-semibold text-slate-800">{variant.stock_qty} pcs</span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Tindakan ini akan menghapus data motif ini dari sistem. Jika motif hanya sementara kosong atau tidak diproduksi lagi, Anda disarankan memilih opsi <strong>Nonaktifkan</strong>.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 p-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
          >
            Batal
          </button>
          <button
            id="btn-confirm-delete-motif"
            type="button"
            onClick={handleDelete}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm shadow-rose-500/20 transition-colors inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Ya, Hapus Motif</span>
          </button>
        </div>
      </div>
    </div>
  );
};
