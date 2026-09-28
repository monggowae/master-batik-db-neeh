import React, { useState, useEffect } from 'react';
import { IncomingGoods, IncomingGoodsItem } from '../../types';
import { useIncomingGoodsStore } from '../../context/IncomingGoodsContext';
import { X, Save, Upload, FileText, Package, Trash2, Loader2 } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { uploadFileToStorage, deleteFileFromStorage } from '../../services/storageService';

interface ModalEditBarangDatangProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: IncomingGoods | null;
  onSuccess: (msg: string) => void;
}

export const ModalEditBarangDatang: React.FC<ModalEditBarangDatangProps> = ({
  isOpen,
  onClose,
  shipment,
  onSuccess,
}) => {
  const { updateShipment } = useIncomingGoodsStore();

  const [date, setDate] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [workshopName, setWorkshopName] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<IncomingGoodsItem[]>([]);

  useEffect(() => {
    if (shipment) {
      setDate(shipment.date || new Date().toISOString().slice(0, 10));
      setBatchCode(shipment.batch_code || '');
      setWorkshopName(shipment.workshop_name || '');
      setReceivedBy(shipment.received_by || '');
      setReceiptNumber(shipment.receipt_number || '');
      setReceiptImage(shipment.receipt_image || null);
      setNotes(shipment.notes || '');
      setItems(shipment.items ? JSON.parse(JSON.stringify(shipment.items)) : []);
    }
  }, [shipment]);

  if (!isOpen || !shipment) return null;

  const handleQtyChange = (index: number, newQty: number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, qty_received: Math.max(1, newQty) } : item))
    );
  };

  const handleNotesChange = (index: number, newNote: string) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, notes: newNote } : item))
    );
  };

  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Mohon unggah file format gambar (JPG, PNG, atau WEBP).');
        return;
      }
      setIsUploading(true);
      const res = await uploadFileToStorage({
        file,
        featureName: 'inbound-goods',
        itemId: shipment.batch_code || shipment.id,
      });
      setIsUploading(false);
      if (res.error) {
        alert(res.error);
      } else if (res.path) {
        if (receiptImage && receiptImage !== res.path) {
          deleteFileFromStorage(receiptImage);
        }
        setReceiptImage(res.path);
      }
    }
  };

  const handleRemoveReceiptImage = () => {
    if (receiptImage) {
      deleteFileFromStorage(receiptImage);
      setReceiptImage(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!shipment) return;

    if (!workshopName.trim()) {
      alert('Nama workshop / mitra pengrajin wajib diisi.');
      return;
    }

    const totalQty = items.reduce((acc, it) => acc + (Number(it.qty_received) || 0), 0);

    const res = updateShipment(shipment.id, {
      date,
      batch_code: batchCode.trim(),
      workshop_name: workshopName.trim(),
      received_by: receivedBy.trim(),
      receipt_number: receiptNumber.trim() || undefined,
      receipt_image: receiptImage || undefined,
      notes: notes.trim() || undefined,
      items,
      total_qty: totalQty,
    });

    if (res.success) {
      onSuccess(`Data surat jalan ${shipment.batch_code} berhasil diperbarui.`);
      onClose();
    } else {
      alert(res.message || 'Gagal memperbarui data barang datang.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-400" />
              Edit Barang Datang (Status Verifikasi)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              No. Batch: {shipment.batch_code} &bull; Hanya dapat diedit selama belum diverifikasi masuk stok jual
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tanggal Kedatangan <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kode Batch / No. Dokumen
              </label>
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Mitra Workshop / Pengrajin <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={workshopName}
                onChange={(e) => setWorkshopName(e.target.value)}
                placeholder="e.g. Workshop Batik Danar Solo"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Petugas Gudang Penerima <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                No. Surat Jalan / Nota Pengrajin
              </label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="e.g. SJ/BDS/2026/09/14"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Foto Bukti Nota / Surat Jalan
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  id="edit-receipt-upload"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isUploading}
                  className="hidden"
                />
                <label
                  htmlFor="edit-receipt-upload"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer transition-colors"
                >
                  {isUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{isUploading ? 'Mengunggah...' : receiptImage ? 'Ganti Foto Nota' : 'Upload Foto Nota'}</span>
                </label>
                {receiptImage && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> Ada Foto
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveReceiptImage}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-rose-200"
                      title="Hapus foto nota"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Items Section */}
          <div className="pt-2">
            <h4 className="font-bold text-slate-900 mb-2">Rincian Motif Barang Datang:</h4>
            <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      <SafeImage src={item.image} alt={item.motif_name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-blue-600 text-xs">{item.sub_code}</span>
                        {item.is_new_motif && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Motif Baru
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-slate-800 text-xs">{item.motif_name}</p>
                      <p className="text-[10px] text-slate-400">{item.model_name}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">
                        Qty Masuk (Pcs)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={item.qty_received}
                        onChange={(e) => handleQtyChange(idx, Number(e.target.value))}
                        className="w-20 px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-center"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Catatan Ekspedisi / Pemeriksaan
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Jahitan rapi, kain prima super, lengkap..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
