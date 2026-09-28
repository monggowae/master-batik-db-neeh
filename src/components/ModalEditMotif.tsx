import React, { useState, useEffect } from 'react';
import { X, Upload, Check, AlertCircle, Lock, Trash2, RotateCcw, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useProductStore } from '../context/ProductContext';
import { useSettings } from '../context/SettingsContext';
import { ProductVariant, ProductStatus } from '../types';
import { PRESET_BATIK_PATTERNS, DEFAULT_BATIK_IMAGE } from '../data/batikPatterns';
import { SafeImage } from './common/SafeImage';
import { uploadFileToStorage, deleteFileFromStorage } from '../services/storageService';

interface ModalEditMotifProps {
  isOpen: boolean;
  onClose: () => void;
  variant: ProductVariant | null;
  onSuccess?: () => void;
}

export const ModalEditMotif: React.FC<ModalEditMotifProps> = ({
  isOpen,
  onClose,
  variant,
  onSuccess,
}) => {
  const { updateVariant } = useProductStore();
  const { canViewHpp, hasModuleAccess, canUploadImages, currentUser } = useSettings();

  const canEditProducts = hasModuleAccess('products', 'edit');
  // Content Creator or roles with canUploadImages but without full products edit
  const isImageOnly = !canEditProducts && canUploadImages;

  const [motifName, setMotifName] = useState('');
  const [stockQty, setStockQty] = useState<number | string>(0);
  const [sellingPrice, setSellingPrice] = useState<number | string>(0);
  const [hpp, setHpp] = useState<number | string>(0);
  const [status, setStatus] = useState<ProductStatus>('Aktif');
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (variant && isOpen) {
      setMotifName(variant.motif_name);
      setStockQty(variant.stock_qty);
      setSellingPrice(variant.selling_price);
      setHpp(variant.hpp || 95000);
      setStatus(variant.status);
      setSelectedImage(variant.image || '');
      setErrorMsg(null);
    }
  }, [variant, isOpen]);

  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen || !variant) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setErrorMsg(null);
      const res = await uploadFileToStorage({
        file,
        featureName: 'motifs',
        itemId: variant.sub_code || variant.id,
      });
      setIsUploading(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.path) {
        if (selectedImage && selectedImage !== res.path) {
          deleteFileFromStorage(selectedImage);
        }
        setSelectedImage(res.path);
      }
    }
  };

  const handleRemoveImage = () => {
    if (selectedImage) {
      deleteFileFromStorage(selectedImage);
      setSelectedImage('');
    }
  };

  const handleResetOriginalImage = () => {
    setSelectedImage(variant.image || '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // If role has image-only permission (Content Creator)
    if (isImageOnly) {
      const res = updateVariant(variant.id, {
        image: selectedImage.trim() !== '' ? selectedImage : DEFAULT_BATIK_IMAGE,
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Gagal memperbarui gambar motif.');
        return;
      }

      if (onSuccess) onSuccess();
      onClose();
      return;
    }

    // Full edit mode validation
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
      setErrorMsg('Harga Jual harus berupa angka nominal valid.');
      return;
    }

    let numericHpp = variant.hpp || 95000;
    if (canViewHpp) {
      const parsedHpp = Number(hpp);
      if (isNaN(parsedHpp) || parsedHpp < 0) {
        setErrorMsg('HPP (Harga Pokok Penjualan) harus berupa angka nominal valid.');
        return;
      }
      numericHpp = parsedHpp;
    }

    const res = updateVariant(variant.id, {
      motif_name: motifName.trim(),
      image: selectedImage.trim() !== '' ? selectedImage : DEFAULT_BATIK_IMAGE,
      stock_qty: numericStock,
      selling_price: numericPrice,
      hpp: numericHpp,
      status,
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menyimpan perubahan motif.');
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
            <h3 className="text-base font-bold text-slate-800">
              {isImageOnly ? 'Edit Foto / Gambar Motif' : 'Edit Data Motif'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isImageOnly
                ? `Unggah atau hapus gambar foto untuk kode ${variant.sub_code}`
                : `Perbarui motif, stok, dan harga untuk kode ${variant.sub_code}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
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

          {/* Banner Informasi Khusus Content Creator */}
          {isImageOnly && (
            <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Mode Khusus Media Foto &bull; Role: {currentUser?.role || 'Content Creator'}
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                  Role Anda memiliki izin untuk mengunggah (upload) atau menghapus (remove) foto motif batik. Informasi nama motif, harga jual, stok siap jual, HPP, dan status produk terkunci dan tidak dapat diubah.
                </p>
              </div>
            </div>
          )}

          {/* Subcode (PERMANENTLY LOCKED & READ-ONLY) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Subcode Motif
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                <Lock className="w-3 h-3 text-slate-400" />
                Permanen &bull; Read-only
              </span>
            </div>
            <input
              type="text"
              readOnly
              value={variant.sub_code}
              className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-slate-800 font-mono font-bold text-sm outline-none cursor-not-allowed select-all"
            />
          </div>

          {/* Nama Motif */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Nama Motif {!isImageOnly && <span className="text-rose-500">*</span>}
              </label>
              {isImageOnly && (
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded font-medium">
                  <Lock className="w-2.5 h-2.5 text-slate-400" /> Terkunci (Read-only)
                </span>
              )}
            </div>
            <input
              type="text"
              required={!isImageOnly}
              readOnly={isImageOnly}
              disabled={isImageOnly}
              value={motifName}
              onChange={(e) => setMotifName(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-slate-800 outline-none ${
                isImageOnly
                  ? 'bg-slate-100 border-slate-200 cursor-not-allowed select-none text-slate-500 font-medium'
                  : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
              }`}
            />
          </div>

          {/* Gambar Motif (UPLOAD & REMOVE) */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-800">
                Foto Motif Batik <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full">
                Upload &bull; Remove &bull; Preset
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              {/* Preview Box */}
              <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white overflow-hidden shrink-0 shadow-2xs relative">
                {isUploading ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-100 text-blue-600">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : selectedImage && selectedImage.trim() !== '' ? (
                  <SafeImage
                    src={selectedImage}
                    alt="Motif preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-1 text-center">
                    <ImageIcon className="w-6 h-6 text-slate-300 mb-0.5" />
                    <span className="text-[9px] font-semibold text-slate-400">Tanpa Foto</span>
                  </div>
                )}
              </div>

              {/* Action Buttons: Upload & Remove */}
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Upload button */}
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors border border-blue-200 shadow-2xs">
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Upload Foto Baru</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                      className="hidden"
                    />
                  </label>

                  {/* Remove button */}
                  {selectedImage && selectedImage.trim() !== '' && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg transition-colors border border-rose-200 cursor-pointer shadow-2xs"
                      title="Hapus foto motif ini"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span>Hapus Foto</span>
                    </button>
                  )}

                  {/* Reset to original */}
                  {selectedImage !== variant.image && (
                    <button
                      type="button"
                      onClick={handleResetOriginalImage}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                      title="Kembalikan ke foto semula"
                    >
                      <RotateCcw className="w-3 h-3 text-slate-500" />
                      <span>Kembalikan</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-400">
                  {selectedImage && selectedImage.trim() !== ''
                    ? 'Foto aktif dipilih. Anda juga bisa memilih pola batik preset di bawah.'
                    : 'Foto telah dihapus. Klik Simpan untuk konfirmasi atau pilih pola preset.'}
                </p>
              </div>
            </div>

            {/* Pattern preset grid */}
            <div>
              <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                Pilihan Pola Batik Preset Nusantara:
              </p>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_BATIK_PATTERNS.map((p) => {
                  const isSelected = selectedImage === p.image;
                  return (
                    <button
                      type="button"
                      key={p.name}
                      onClick={() => setSelectedImage(p.image)}
                      title={p.name}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-transform hover:scale-105 cursor-pointer ${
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
            {/* Stok */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Stok Siap Jual {!isImageOnly && <span className="text-rose-500">*</span>}
                </label>
                {isImageOnly && (
                  <span className="text-[10px] text-slate-400 inline-flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" /> Terkunci
                  </span>
                )}
              </div>
              <input
                type={isImageOnly ? 'text' : 'number'}
                min="0"
                required={!isImageOnly}
                readOnly={isImageOnly}
                disabled={isImageOnly}
                value={isImageOnly ? `${stockQty} pcs` : stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg font-semibold text-xs outline-none ${
                  isImageOnly
                    ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none'
                    : 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                }`}
              />
              <p className="text-[10px] text-slate-400 mt-1">Stok siap jual</p>
            </div>

            {/* Harga Jual */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Harga Jual {!isImageOnly && <span className="text-rose-500">*</span>}
                </label>
                {isImageOnly && (
                  <span className="text-[10px] text-slate-400 inline-flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" /> Terkunci
                  </span>
                )}
              </div>
              <input
                type={isImageOnly ? 'text' : 'number'}
                min="0"
                step="1000"
                required={!isImageOnly}
                readOnly={isImageOnly}
                disabled={isImageOnly}
                value={isImageOnly ? `Rp ${Number(sellingPrice).toLocaleString('id-ID')}` : sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg font-semibold text-xs outline-none ${
                  isImageOnly
                    ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed select-none'
                    : 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                }`}
              />
              {!isImageOnly && (
                <p className="text-[10px] text-slate-400 mt-1">
                  Rp {Number(sellingPrice).toLocaleString('id-ID')}
                </p>
              )}
            </div>

            {/* HPP Motif */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  HPP Motif (Rp)
                </label>
                {!canViewHpp ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                    <Lock className="w-2.5 h-2.5 text-slate-400" /> Rahasia
                  </span>
                ) : isImageOnly ? (
                  <span className="text-[10px] text-slate-400 inline-flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" /> Terkunci
                  </span>
                ) : (
                  <span className="text-rose-500 text-xs">*</span>
                )}
              </div>

              {!canViewHpp ? (
                /* HPP TERSEMBUNYI JIKA canViewHpp DI-UNCHECK */
                <div>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value="••••••••••"
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-400 font-mono tracking-widest text-xs cursor-not-allowed select-none outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 italic">
                    Akses HPP dibatasi untuk role Anda.
                  </p>
                </div>
              ) : isImageOnly ? (
                /* HPP READ-ONLY UNTUK Content Creator jika memiliki hak view HPP */
                <div>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={`Rp ${Number(hpp).toLocaleString('id-ID')}`}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-semibold text-xs cursor-not-allowed select-none outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Acuan HPP produk
                  </p>
                </div>
              ) : (
                /* EDITABLE HPP UNTUK ADMIN */
                <div>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={hpp}
                    onChange={(e) => setHpp(e.target.value)}
                    placeholder="95000"
                    className="w-full px-3 py-2 bg-emerald-50/40 border border-emerald-200 rounded-lg text-slate-800 font-semibold focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-xs"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Rp {Number(hpp).toLocaleString('id-ID')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Status Motif */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Status Motif
              </label>
              {isImageOnly && (
                <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> Terkunci
                </span>
              )}
            </div>

            {isImageOnly ? (
              <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    status === 'Aktif' ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                <span className="text-xs font-semibold text-slate-700">
                  Status: {status} (Read-only)
                </span>
                <span className="text-[10px] text-slate-400 ml-auto">
                  Perubahan status hanya oleh Admin
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStatus('Aktif')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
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
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    status === 'Nonaktif'
                      ? 'border-slate-400 bg-slate-100 text-slate-700 ring-1 ring-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <span>Nonaktif</span>
                </button>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-500/20 transition-colors cursor-pointer"
            >
              {isImageOnly ? 'Simpan Foto Motif' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
