import React, { useState, useEffect } from 'react';
import { X, Upload, Check, AlertCircle, Lock, Trash2, Loader2 } from 'lucide-react';
import { useProductStore } from '../context/ProductContext';
import { useSettings } from '../context/SettingsContext';
import { ProductModel, ProductStatus } from '../types';
import { uploadFileToStorage, deleteFileFromStorage } from '../services/storageService';
import { SafeImage } from './common/SafeImage';

interface ModalEditModelProps {
  isOpen: boolean;
  onClose: () => void;
  model: ProductModel | null;
  onSuccess?: () => void;
}

const CATEGORIES = ['Kemeja', 'Blouse', 'Hem', 'Outer', 'Casual', 'Tunik', 'Dress', 'Sarung'];

export const ModalEditModel: React.FC<ModalEditModelProps> = ({
  isOpen,
  onClose,
  model,
  onSuccess,
}) => {
  const { updateModel, categories } = useProductStore();
  const { canViewHpp } = useSettings();

  const [modelCode, setModelCode] = useState('');
  const [modelName, setModelName] = useState('');
  const [category, setCategory] = useState('Kemeja');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState<number | string>(150000);
  const [baseHpp, setBaseHpp] = useState<number | string>(95000);
  const [status, setStatus] = useState<ProductStatus>('Aktif');
  const [customImage, setCustomImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (model) {
      setModelCode(model.model_code);
      setModelName(model.model_name);
      setCategory(model.category_id);
      setDescription(model.description);
      setBasePrice(model.base_price || 150000);
      setBaseHpp(model.base_hpp || 95000);
      setStatus(model.status);
      setCustomImage(model.main_image);
      setErrorMsg(null);
    }
  }, [model, isOpen]);

  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen || !model) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setErrorMsg(null);
      const res = await uploadFileToStorage({
        file,
        featureName: 'models',
        itemId: model.id,
      });
      setIsUploading(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.path) {
        if (customImage && customImage !== res.path) {
          deleteFileFromStorage(customImage);
        }
        setCustomImage(res.path);
      }
    }
  };

  const handleRemoveImage = () => {
    if (customImage) {
      deleteFileFromStorage(customImage);
      setCustomImage('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanCode = modelCode.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg('Kode Model wajib diisi.');
      return;
    }
    if (!modelName.trim()) {
      setErrorMsg('Nama Model wajib diisi.');
      return;
    }

    const res = updateModel(model.id, {
      model_code: cleanCode,
      model_name: modelName.trim(),
      category_id: category,
      description: description.trim(),
      main_image: customImage || model.main_image,
      base_price: Number(basePrice) > 0 ? Number(basePrice) : 150000,
      base_hpp: canViewHpp
        ? (Number(baseHpp) > 0 ? Number(baseHpp) : 95000)
        : (model.base_hpp || 95000),
      status,
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal mengubah model.');
      return;
    }

    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div>
            <h3 className="text-base font-bold text-slate-800">Edit Model Produk</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbarui informasi model {model.model_code}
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

        <form id="form-edit-model" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-sm">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kode Model <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={10}
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold uppercase focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kategori <span className="text-rose-500">*</span>
              </label>
              <select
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Model <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>

          {/* Harga Acuan Tiap Motif Varian */}
          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-blue-950">
                Harga Acuan Motif Varian (Rp)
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
                type="number"
                min={0}
                step={1000}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-blue-200 rounded-lg text-slate-900 font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-xs"
              />
            </div>
          </div>

          {/* Form HPP Acuan Motif Varian */}
          <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-emerald-950">
                HPP Acuan Tiap Motif (Rp)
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
                  Akses HPP dibatasi untuk role Anda.
                </p>
              </div>
            ) : (
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={baseHpp}
                  onChange={(e) => setBaseHpp(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-emerald-200 rounded-lg text-slate-900 font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Deskripsi Model
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
            />
          </div>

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
                  <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 text-[10px] font-semibold text-center p-1">
                    Tanpa Foto
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition-colors border border-slate-200">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{customImage ? 'Ganti Foto Model' : 'Upload Foto Model'}</span>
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
            form="form-edit-model"
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-500/20 transition-colors cursor-pointer"
          >
            Simpan Perubahan
          </button>
        </div>
      </div>
    </div>
  );
};
