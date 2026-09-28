import React, { useState } from 'react';
import { X, Upload, Check, AlertCircle, Sparkles, Lock, Trash2, Loader2 } from 'lucide-react';
import { useProductStore } from '../context/ProductContext';
import { useSettings } from '../context/SettingsContext';
import { ProductStatus } from '../types';
import { generateModelImage } from '../data/batikPatterns';
import { uploadFileToStorage, deleteFileFromStorage } from '../services/storageService';
import { SafeImage } from './common/SafeImage';

interface ModalTambahModelProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newModelId: number) => void;
}

const CATEGORIES = ['Kemeja', 'Blouse', 'Hem', 'Outer', 'Casual', 'Tunik', 'Dress', 'Sarung'];

export const ModalTambahModel: React.FC<ModalTambahModelProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { addModel, categories } = useProductStore();
  const { canViewHpp } = useSettings();

  const [modelCode, setModelCode] = useState('');
  const [modelName, setModelName] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Kemeja');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState<number | string>(165000);
  const [baseHpp, setBaseHpp] = useState<number | string>(95000);
  const [status, setStatus] = useState<ProductStatus>('Aktif');
  const [customImage, setCustomImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setErrorMsg(null);
      const res = await uploadFileToStorage({
        file,
        featureName: 'models',
        itemId: modelCode.trim() || 'new-model',
      });
      setIsUploading(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.path) {
        setCustomImage(res.path);
      }
    }
  };

  const handleRemoveImage = () => {
    if (customImage) {
      deleteFileFromStorage(customImage);
      setCustomImage(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanCode = modelCode.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg('Kode Model wajib diisi (contoh: KMSF).');
      return;
    }
    if (!modelName.trim()) {
      setErrorMsg('Nama Model wajib diisi.');
      return;
    }

    const imageToUse =
      customImage ||
      generateModelImage(
        modelName.trim(),
        category,
        category === 'Kemeja' ? '#1E3A8A' : category === 'Blouse' ? '#831843' : '#15803D'
      );

    const res = addModel({
      model_code: cleanCode,
      model_name: modelName.trim(),
      category_id: category,
      description: description.trim() || `Koleksi batik model ${modelName.trim()} dengan material katun berkualitas tinggi.`,
      main_image: imageToUse,
      base_price: Number(basePrice) > 0 ? Number(basePrice) : 150000,
      base_hpp: Number(baseHpp) > 0 ? Number(baseHpp) : 95000,
      status,
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menambahkan model.');
      return;
    }

    // Reset & close
    setModelCode('');
    setModelName('');
    setDescription('');
    setBasePrice(165000);
    setBaseHpp(95000);
    setCustomImage(null);
    if (res.newModel) {
      onSuccess(res.newModel.id);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div>
            <h3 className="text-base font-bold text-slate-800">Tambah Model Baru</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Buat model produk utama sebagai parent untuk varian motif
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="form-tambah-model" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-sm">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Kode Model */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kode Model <span className="text-rose-500">*</span>
              </label>
              <input
                id="input-model-code"
                type="text"
                required
                maxLength={10}
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="Contoh: KMSF"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold uppercase focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">Gunakan 3-6 huruf kapital unik</p>
            </div>

            {/* Kategori */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kategori <span className="text-rose-500">*</span>
              </label>
              <select
                id="select-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Nama Model */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Model <span className="text-rose-500">*</span>
            </label>
            <input
              id="input-model-name"
              type="text"
              required
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="Contoh: Kemeja Batik Slim Fit"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>

          {/* Harga Acuan Tiap Motif Varian */}
          <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-blue-950">
                Harga Acuan Motif Varian (Rp) <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full">
                Acuan Default Varian
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                id="input-model-base-price"
                type="number"
                min={0}
                step={1000}
                required
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="165000"
                className="w-full pl-9 pr-3 py-2 bg-white border border-blue-200 rounded-lg text-slate-900 font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-xs"
              />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Harga ini otomatis menjadi acuan default tiap kali menambah motif varian di bawah model ini. Tiap motif varian tetap bisa diedit harganya masing-masing.
            </p>
          </div>

          {/* Form HPP Acuan Motif Varian */}
          <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-emerald-950">
                HPP Acuan Tiap Motif (Rp) {canViewHpp && <span className="text-rose-500">*</span>}
              </label>
              {!canViewHpp ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  <Lock className="w-2.5 h-2.5 text-slate-400" /> Rahasia
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                  Acuan Default HPP Varian
                </span>
              )}
            </div>
            {!canViewHpp ? (
              <div>
                <input
                  type="text"
                  readOnly
                  disabled
                  value="••••••••••"
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-400 font-mono tracking-widest text-xs cursor-not-allowed select-none outline-none"
                />
                <p className="text-[11px] text-slate-500 leading-relaxed mt-1 italic">
                  Akses HPP dibatasi untuk role Anda. Sistem akan menggunakan nilai standar acuan model.
                </p>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    id="input-model-base-hpp"
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={baseHpp}
                    onChange={(e) => setBaseHpp(e.target.value)}
                    placeholder="95000"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-emerald-200 rounded-lg text-slate-900 font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed mt-1">
                  HPP (Harga Pokok Penjualan) ini otomatis menjadi acuan default tiap kali menambah motif varian baru. Tiap motif varian tetap dapat disesuaikan HPP-nya masing-masing.
                </p>
              </div>
            )}
          </div>

          {/* Deskripsi */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Deskripsi Model
            </label>
            <textarea
              id="input-model-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan karakteristik potongan bahan, furing, atau spesifikasi model..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
            />
          </div>

          {/* Foto Model Preview & Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Foto Model
            </label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 relative">
                {isUploading ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : customImage ? (
                  <SafeImage src={customImage} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-slate-700 to-blue-900 flex items-center justify-center text-white text-[10px] font-bold text-center p-1">
                    Auto Pattern
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition-colors border border-slate-200">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{customImage ? 'Ganti Foto' : 'Upload Foto Sendiri'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                      className="hidden"
                    />
                  </label>
                  {customImage && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-rose-200"
                      title="Hapus foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Format JPG/PNG/WebP maks 2MB (tersimpan aman di Supabase Storage "master-batik")
                </p>
              </div>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Status Model
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStatus('Aktif')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  status === 'Aktif'
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-1 ring-emerald-400/30'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Aktif</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('Nonaktif')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  status === 'Nonaktif'
                    ? 'border-slate-400 bg-slate-100 text-slate-700 ring-1 ring-slate-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <span>Nonaktif</span>
              </button>
            </div>
          </div>
        </form>

        {/* Footer Buttons (Fixed/Docked) */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="form-tambah-model"
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-500/20 transition-colors cursor-pointer"
          >
            Simpan Model
          </button>
        </div>
      </div>
    </div>
  );
};
