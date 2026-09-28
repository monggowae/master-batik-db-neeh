import React, { useState } from 'react';
import {
  ProductModel,
  ProductVariant,
} from '../../types';
import { SafeImage } from '../common/SafeImage';
import { useSettingsStore } from '../../context/SettingsContext';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  Plus,
  Edit2,
  Trash2,
  Power,
  Layers,
  Sparkles,
  AlertTriangle,
  X,
  Package,
} from 'lucide-react';

interface ProductTableViewProps {
  models: ProductModel[];
  variants: ProductVariant[];
  expandedModelIds: Record<number, boolean>;
  onToggleExpand: (modelId: number) => void;
  onViewDetail: (modelId: number) => void;
  onAddMotif: (model: ProductModel) => void;
  onEditMotif: (variant: ProductVariant) => void;
  onDeactivateMotif: (variant: ProductVariant) => void;
  onDeleteMotif?: (variant: ProductVariant) => void;
  onToggleVariantStatus: (variantId: number) => void;
  onToggleModelStatus: (modelId: number) => void;
  onDeleteModel?: (modelId: number) => void;
  onQuickStockChange: (variantId: number, newStock: number) => void;
  onShowToast: (msg: string) => void;
}

export const ProductTableView: React.FC<ProductTableViewProps> = ({
  models,
  variants,
  expandedModelIds,
  onToggleExpand,
  onViewDetail,
  onAddMotif,
  onEditMotif,
  onDeactivateMotif,
  onDeleteMotif,
  onToggleVariantStatus,
  onToggleModelStatus,
  onDeleteModel,
  onQuickStockChange,
  onShowToast,
}) => {
  const { activeRole, canDeleteProducts, hasModuleAccess, canUploadImages } = useSettingsStore();
  const canEditProducts = hasModuleAccess('products', 'edit');
  const canEditMotif = canEditProducts || canUploadImages;

  // State for delete model confirmation modal
  const [modelToDelete, setModelToDelete] = useState<ProductModel | null>(null);

  const confirmDeleteModel = () => {
    if (!modelToDelete || !onDeleteModel) return;
    const name = modelToDelete.model_name;
    onDeleteModel(modelToDelete.id);
    onShowToast(`Model "${name}" beserta seluruh motifnya berhasil dihapus.`);
    setModelToDelete(null);
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/90 text-slate-500 font-semibold border-b border-slate-200 uppercase text-[11px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4 w-10 text-center"></th>
                <th className="py-3.5 px-4 min-w-[220px]">Produk &amp; Model</th>
                <th className="py-3.5 px-4">Kode Model</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Harga Acuan</th>
                <th className="py-3.5 px-4 text-center">Varian Motif</th>
                <th className="py-3.5 px-4 text-center">Total Stok</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                    Tidak ada model produk yang ditemukan.
                  </td>
                </tr>
              ) : (
                models.map((model) => {
                  const modelVariants = variants.filter((v) => v.model_id === model.id);
                  const isExpanded = !!expandedModelIds[model.id];
                  const isAktif = model.status === 'Aktif';

                  // Calculate metrics
                  const totalStock = modelVariants.reduce((sum, v) => sum + (v.stock_qty || 0), 0);
                  const prices = modelVariants.map((v) => v.selling_price).filter((p) => p > 0);
                  const displayPrice = prices.length > 0 ? prices[0] : 0;

                  return (
                    <React.Fragment key={model.id}>
                      {/* Parent Model Row */}
                      <tr
                        className={`transition-colors ${
                          isExpanded ? 'bg-blue-50/30' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* Expand toggle */}
                        <td className="py-3.5 px-3 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => onToggleExpand(model.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors"
                            title={isExpanded ? 'Tutup Varian' : 'Buka Varian Motif'}
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-blue-600" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        {/* Foto & Nama */}
                        <td className="py-3.5 px-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 shadow-2xs">
                              <SafeImage
                                src={model.main_image}
                                alt={model.model_name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p
                                onClick={() => onViewDetail(model.id)}
                                className="font-bold text-slate-900 text-sm hover:text-blue-600 cursor-pointer transition-colors line-clamp-1"
                                title={model.model_name}
                              >
                                {model.model_name}
                              </p>
                              {model.description && (
                                <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                                  {model.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Kode Model */}
                        <td className="py-3.5 px-4 align-middle">
                          <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-1 rounded-md border border-slate-200">
                            {model.model_code}
                          </span>
                        </td>

                        {/* Kategori */}
                        <td className="py-3.5 px-4 align-middle">
                          <span className="text-xs font-semibold text-slate-600 bg-slate-100/70 px-2.5 py-1 rounded-lg">
                            {model.category_id}
                          </span>
                        </td>

                        {/* Harga Acuan */}
                        <td className="py-3.5 px-4 align-middle font-bold text-slate-900 text-xs">
                          {displayPrice > 0
                            ? `Rp ${displayPrice.toLocaleString('id-ID')}`
                            : 'Rp 0'}
                        </td>

                        {/* Varian Motif */}
                        <td className="py-3.5 px-4 align-middle text-center">
                          <button
                            type="button"
                            onClick={() => onToggleExpand(model.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg transition-colors cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5 text-blue-500" />
                            <span>{modelVariants.length} Motif</span>
                          </button>
                        </td>

                        {/* Total Stok */}
                        <td className="py-3.5 px-4 align-middle text-center">
                          <span
                            className={`inline-block font-extrabold px-2.5 py-0.5 rounded-full text-xs ${
                              totalStock > 20
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : totalStock > 0
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {totalStock.toLocaleString('id-ID')} pcs
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 align-middle text-center">
                          {canEditProducts ? (
                            <button
                              type="button"
                              onClick={() => onToggleModelStatus(model.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                                isAktif
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                              }`}
                              title={`Klik untuk ubah status ke ${isAktif ? 'Nonaktif' : 'Aktif'}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isAktif ? 'bg-emerald-500' : 'bg-slate-400'
                                }`}
                              />
                              {model.status}
                            </button>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                isAktif
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isAktif ? 'bg-emerald-500' : 'bg-slate-400'
                                }`}
                              />
                              {model.status}
                            </span>
                          )}
                        </td>

                        {/* Aksi */}
                        <td className="py-3.5 px-4 align-middle text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* View Detail */}
                            <button
                              type="button"
                              onClick={() => onViewDetail(model.id)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Lihat Detail Model &amp; Motif"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Tambah Motif */}
                            {canEditProducts && (
                              <button
                                type="button"
                                onClick={() => onAddMotif(model)}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                title="Tambah Motif Baru untuk Model Ini"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}

                            {/* Delete Model (Khusus role dengan izin hapus produk) */}
                            {canDeleteProducts && onDeleteModel && (
                              <button
                                type="button"
                                onClick={() => setModelToDelete(model)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Hapus Model Produk"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Nested Motif Variants Subtable (When Expanded) */}
                      {isExpanded && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={9} className="p-3 sm:p-4 pl-8 sm:pl-12">
                            <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
                              <div className="px-4 py-2.5 bg-slate-100/70 border-b border-slate-200 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Layers className="w-4 h-4 text-blue-600" />
                                  <span className="font-bold text-slate-800 text-xs">
                                    Daftar Motif: {model.model_name} ({modelVariants.length} Varian)
                                  </span>
                                </div>
                                {canEditProducts && (
                                  <button
                                    type="button"
                                    onClick={() => onAddMotif(model)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>+ Tambah Motif</span>
                                  </button>
                                )}
                              </div>

                              {modelVariants.length === 0 ? (
                                <div className="p-4 text-center text-slate-400 text-xs font-medium">
                                  {canEditProducts
                                    ? 'Belum ada motif untuk model ini. Klik "+ Tambah Motif" untuk menambahkan motif pertama.'
                                    : 'Belum ada motif yang didaftarkan untuk model ini.'}
                                </div>
                              ) : (
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100 text-[11px]">
                                    <tr>
                                      <th className="py-2.5 px-4 w-12 text-center">Foto</th>
                                      <th className="py-2.5 px-4">Subkode</th>
                                      <th className="py-2.5 px-4">Nama Motif Batik</th>
                                      <th className="py-2.5 px-4">Harga Jual</th>
                                      <th className="py-2.5 px-4 text-center">Stok Siap Jual</th>
                                      <th className="py-2.5 px-4 text-center">Status</th>
                                      <th className="py-2.5 px-4 text-right">Aksi</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {modelVariants.map((variant) => (
                                      <tr
                                        key={variant.id}
                                        className="hover:bg-slate-50/80 transition-colors"
                                      >
                                        {/* Foto Motif */}
                                        <td className="py-2 px-4 text-center">
                                          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden mx-auto">
                                            <SafeImage
                                              src={variant.image}
                                              alt={variant.motif_name}
                                              className="w-full h-full object-cover"
                                            />
                                          </div>
                                        </td>

                                        {/* Subkode */}
                                        <td className="py-2 px-4 font-mono font-bold text-blue-600">
                                          {variant.sub_code}
                                        </td>

                                        {/* Nama Motif */}
                                        <td className="py-2 px-4 font-bold text-slate-800">
                                          {variant.motif_name}
                                        </td>

                                        {/* Harga */}
                                        <td className="py-2 px-4 font-semibold text-slate-700">
                                          Rp {variant.selling_price.toLocaleString('id-ID')}
                                        </td>

                                        {/* Stok & Quick adjust */}
                                        <td className="py-2 px-4 text-center">
                                          <div className="inline-flex items-center gap-1.5">
                                            <span
                                              className={`font-bold px-2 py-0.5 rounded text-xs ${
                                                variant.stock_qty > 10
                                                  ? 'bg-emerald-50 text-emerald-700'
                                                  : variant.stock_qty > 0
                                                  ? 'bg-amber-50 text-amber-700'
                                                  : 'bg-rose-50 text-rose-700'
                                              }`}
                                            >
                                              {variant.stock_qty} pcs
                                            </span>
                                          </div>
                                        </td>

                                        {/* Status */}
                                        <td className="py-2 px-4 text-center">
                                          {canEditProducts ? (
                                            <button
                                              type="button"
                                              onClick={() => onToggleVariantStatus(variant.id)}
                                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                                variant.status === 'Aktif'
                                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                              }`}
                                            >
                                              {variant.status}
                                            </button>
                                          ) : (
                                            <span
                                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block ${
                                                variant.status === 'Aktif'
                                                  ? 'bg-emerald-50 text-emerald-700'
                                                  : 'bg-slate-100 text-slate-500'
                                              }`}
                                            >
                                              {variant.status}
                                            </span>
                                          )}
                                        </td>

                                        {/* Aksi */}
                                        <td className="py-2 px-4 text-right">
                                          <div className="flex items-center justify-end gap-1">
                                            {canEditMotif && (
                                              <button
                                                type="button"
                                                onClick={() => onEditMotif(variant)}
                                                className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                                                title={!canEditProducts && canUploadImages ? "Edit Foto Motif (Upload / Hapus Gambar)" : "Edit Motif"}
                                              >
                                                <Edit2 className="w-3.5 h-3.5" />
                                              </button>
                                            )}

                                            {canDeleteProducts && onDeleteMotif && (
                                              <button
                                                type="button"
                                                onClick={() => onDeleteMotif(variant)}
                                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                                                title="Hapus Motif"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Model Confirmation Modal */}
      {modelToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-5 space-y-4 animate-scale-in">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Hapus Model Produk?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kode: <strong className="text-slate-800 font-mono">{modelToDelete.model_code}</strong>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus model <strong>"{modelToDelete.model_name}"</strong>? Seluruh varian motif dan data terkait model ini akan dihapus secara permanen.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModelToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteModel}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                Ya, Hapus Model
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
