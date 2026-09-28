import React, { useState } from 'react';
import { useProductStore } from '../../context/ProductContext';
import { IncomingGoodsItem } from '../../types';
import { SafeImage } from '../common/SafeImage';
import { PRESET_BATIK_PATTERNS } from '../../data/batikPatterns';
import { generateSampleNotaBatik } from '../../utils/notaGenerator';
import {
  X,
  Plus,
  Trash2,
  Calendar,
  Building2,
  Package,
  Layers,
  Sparkles,
  Camera,
  Upload,
  FileText,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { uploadFileToStorage, deleteFileFromStorage } from '../../services/storageService';

interface ModalTambahBarangDatangProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (shipmentData: {
    date: string;
    batch_code: string;
    workshop_name: string;
    received_by: string;
    notes?: string;
    receipt_image?: string;
    receipt_number?: string;
    items: IncomingGoodsItem[];
    status: 'MENUNGGU_VERIFIKASI';
  }) => void;
}

type RowMode = 'EXISTING' | 'NEW';

interface TempItemRow {
  id: string; // unique row id
  mode: RowMode;
  // Existing mode
  variant_id: number;
  // New mode
  is_new_model: boolean;
  existing_model_id: number;
  new_model_name: string;
  new_model_code: string;
  new_category: string;
  new_motif_name: string;
  new_selling_price: number;
  new_image: string;
  // Shared
  qty: number;
  hpp?: number;
  notes?: string;
}

export const ModalTambahBarangDatang: React.FC<ModalTambahBarangDatangProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const { models, variants, addModel, addVariant, categories } = useProductStore();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [workshopName, setWorkshopName] = useState('Workshop Batik Danar Solo');
  const [batchCode, setBatchCode] = useState(`PO-${Date.now().toString().slice(-4)}`);
  const [receivedBy, setReceivedBy] = useState('Admin Gudang Solo');
  const [generalNotes, setGeneralNotes] = useState('');

  // Receipt / Nota State
  const [receiptNumber, setReceiptNumber] = useState(`SJ-DANAR-${Date.now().toString().slice(-4)}`);
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [dragActiveReceipt, setDragActiveReceipt] = useState(false);
  const [isPreviewNotaOpen, setIsPreviewNotaOpen] = useState(false);

  // Initial Item Rows
  const [itemRows, setItemRows] = useState<TempItemRow[]>([
    {
      id: 'row-1',
      mode: 'EXISTING',
      variant_id: variants[0]?.id || 101,
      is_new_model: false,
      existing_model_id: models[0]?.id || 1,
      new_model_name: '',
      new_model_code: '',
      new_category: 'Kemeja',
      new_motif_name: '',
      new_selling_price: 155000,
      new_image: PRESET_BATIK_PATTERNS[0].image,
      qty: 20,
      hpp: 0,
      notes: 'Kloter kirim baru',
    },
  ]);

  if (!isOpen) return null;

  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);

  // Handle Photo Nota File Upload
  const handleReceiptFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Mohon unggah file format gambar (JPG, PNG, atau WEBP).');
      return;
    }
    setReceiptFileName(file.name);
    setIsUploadingReceipt(true);
    const res = await uploadFileToStorage({
      file,
      featureName: 'inbound-goods',
      itemId: batchCode || 'kloter-baru',
    });
    setIsUploadingReceipt(false);
    if (res.error) {
      alert(res.error);
    } else if (res.path) {
      if (receiptImage && receiptImage !== res.path) {
        deleteFileFromStorage(receiptImage);
      }
      setReceiptImage(res.path);
    }
  };

  const handleRemoveReceipt = () => {
    if (receiptImage) {
      deleteFileFromStorage(receiptImage);
      setReceiptImage(null);
      setReceiptFileName(null);
    }
  };

  const handleUseSampleNota = () => {
    const totalPcs = itemRows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
    const sampleItems = itemRows.map((r) => {
      if (r.mode === 'EXISTING') {
        const v = variants.find((item) => item.id === r.variant_id);
        return {
          motif: v?.motif_name || 'Batik Klasik',
          code: v?.sub_code || 'KMSF-01',
          qty: Number(r.qty) || 10,
        };
      } else {
        return {
          motif: r.new_motif_name || 'Motif Baru',
          code: `${r.is_new_model ? (r.new_model_code || 'NEW') : 'BARU'}-01`,
          qty: Number(r.qty) || 10,
        };
      }
    });

    const sampleSvg = generateSampleNotaBatik({
      notaNumber: receiptNumber || 'SJ-DANAR-9812',
      workshopName: workshopName || 'Workshop Batik Danar Solo',
      date: new Date(date).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      items: sampleItems,
      totalQty: totalPcs || 30,
      receiver: receivedBy || 'Staff Gudang',
    });

    setReceiptImage(sampleSvg);
    setReceiptFileName('Nota_Pengrajin_Danar_Solo.svg');
  };

  const handleAddRow = (mode: RowMode = 'EXISTING') => {
    const usedIds = new Set(itemRows.map((r) => r.variant_id));
    const nextVariant = variants.find((v) => !usedIds.has(v.id)) || variants[0];
    const randomPreset =
      PRESET_BATIK_PATTERNS[Math.floor(Math.random() * PRESET_BATIK_PATTERNS.length)];

    setItemRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode,
        variant_id: nextVariant ? nextVariant.id : 101,
        is_new_model: false,
        existing_model_id: models[0]?.id || 1,
        new_model_name: '',
        new_model_code: '',
        new_category: 'Kemeja',
        new_motif_name: '',
        new_selling_price: 150000,
        new_image: randomPreset.image,
        qty: 15,
        hpp: 0,
        notes: '',
      },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (itemRows.length <= 1) return;
    setItemRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateRow = (id: string, updates: Partial<TempItemRow>) => {
    setItemRows((prev) =>
      prev.map((row) => {
        if (row.id === id) {
          return { ...row, ...updates };
        }
        return row;
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (itemRows.length === 0) {
      alert('Pilih minimal 1 motif untuk dicatat.');
      return;
    }

    // Process rows and build items
    const preparedItems: IncomingGoodsItem[] = [];

    for (const row of itemRows) {
      if (row.mode === 'EXISTING') {
        const v = variants.find((item) => item.id === row.variant_id);
        const m = models.find((item) => item.id === v?.model_id);
        preparedItems.push({
          model_id: m?.id || 1,
          model_code: m?.model_code || 'KMSF',
          model_name: m?.model_name || 'Batik',
          variant_id: row.variant_id,
          sub_code: v?.sub_code || 'KMSF-01',
          motif_name: v?.motif_name || 'Motif Batik',
          image: v?.image || '',
          qty_received: Number(row.qty) || 0,
          hpp_cost: v?.hpp || 0,
          notes: row.notes,
        });
      } else {
        // Mode NEW: Record as pending new model/motif (DO NOT register into catalog until verified)
        let targetModelCode = '';
        let targetModelName = '';
        const targetModelId = row.existing_model_id;

        if (row.is_new_model) {
          if (!row.new_model_name.trim() || !row.new_model_code.trim()) {
            alert('Silakan isi Nama Model dan Kode Model Baru.');
            return;
          }
          targetModelCode = row.new_model_code.trim().toUpperCase();
          targetModelName = row.new_model_name.trim();
        } else {
          const existingModel = models.find((m) => m.id === row.existing_model_id);
          targetModelCode = existingModel?.model_code || 'KMSF';
          targetModelName = existingModel?.model_name || 'Kemeja Batik';
        }

        if (!row.new_motif_name.trim()) {
          alert('Nama Motif Baru tidak boleh kosong.');
          return;
        }

        preparedItems.push({
          model_id: row.is_new_model ? undefined : targetModelId,
          model_code: targetModelCode,
          model_name: targetModelName,
          variant_id: undefined, // Pending verification
          sub_code: `${targetModelCode}-NEW`,
          motif_name: row.new_motif_name.trim(),
          image: PRESET_BATIK_PATTERNS[0].image,
          qty_received: Number(row.qty) || 0,
          hpp_cost: 0,
          notes: row.notes || (row.is_new_model ? 'Model & motif baru (Menunggu verifikasi gudang)' : 'Motif baru (Menunggu verifikasi gudang)'),
          is_new_model: row.is_new_model,
          is_new_motif: true,
          new_category: row.new_category || 'Kemeja',
          new_selling_price: Number(row.new_selling_price) || 160000,
          new_model_name: targetModelName,
          new_model_code: targetModelCode,
        });
      }
    }

    onSubmit({
      date,
      batch_code: batchCode,
      workshop_name: workshopName,
      received_by: receivedBy,
      notes: generalNotes,
      receipt_image: receiptImage || undefined,
      receipt_number: receiptNumber.trim() || undefined,
      items: preparedItems,
      status: 'MENUNGGU_VERIFIKASI',
    });

    onClose();
  };

  const totalPcs = itemRows.reduce((acc, r) => acc + (Number(r.qty) || 0), 0);

  return (
    <div
      id="modal-tambah-barang-datang"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center text-white shadow-2xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold">
                Catat Barang Datang (Surat Jalan Gudang)
              </h3>
              <p className="text-xs text-blue-100 font-medium">
                Penerimaan kloter stok batik, upload foto nota, dan registrasi motif baru
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
          {/* 1. Kloter & Informasi Pengiriman */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              1. Informasi Kloter &amp; Mitra Pengrajin
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Datang
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. Batch / PO Internal
                </label>
                <input
                  type="text"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="PO-SOLO-0914"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-mono font-bold text-blue-700"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mitra Pengrajin / Workshop
                </label>
                <input
                  type="text"
                  value={workshopName}
                  onChange={(e) => setWorkshopName(e.target.value)}
                  placeholder="Workshop Danar Solo"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Petugas Penerima Gudang
                </label>
                <input
                  type="text"
                  value={receivedBy}
                  onChange={(e) => setReceivedBy(e.target.value)}
                  placeholder="Budi (Staff Gudang)"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* 2. SECTION TAMBAHAN: UPLOAD FOTO NOTA DARI MITRA PENGRAJIN */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                2. Lampiran Foto Nota / Surat Jalan Mitra Pengrajin
              </label>
              <span className="text-[11px] text-slate-500">
                Disimpan agar admin gudang &amp; supervisor dapat memverifikasi fisik nota
              </span>
            </div>

            <div className="p-4 bg-blue-50/40 border border-blue-100 rounded-2xl space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <FileText className="w-3 h-3 text-slate-400" />
                    Nomor Nota / Surat Jalan Mitra
                  </label>
                  <input
                    type="text"
                    value={receiptNumber}
                    onChange={(e) => setReceiptNumber(e.target.value)}
                    placeholder="Contoh: SJ-DANAR-9812"
                    className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-800 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Nomor fisik pada kertas nota mitra</p>
                </div>

                <div className="sm:col-span-2 flex flex-col justify-end">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleUseSampleNota}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-100/70 border border-blue-200 rounded-xl transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Pakai Contoh Foto Nota Pengrajin</span>
                    </button>
                    {receiptImage && (
                      <button
                        type="button"
                        onClick={() => setIsPreviewNotaOpen(true)}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Pratinjau Nota</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Upload Drop Zone / Preview */}
              {isUploadingReceipt ? (
                <div className="p-6 border-2 border-dashed border-blue-400 rounded-xl text-center bg-blue-50/50 flex flex-col items-center justify-center">
                  <Loader2 className="w-7 h-7 text-blue-600 animate-spin mb-1.5" />
                  <p className="text-xs font-bold text-blue-800">Mengunggah foto nota ke Supabase Storage "master-batik"...</p>
                </div>
              ) : receiptImage ? (
                <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={receiptImage}
                      alt="Nota Pengrajin"
                      className="w-16 h-16 object-cover rounded-lg border border-slate-200 cursor-pointer shadow-xs hover:opacity-90"
                      onClick={() => setIsPreviewNotaOpen(true)}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Foto Nota Terlampir</span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        {receiptFileName || 'Nota_Mitra.jpg'}
                      </p>
                      <span className="text-[10px] text-blue-600 font-semibold cursor-pointer hover:underline" onClick={() => setIsPreviewNotaOpen(true)}>
                        Klik untuk melihat ukuran penuh
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer">
                      Ganti Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleReceiptFile(e.target.files[0]);
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveReceipt}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      title="Hapus foto nota"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActiveReceipt(true);
                  }}
                  onDragLeave={() => setDragActiveReceipt(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActiveReceipt(false);
                    if (e.dataTransfer.files?.[0]) handleReceiptFile(e.dataTransfer.files[0]);
                  }}
                  className={`border-2 border-dashed rounded-xl p-4 text-center transition-all bg-white ${
                    dragActiveReceipt
                      ? 'border-blue-500 bg-blue-50/40'
                      : 'border-slate-300 hover:border-blue-400'
                  }`}
                >
                  <Camera className="w-7 h-7 mx-auto text-slate-400 mb-1.5" />
                  <p className="text-xs font-semibold text-slate-700">
                    Tarik &amp; lepas foto nota dari mitra pengrajin di sini
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Mendukung JPG, PNG, WEBP atau jepret langsung via kamera
                  </p>
                  <label className="mt-2.5 inline-block">
                    <span className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-2xs cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      Unggah / Foto Nota
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) handleReceiptFile(e.target.files[0]);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* 3. SECTION DAFTAR MOTIF & TAMBAH MOTIF LAIN (DENGAN PILIHAN LIST ATAU MOTIF BARU) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                3. Daftar Motif Batik Masuk ({itemRows.length} Motif)
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200">
                  Total Fisik: {totalPcs} Pcs
                </span>
              </div>
            </div>

            <div className="space-y-3.5">
              {itemRows.map((row, idx) => {
                const currentVariant = variants.find((v) => v.id === row.variant_id);
                const isNewMode = row.mode === 'NEW';

                return (
                  <div
                    key={row.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isNewMode
                        ? 'bg-amber-50/30 border-amber-200 shadow-2xs'
                        : 'bg-white border-slate-200 shadow-2xs'
                    }`}
                  >
                    {/* Header of Item Row: Sequence, Mode Tabs, Delete */}
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-800">
                          {isNewMode ? 'Entri Model / Motif Baru' : 'Pilih dari Katalog Ada'}
                        </span>
                      </div>

                      {/* Mode Toggle Pills: Existing vs New */}
                      <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl">
                        <button
                          type="button"
                          onClick={() => handleUpdateRow(row.id, { mode: 'EXISTING' })}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                            !isNewMode
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Pilih Motif Ada
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateRow(row.id, { mode: 'NEW' })}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                            isNewMode
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'text-amber-700 hover:text-amber-900'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>+ Model &amp; Motif Baru</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        disabled={itemRows.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Hapus baris motif ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Form Controls for Item Row */}
                    {!isNewMode ? (
                      /* MODE 1: PILIH DARI LIST MOTIF YANG SUDAH ADA */
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Pilih Model &amp; Motif Batik yang Ada di Katalog
                          </label>
                          <div className="flex items-center gap-2">
                            {currentVariant?.image && (
                              <img
                                src={currentVariant.image}
                                alt={currentVariant.motif_name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                              />
                            )}
                            <select
                              value={row.variant_id}
                              onChange={(e) =>
                                handleUpdateRow(row.id, { variant_id: Number(e.target.value) })
                              }
                              className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {variants.map((v) => {
                                const m = models.find((mod) => mod.id === v.model_id);
                                return (
                                  <option key={v.id} value={v.id}>
                                    [{v.sub_code}] {v.motif_name} — {m?.model_name || 'Batik'} (Stok: {v.stock_qty})
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Qty Datang (Pcs)
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={row.qty}
                            onChange={(e) =>
                              handleUpdateRow(row.id, {
                                qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                            className="w-full px-3 py-2 text-xs font-bold text-center border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            required
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Catatan Motif (QC)
                          </label>
                          <input
                            type="text"
                            value={row.notes || ''}
                            onChange={(e) => handleUpdateRow(row.id, { notes: e.target.value })}
                            placeholder="Grade A / rapi..."
                            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                          />
                        </div>
                      </div>
                    ) : (
                      /* MODE 2: TULIS MODEL & MOTIF BARU OLEH ADMIN GUDANG */
                      <div className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          {/* Model Selection / Creation */}
                          <div className="sm:col-span-6 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-slate-700">
                                Klasifikasi Model Produk
                              </label>
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={row.is_new_model}
                                  onChange={(e) =>
                                    handleUpdateRow(row.id, { is_new_model: e.target.checked })
                                  }
                                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                                />
                                <span className="text-[11px] font-bold text-amber-800">
                                  + Buat Model Baru Sekaligus
                                </span>
                              </label>
                            </div>

                            {row.is_new_model ? (
                              <div className="grid grid-cols-2 gap-2 p-2.5 bg-amber-50/70 border border-amber-200 rounded-xl">
                                <div>
                                  <label className="block text-[10px] font-semibold text-amber-900">
                                    Nama Model Baru *
                                  </label>
                                  <input
                                    type="text"
                                    value={row.new_model_name}
                                    onChange={(e) =>
                                      handleUpdateRow(row.id, { new_model_name: e.target.value })
                                    }
                                    placeholder="Misal: Kemeja Batik Reguler"
                                    className="w-full px-2.5 py-1.5 text-xs font-semibold border border-amber-300 rounded-lg bg-white"
                                    required
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-semibold text-amber-900">
                                    Kode Model (3-5 Huruf) *
                                  </label>
                                  <input
                                    type="text"
                                    value={row.new_model_code}
                                    onChange={(e) =>
                                      handleUpdateRow(row.id, {
                                        new_model_code: e.target.value.toUpperCase(),
                                      })
                                    }
                                    placeholder="KMBR"
                                    maxLength={5}
                                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold uppercase border border-amber-300 rounded-lg bg-white"
                                    required
                                  />
                                </div>
                              </div>
                            ) : (
                              <select
                                value={row.existing_model_id}
                                onChange={(e) =>
                                  handleUpdateRow(row.id, {
                                    existing_model_id: Number(e.target.value),
                                  })
                                }
                                className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                {models.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    [{m.model_code}] {m.model_name} ({m.category_id || 'Batik'})
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>

                          {/* New Motif Name */}
                          <div className="sm:col-span-6">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Nama Motif Batik Baru *
                            </label>
                            <input
                              type="text"
                              value={row.new_motif_name}
                              onChange={(e) =>
                                handleUpdateRow(row.id, { new_motif_name: e.target.value })
                              }
                              placeholder="Misal: Sekar Jagad Emas Surakarta"
                              className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              required
                            />
                            <p className="text-[10px] text-slate-400 mt-1">
                              Subcode sequence akan digenerate otomatis secara berurutan.
                            </p>
                          </div>
                        </div>

                        {/* Financials & Stock */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              Qty Datang (Pcs) *
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={row.qty}
                              onChange={(e) =>
                                handleUpdateRow(row.id, {
                                  qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                                })
                              }
                              className="w-full px-3 py-2 text-xs font-bold text-center border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              Estimasi Harga Jual (Rp) *
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1000"
                              value={row.new_selling_price}
                              onChange={(e) =>
                                handleUpdateRow(row.id, {
                                  new_selling_price: Math.max(0, parseInt(e.target.value, 10) || 0),
                                })
                              }
                              className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Action buttons: Add motif row (existing or new) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleAddRow('EXISTING')}
                className="py-2.5 px-4 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-xl text-xs font-bold text-blue-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
              >
                <Plus className="w-4 h-4" />
                + Tambah Motif dari Katalog Ada
              </button>
              <button
                type="button"
                onClick={() => handleAddRow('NEW')}
                className="py-2.5 px-4 bg-amber-50 hover:bg-amber-100/70 border border-amber-200 hover:border-amber-300 rounded-xl text-xs font-bold text-amber-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                + Tulis Model / Motif Baru
              </button>
            </div>
          </div>

          {/* 4. Catatan Umum */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Ekspedisi / Pengiriman (Opsional)
            </label>
            <input
              type="text"
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              placeholder="Contoh: Pengiriman via armada travel Solo, kardus tersegel rapi..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Package className="w-4 h-4" />
              <span>Simpan Data Barang Datang ({totalPcs} Pcs)</span>
            </button>
          </div>
        </form>
      </div>

      {/* Lightbox / Modal Preview Nota */}
      {isPreviewNotaOpen && receiptImage && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsPreviewNotaOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-4 shadow-2xl overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Pratinjau Foto Nota / Surat Jalan Mitra
                </h4>
                <p className="text-xs text-slate-500">
                  No. Nota: <span className="font-mono font-bold text-blue-600">{receiptNumber || '-'}</span> | Workshop: {workshopName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewNotaOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto flex items-center justify-center bg-slate-50 p-2 rounded-xl border border-slate-200">
              <SafeImage
                src={receiptImage}
                alt="Nota Pengrajin Full"
                className="max-w-full h-auto object-contain rounded-lg shadow-sm"
              />
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setIsPreviewNotaOpen(false)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
