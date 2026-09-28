import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  Package,
  Layers,
  Building2,
  FileText,
} from 'lucide-react';
import { readSpreadsheetFile, downloadIncomingGoodsTemplate } from '../../utils/excelHelper';
import { useIncomingGoodsStore } from '../../context/IncomingGoodsContext';
import { useProductStore } from '../../context/ProductContext';
import { IncomingGoods, IncomingGoodsItem } from '../../types';

interface ModalImportBarangDatangProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export const ModalImportBarangDatang: React.FC<ModalImportBarangDatangProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { addShipment } = useIncomingGoodsStore();
  const { models, variants } = useProductStore();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewShipments, setPreviewShipments] = useState<Omit<IncomingGoods, 'id'>[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewShipments([]);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const parseValue = (row: Record<string, any>, ...candidateKeys: string[]): string => {
    for (const key of Object.keys(row)) {
      const lowerKey = key.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const cand of candidateKeys) {
        const cleanCand = cand.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (lowerKey === cleanCand || lowerKey.includes(cleanCand)) {
          const val = row[key];
          return val !== undefined && val !== null ? String(val).trim() : '';
        }
      }
    }
    return '';
  };

  const parseNumber = (row: Record<string, any>, defaultVal = 0, ...candidateKeys: string[]): number => {
    const str = parseValue(row, ...candidateKeys);
    if (!str) return defaultVal;
    const cleanStr = str.replace(/[^0-9.-]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? defaultVal : num;
  };

  const processFile = async (file: File) => {
    setSelectedFile(file);
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const rows = await readSpreadsheetFile(file);

      if (!rows || rows.length === 0) {
        throw new Error('File tidak memiliki baris data atau kosong.');
      }

      // Group rows by Batch Code / Surat Jalan
      const batchMap = new Map<string, {
        batchCode: string;
        date: string;
        workshopName: string;
        receivedBy: string;
        receiptNumber: string;
        notes: string;
        items: IncomingGoodsItem[];
      }>();

      const todayStr = new Date().toISOString().slice(0, 10);

      rows.forEach((row, idx) => {
        const batchCode =
          parseValue(row, 'nosuratjalan', 'batch', 'nobatch', 'kloter') ||
          `BD-${todayStr.replace(/-/g, '')}-IMPORT`;

        const date =
          parseValue(row, 'tanggal', 'date', 'tgl') || todayStr;

        const workshopName =
          parseValue(row, 'mitraworkshop', 'workshop', 'pengrajin', 'mitra') ||
          'Mitra Pengrajin Umum';

        const receivedBy =
          parseValue(row, 'penerimagudang', 'penerima', 'admin') || 'Admin Gudang';

        const receiptNumber =
          parseValue(row, 'nonotafisik', 'nonota', 'suratjalanfisik', 'resi') || '';

        const modelCode =
          parseValue(row, 'kodemodel', 'modelcode', 'kode') || 'BATIK';

        const modelName =
          parseValue(row, 'namamodel', 'modelname', 'model') || 'Kemeja Batik';

        const category =
          parseValue(row, 'kategori', 'category') || 'Kemeja';

        const motifName =
          parseValue(row, 'namamotif', 'motif', 'varian') || `Motif #${idx + 1}`;

        const qty = Math.max(1, Math.round(parseNumber(row, 1, 'jumlahmasukpcs', 'jumlah', 'qty', 'pcs')));
        const hpp = Math.max(0, Math.round(parseNumber(row, 95000, 'hppperpcs', 'hpp', 'hargapokok')));
        const sellingPrice = Math.max(0, Math.round(parseNumber(row, 160000, 'hargajualperpcs', 'hargajual', 'jual')));
        const itemNote = parseValue(row, 'catatan', 'notes', 'keterangan');

        // Check if model already exists in ProductStore
        const matchedModel = models.find(
          (m) =>
            m.model_code.toUpperCase() === modelCode.toUpperCase() ||
            m.model_name.toLowerCase() === modelName.toLowerCase()
        );

        let isNewModel = !matchedModel;
        let matchedVariant = matchedModel
          ? variants.find(
              (v) =>
                v.model_id === matchedModel.id &&
                v.motif_name.toLowerCase() === motifName.toLowerCase()
            )
          : undefined;

        let isNewMotif = !matchedVariant;

        const item: IncomingGoodsItem = {
          model_id: matchedModel?.id,
          model_code: matchedModel?.model_code || modelCode,
          model_name: matchedModel?.model_name || modelName,
          variant_id: matchedVariant?.id,
          sub_code: matchedVariant?.sub_code,
          motif_name: motifName,
          qty_received: qty,
          hpp_cost: hpp,
          notes: itemNote || undefined,
          image: matchedVariant?.image || matchedModel?.main_image,
          is_new_model: isNewModel,
          is_new_motif: isNewMotif,
          new_model_code: isNewModel ? modelCode : undefined,
          new_model_name: isNewModel ? modelName : undefined,
          new_category: isNewModel ? category : undefined,
          new_selling_price: sellingPrice,
        };

        if (!batchMap.has(batchCode)) {
          batchMap.set(batchCode, {
            batchCode,
            date,
            workshopName,
            receivedBy,
            receiptNumber,
            notes: `Diimpor via Excel (${file.name})`,
            items: [item],
          });
        } else {
          batchMap.get(batchCode)!.items.push(item);
        }
      });

      const shipmentsToPreview: Omit<IncomingGoods, 'id'>[] = Array.from(batchMap.values()).map(
        (group) => {
          const totalQty = group.items.reduce((acc, it) => acc + it.qty_received, 0);
          return {
            date: group.date,
            batch_code: group.batchCode,
            workshop_name: group.workshopName,
            received_by: group.receivedBy,
            receipt_number: group.receiptNumber || undefined,
            total_qty: totalQty,
            status: 'MENUNGGU_VERIFIKASI',
            notes: group.notes,
            created_at: new Date().toISOString(),
            items: group.items,
          };
        }
      );

      if (shipmentsToPreview.length === 0) {
        throw new Error('Tidak ada data barang datang yang valid untuk diproses.');
      }

      setPreviewShipments(shipmentsToPreview);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal memproses file spreadsheet. Periksa format kolom.');
      setPreviewShipments([]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleSaveImport = () => {
    if (previewShipments.length === 0) return;

    let totalBatches = 0;
    let totalPcs = 0;

    previewShipments.forEach((shipment) => {
      const res = addShipment(shipment);
      if (res.success) {
        totalBatches++;
        totalPcs += shipment.total_qty;
      }
    });

    onSuccess(
      `Sukses! Berhasil mengimpor ${totalBatches} kloter barang datang (${totalPcs} pcs) dengan status Menunggu Verifikasi.`
    );
    handleClose();
  };

  const totalItemsCount = previewShipments.reduce((acc, s) => acc + s.items.length, 0);
  const totalPcsCount = previewShipments.reduce((acc, s) => acc + s.total_qty, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Import Barang Datang (Excel / CSV)</h3>
              <p className="text-xs text-slate-400">
                Unggah kloter surat jalan pengrajin menggunakan format template resmi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Step 1: Download Template */}
          <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-blue-900 uppercase tracking-wide">
                  Langkah 1: Unduh Format Template Baku
                </p>
                <p className="text-xs text-blue-800/80 mt-0.5">
                  Gunakan template ini untuk memastikan kolom nama model, motif, HPP, dan jumlah sesuai struktur sistem.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadIncomingGoodsTemplate('xlsx')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadIncomingGoodsTemplate('csv')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV (.csv)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Step 2: Upload Dropzone */}
          <div>
            <p className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
              Langkah 2: Unggah File Excel / CSV yang Telah Diisi
            </p>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
                  : selectedFile
                  ? 'border-emerald-300 bg-emerald-50/30'
                  : 'border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex flex-col items-center justify-center gap-2">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    selectedFile
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-blue-100 text-blue-600'
                  }`}
                >
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    {selectedFile
                      ? `File Terpilih: ${selectedFile.name}`
                      : 'Klik untuk pilih file atau tarik & lepas ke sini'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mendukung file format Excel (.xlsx, .xls) atau Comma Separated (.csv)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="font-bold">Gagal Mengimpor File</p>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Step 3: Preview Data */}
          {previewShipments.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Pratinjau Data Impor ({previewShipments.length} Kloter, {totalItemsCount} Baris Item)</span>
                  </h4>
                  <p className="text-xs text-slate-500">
                    Total: <strong className="text-slate-800">{totalPcsCount} pcs</strong>. Semua barang akan masuk dengan status{' '}
                    <span className="font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                      Menunggu Verifikasi
                    </span>
                    .
                  </p>
                </div>
              </div>

              {/* Batch List Preview */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {previewShipments.map((shipment, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded">
                          {shipment.batch_code}
                        </span>
                        <span className="text-slate-600 font-semibold flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {shipment.workshop_name}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-800">
                          {shipment.total_qty} pcs
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1.5">
                          ({shipment.items.length} motif)
                        </span>
                      </div>
                    </div>

                    {/* Table of items in this shipment */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[11px]">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-200">
                            <th className="pb-1 font-semibold">Model</th>
                            <th className="pb-1 font-semibold">Motif</th>
                            <th className="pb-1 font-semibold text-center">Jumlah</th>
                            <th className="pb-1 font-semibold text-right">HPP</th>
                            <th className="pb-1 font-semibold text-right">Harga Jual</th>
                            <th className="pb-1 font-semibold text-center">Status Katalog</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {shipment.items.map((it, itIdx) => (
                            <tr key={itIdx} className="hover:bg-white/60">
                              <td className="py-1 font-bold text-slate-800">
                                {it.model_name} ({it.model_code})
                              </td>
                              <td className="py-1 text-slate-700">{it.motif_name}</td>
                              <td className="py-1 text-center font-bold text-blue-700">
                                {it.qty_received} pcs
                              </td>
                              <td className="py-1 text-right text-emerald-700 font-medium">
                                Rp {(it.hpp_cost || 0).toLocaleString('id-ID')}
                              </td>
                              <td className="py-1 text-right text-slate-800 font-medium">
                                Rp {(it.new_selling_price || 0).toLocaleString('id-ID')}
                              </td>
                              <td className="py-1 text-center">
                                {it.is_new_model || it.is_new_motif ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    {it.is_new_model ? 'Model Baru' : 'Motif Baru'}
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                                    Terdaftar
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={previewShipments.length === 0 || isProcessing}
            onClick={handleSaveImport}
            className={`px-5 py-2 text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer ${
              previewShipments.length > 0 && !isProcessing
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Simpan &amp; Masukkan ke Tabel Verifikasi ({previewShipments.length} Kloter)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
