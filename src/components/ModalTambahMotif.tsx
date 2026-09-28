import React, { useState, useEffect } from 'react';
import { X, Upload, Check, AlertCircle, Sparkles, Image as ImageIcon, Lock, Loader2 } from 'lucide-react';
import { useProductStore } from '../context/ProductContext';
import { useSettings } from '../context/SettingsContext';
import { ProductModel, ProductStatus } from '../types';
import { PRESET_BATIK_PATTERNS } from '../data/batikPatterns';
import { SafeImage } from './common/SafeImage';
import { uploadFileToStorage, deleteFileFromStorage } from '../services/storageService';

interface ModalTambahMotifProps {
  isOpen: boolean;
  onClose: () => void;
  targetModel: ProductModel | null;
  onSuccess?: () => void;
}

export const ModalTambahMotif: React.FC<ModalTambahMotifProps> = ({
  isOpen,
  onClose,
  targetModel,
  onSuccess,
}) => {
  const { addVariant, getNextSubcodeForModel } = useProductStore();
  const { hasModuleAccess, canViewHpp } = useSettings();
  const canEditProducts = hasModuleAccess('products', 'edit');

  const [motifName, setMotifName] = useState('');
  const [stockQty, setStockQty] = useState<number | string>(20);
  const [sellingPrice, setSellingPrice] = useState<number | string>(150000);
  const [hpp, setHpp] = useState<number | string>(95000);
  const [status, setStatus] = useState<ProductStatus>('Aktif');
  const [selectedImage, setSelectedImage] = useState<string>(PRESET_BATIK_PATTERNS[0].image);
  const [customUploadedImage, setCustomUploadedImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Dynamic next subcode
  const currentNextSubcode = targetModel ? getNextSubcodeForModel(targetModel.model_code) : '';

  useEffect(() => {
    if (isOpen) {
      setMotifName('');
      setStockQty(20);
      setSellingPrice(targetModel?.base_price || 150000);
      setHpp(targetModel?.base_hpp || 95000);
      setStatus('Aktif');
      setCustomUploadedImage(null);
      setSelectedImage(PRESET_BATIK_PATTERNS[0].image);
      setErrorMsg(null);
    }
  }, [isOpen, targetModel]);

  if (!isOpen || !targetModel || !canEditProducts) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && targetModel) {
      setIsUploading(true);
      setErrorMsg(null);
      const res = await uploadFileToStorage({
        file,
        featureName: 'motifs',
        itemId: targetModel.model_code,
      });
      setIsUploading(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.path) {
        if (customUploadedImage && customUploadedImage !== res.path) {
          deleteFileFromStorage(customUploadedImage);
        }
        setCustomUploadedImage(res.path);
        setSelectedImage(res.path);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!motifName.trim()) {
      setErrorMsg('Nama Motif wajib diisi.');
      return;
    }

    const numericStock = Number(stockQty);
    if (isNaN(numericStock) || numericStock < 0) {
      setErrorMsg('Stok Siap Jual harus berupa angka positif atau nol.');
      return;
    }

    const numericPrice = Number(sellingPrice);
    if (isNaN(numericPrice) || numericPrice < 0) {
      setErrorMsg('Harga Jual harus berupa nominal angka valid.');
      return;
    }

    let numericHpp = targetModel.base_hpp || 95000;
    if (canViewHpp) {
      const parsedHpp = Number(hpp);
      if (isNaN(parsedHpp) || parsedHpp < 0) {
        setErrorMsg('HPP (Harga Pokok Penjualan) harus berupa nominal angka valid.');
        return;
      }
      numericHpp = parsedHpp;
    }

    const res = addVariant({
      model_id: targetModel.id,
      motif_name: motifName.trim(),
      image: selectedImage,
      stock_qty: numericStock,
      selling_price: numericPrice,
      hpp: numericHpp,
      status,
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menambahkan motif.');
      return;
    }

    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-800">Tambah Motif Baru</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambahkan varian motif baru ke model {targetModel.model_code}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm max-h-[80vh] overflow-y-auto custom-scrollbar">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Model Parent (Read Only) */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Model Produk
            </label>
            <div className="px-3.5 py-2.5 bg-slate-100/90 rounded-lg text-slate-700 text-xs font-semibold border border-slate-200/80 flex items-center justify-between">
              <span>{targetModel.model_code} &mdash; {targetModel.model_name}</span>
              <span className="text-[11px] font-normal text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                {targetModel.category_id}
              </span>
            </div>
          </div>

          {/* Subcode (AUTO-GENERATED & READ ONLY) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Subcode Motif <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                Otomatis &bull; Read-only
              </span>
            </div>
            <div className="relative">
              <input
                id="input-auto-subcode"
                type="text"
                readOnly
                value={currentNextSubcode}
                className="w-full px-3.5 py-2.5 bg-blue-50/50 border border-blue-200 rounded-lg text-blue-900 font-mono font-bold text-sm outline-none cursor-not-allowed select-none shadow-2xs"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Dibuat otomatis dari sequence model. Tidak dapat diedit manual.
            </p>
          </div>

          {/* Nama Motif */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Motif <span className="text-rose-500">*</span>
            </label>
            <input
              id="input-motif-name"
              type="text"
              required
              value={motifName}
              onChange={(e) => setMotifName(e.target.value)}
              placeholder="Contoh: Kawung Coklat, Parang Biru, Mega Mendung"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>

          {/* Gambar Motif (Upload or Preset) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gambar Motif <span className="text-rose-500">*</span>
            </label>

            {/* Selected preview & upload button */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shrink-0 shadow-2xs relative">
                {isUploading ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-100 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : (
                  <SafeImage src={selectedImage} alt="Selected Motif" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition-colors border border-slate-200 shadow-2xs">
                  <Upload className="w-3.5 h-3.5 text-blue-600" />
                  <span>{customUploadedImage ? 'Ganti Foto Motif' : 'Upload Foto Sendiri'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-400 mt-1">
                  Atau pilih dari koleksi preset batik di bawah (tersimpan ke bucket "master-batik"):
                </p>
              </div>
            </div>

            {/* Pattern preset grid */}
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 mb-2">
                Pilihan Preset Motif Batik:
              </p>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_BATIK_PATTERNS.map((p) => {
                  const isSelected = selectedImage === p.image;
                  return (
                    <button
                      type="button"
                      key={p.name}
                      onClick={() => {
                        setSelectedImage(p.image);
                        if (!motifName) setMotifName(p.name);
                      }}
                      title={p.name}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-transform hover:scale-105 ${
                        isSelected
                          ? 'border-blue-600 ring-2 ring-blue-500/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute inset-0 bg-blue-600/30 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white drop-shadow" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Stok Siap Jual & Harga Jual & HPP */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* STOK SIAP JUAL (Single authoritative stock) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Stok Siap Jual (pcs) <span className="text-rose-500">*</span>
              </label>
              <input
                id="input-stock-qty"
                type="number"
                min="0"
                required
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                placeholder="20"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-xs"
              />
              <p className="text-[10px] text-slate-400 mt-1">Stok siap jual</p>
            </div>

            {/* Harga Jual */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Harga Jual <span className="text-rose-500">*</span>
                </label>
                {targetModel.base_price ? (
                  <span className="text-[9px] text-blue-600 bg-blue-50 px-1 py-0.5 rounded font-medium">
                    Acuan
                  </span>
                ) : null}
              </div>
              <input
                id="input-selling-price"
                type="number"
                min="0"
                step="1000"
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder={targetModel.base_price ? String(targetModel.base_price) : "150000"}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-xs"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                {Number(sellingPrice) > 0 ? `Rp ${Number(sellingPrice).toLocaleString('id-ID')}` : 'Rp 0'}
              </p>
            </div>

            {/* HPP (Harga Pokok Penjualan) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  HPP (Rp) {canViewHpp && <span className="text-rose-500">*</span>}
                </label>
                {!canViewHpp ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                    <Lock className="w-2.5 h-2.5 text-slate-400" /> Rahasia
                  </span>
                ) : targetModel.base_hpp ? (
                  <span className="text-[9px] text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded font-medium">
                    Default Model
                  </span>
                ) : null}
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
                  <p className="text-[10px] text-slate-400 mt-1 italic">
                    Otomatis acuan sistem (Akses HPP dibatasi).
                  </p>
                </div>
              ) : (
                <div>
                  <input
                    id="input-hpp"
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={hpp}
                    onChange={(e) => setHpp(e.target.value)}
                    placeholder={targetModel.base_hpp ? String(targetModel.base_hpp) : "95000"}
                    className="w-full px-3 py-2 bg-emerald-50/40 border border-emerald-200 rounded-lg text-slate-800 font-semibold focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    {Number(hpp) > 0 ? `Rp ${Number(hpp).toLocaleString('id-ID')}` : 'Rp 0'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Status Motif */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Status Motif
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

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-500/20 transition-colors"
            >
              Simpan Motif
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
