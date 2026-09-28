import React, { useState, useRef, useEffect } from 'react';
import { MasterOrder } from '../../types';
import {
  X,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Truck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2,
  Loader2,
} from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { uploadFileToStorage, deleteFileFromStorage } from '../../services/storageService';

interface ModalUploadResiProps {
  isOpen: boolean;
  order: MasterOrder | null;
  onClose: () => void;
  onSave: (data: {
    tracking_number: string;
    receipt_image?: string;
    shipping_notes_receipt?: string;
  }) => void;
  onReset: () => void;
}

export const ModalUploadResi: React.FC<ModalUploadResiProps> = ({
  isOpen,
  order,
  onClose,
  onSave,
  onReset,
}) => {
  if (!isOpen || !order) return null;

  const [trackingNumber, setTrackingNumber] = useState(order.shipping.tracking_number || '');
  const [receiptImage, setReceiptImage] = useState<string | undefined>(order.shipping.receipt_image);
  const [notes, setNotes] = useState(order.shipping.shipping_notes_receipt || '');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (order) {
      setTrackingNumber(order.shipping.tracking_number || '');
      setReceiptImage(order.shipping.receipt_image);
      setNotes(order.shipping.shipping_notes_receipt || '');
      setErrorMsg('');
      setIsConfirmingReset(false);
    }
  }, [order]);

  const handleFileChange = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Hanya file gambar (JPG, PNG, WebP) yang diperbolehkan.');
      return;
    }
    setErrorMsg('');
    setIsUploading(true);
    const res = await uploadFileToStorage({
      file,
      featureName: 'shipping-resi',
      itemId: order.id,
    });
    setIsUploading(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else if (res.path) {
      if (receiptImage && receiptImage !== res.path) {
        deleteFileFromStorage(receiptImage);
      }
      setReceiptImage(res.path);
    }
  };

  const handleRemoveReceiptImage = () => {
    if (receiptImage) {
      deleteFileFromStorage(receiptImage);
      setReceiptImage(undefined);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber.trim()) {
      setErrorMsg('Nomor resi pengiriman wajib diisi.');
      return;
    }
    onSave({
      tracking_number: trackingNumber.trim(),
      receipt_image: receiptImage,
      shipping_notes_receipt: notes.trim() || undefined,
    });
  };

  const hasExistingResi = Boolean(order.shipping.tracking_number && order.shipping.tracking_number.trim().length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/15 rounded-xl">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">Upload Resi &amp; Bukti Pengiriman</h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Order <span className="font-mono font-semibold">{order.id}</span> • {order.customer_snapshot.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Order quick summary info */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Kurir Pengiriman:</span>
              <span className="font-bold text-slate-800">{order.shipping.courier_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Tujuan Pengiriman:</span>
              <span className="font-medium text-slate-700 truncate max-w-[240px]">
                {order.shipping.city} ({order.shipping.recipient_name})
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Total Paket:</span>
              <span className="font-bold text-blue-600">{order.total_qty} pcs</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Nomor Resi */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Nomor Resi / AWB <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              id="input-nomor-resi"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Contoh: JNE-98273618293 atau JNT001829"
              className="w-full text-sm font-mono font-bold px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
              required
            />
          </div>

          {/* Upload Foto Struk Resi */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Foto Struk / Gambar Bukti Resi Fisik
            </label>

            {receiptImage ? (
              <div className="relative p-2 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
                <SafeImage
                  src={receiptImage}
                  alt="Bukti Resi"
                  className="w-20 h-20 object-cover rounded-lg border border-slate-200 shadow-2xs"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800">Foto Bukti Resi Terlampir</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Struk fisik dari kurir telah tersimpan.
                  </p>
                  <button
                    type="button"
                    onClick={handleRemoveReceiptImage}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              </div>
            ) : isUploading ? (
              <div className="p-6 border-2 border-dashed border-blue-400 rounded-xl flex flex-col items-center justify-center text-center bg-blue-50/50">
                <Loader2 className="w-7 h-7 text-blue-600 animate-spin mb-2" />
                <p className="text-xs font-bold text-blue-800">
                  Mengunggah bukti resi ke Supabase Storage "master-batik"...
                </p>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-6 border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 mb-2">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-700">
                  Klik untuk upload atau drag &amp; drop gambar resi
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Format JPG, PNG, atau WebP (Maks 5MB)
                </p>
              </div>
            )}
          </div>

          {/* Catatan Tambahan */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Catatan Pengiriman (Opsional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Contoh: Paket 2 koli tersegel aman, pickup oleh kurir Budi."
              className="w-full text-xs p-3 bg-white border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none"
            />
          </div>

          {/* Flow Indicator Info */}
          <div className="p-3 bg-blue-50/70 border border-blue-200/70 rounded-xl text-xs text-blue-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Otomatisasi Flow:</span>
              <p className="text-[11px] text-blue-700 mt-0.5">
                Menyimpan nomor resi akan langsung memperbarui status pesanan menjadi{' '}
                <span className="font-bold underline">DIKIRIM (SHIPPED)</span> di Menu Daftar Pembelian.
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100 flex-wrap">
            {hasExistingResi ? (
              isConfirmingReset ? (
                <div className="flex items-center gap-1.5 p-1 bg-rose-50 border border-rose-200 rounded-xl">
                  <span className="text-[11px] font-bold text-rose-700 pl-2">Yakin reset resi?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsConfirmingReset(false);
                      onReset();
                    }}
                    className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer transition-colors"
                  >
                    Ya, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingReset(false)}
                    className="px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingReset(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                  title="Hapus nomor resi &amp; foto jika terjadi keliru data"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Data Resi</span>
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan &amp; Kirim (SHIPPED)</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
