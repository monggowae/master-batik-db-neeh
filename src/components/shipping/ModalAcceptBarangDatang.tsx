import React, { useState } from 'react';
import { IncomingGoods } from '../../types';
import { useProductStore } from '../../context/ProductContext';
import { SafeImage } from '../common/SafeImage';
import {
  X,
  CheckCircle2,
  Package,
  TrendingUp,
  AlertTriangle,
  Calendar,
  Building2,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface ModalAcceptBarangDatangProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: IncomingGoods | null;
  onConfirm: (shipmentId: string, addToStock: boolean, acceptedBy: string) => void;
}

export const ModalAcceptBarangDatang: React.FC<ModalAcceptBarangDatangProps> = ({
  isOpen,
  onClose,
  shipment,
  onConfirm,
}) => {
  const { variants } = useProductStore();
  const [addToStock, setAddToStock] = useState<boolean>(true);
  const [acceptedBy, setAcceptedBy] = useState<string>('Admin Gudang');
  const [notes, setNotes] = useState<string>('');

  if (!isOpen || !shipment) return null;

  // Build items with before-and-after stock preview
  const previewItems = shipment.items.map((item) => {
    const matchedVariant = variants.find((v) => v.id === item.variant_id);
    const currentStock = matchedVariant ? matchedVariant.stock_qty : 0;
    const finalStock = currentStock + (addToStock ? item.qty_received : 0);
    return {
      ...item,
      currentStock,
      finalStock,
    };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(shipment.id, addToStock, acceptedBy);
    onClose();
  };

  return (
    <div
      id="modal-accept-barang-datang"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center text-white">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Verifikasi Penerimaan Barang Datang</h3>
              <p className="text-xs text-emerald-100 font-medium">
                {shipment.batch_code} &bull; Tanggal: {shipment.date}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Shipment Summary Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-slate-400 font-medium block">Pengirim / Pengrajin:</span>
              <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                {shipment.workshop_name}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Tanggal Datang:</span>
              <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {shipment.date}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Total Barang:</span>
              <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                {shipment.total_qty} PCS ({shipment.items.length} Motif)
              </span>
            </div>
          </div>

          {/* CRITICAL FLOW SELECTION AS REQUESTED BY USER */}
          <div className="border-2 border-emerald-200 bg-emerald-50/40 rounded-xl p-4.5 space-y-3">
            <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Pilihan Alokasi Stok Barang Datang
            </h4>

            {/* Option 1: Masukkan ke Stok Jual (Primary requested feature) */}
            <label
              htmlFor="opt-masuk-stok-jual"
              className={`flex items-start gap-3.5 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                addToStock
                  ? 'bg-white border-emerald-600 shadow-sm ring-2 ring-emerald-500/20'
                  : 'bg-white/60 border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                id="opt-masuk-stok-jual"
                type="radio"
                name="stock_allocation"
                checked={addToStock}
                onChange={() => setAddToStock(true)}
                className="mt-1 w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Masukkan ke Stok Jual (Rekomendasi)
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide bg-emerald-100 text-emerald-800 rounded-full">
                    Otomatisasi Stok
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Jumlah stok di masing-masing varian motif pada <strong>Manajemen Produk</strong>{' '}
                  akan langsung bertambah secara otomatis sesuai kuantitas barang yang diterima.
                </p>
              </div>
            </label>

            {/* Option 2: Hanya Catat Penerimaan */}
            <label
              htmlFor="opt-hanya-catat"
              className={`flex items-start gap-3.5 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                !addToStock
                  ? 'bg-white border-blue-600 shadow-sm ring-2 ring-blue-500/20'
                  : 'bg-white/60 border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                id="opt-hanya-catat"
                type="radio"
                name="stock_allocation"
                checked={!addToStock}
                onChange={() => setAddToStock(false)}
                className="mt-1 w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500"
              />
              <div className="flex-1">
                <span className="text-sm font-bold text-slate-900">
                  Hanya Catat Penerimaan (Tanpa Menambah Stok Jual)
                </span>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Status pengiriman berubah menjadi Diterima untuk audit gudang, namun stok varian di
                  katalog produk tidak bertambah.
                </p>
              </div>
            </label>
          </div>

          {/* Table of items and projected stock change */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Rincian Motif &amp; Simulasi Stok ({previewItems.length} Motif)
              </h4>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Total +{shipment.total_qty} PCS
              </span>
            </div>

            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 custom-scrollbar">
              {previewItems.map((item, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={item.image}
                      alt={item.motif_name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          {item.sub_code}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          {item.motif_name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {item.model_name}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-2 justify-end">
                      <span className="text-xs text-slate-500">
                        {item.currentStock} pcs
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        +{item.qty_received} pcs
                      </span>
                      {addToStock && (
                        <>
                          <span className="text-slate-400">=</span>
                          <span className="text-xs font-black text-slate-900">
                            {item.finalStock} pcs
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form fields: Staff Verifikator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Petugas Verifikator Penerima
              </label>
              <input
                type="text"
                value={acceptedBy}
                onChange={(e) => setAcceptedBy(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                placeholder="Nama staf gudang..."
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Verifikasi (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                placeholder="Kondisi barang, lolos QC..."
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {addToStock ? 'Terima & Tambah ke Stok Jual' : 'Simpan Verifikasi Saja'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
