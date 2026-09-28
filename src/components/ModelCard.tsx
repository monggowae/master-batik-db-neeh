import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Plus,
  ArrowRight,
  Sparkles,
  Package,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { ProductModel, ProductVariant } from '../types';
import { MotifCard } from './MotifCard';
import { SafeImage } from './common/SafeImage';
import { useSettings } from '../context/SettingsContext';

interface ModelCardProps {
  model: ProductModel;
  variants: ProductVariant[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onViewDetail: (modelId: number) => void;
  onAddMotif: (model: ProductModel) => void;
  onEditMotif: (variant: ProductVariant) => void;
  onDeactivateMotif: (variant: ProductVariant) => void;
  onToggleVariantStatus: (variantId: number) => void;
  onDeleteMotif?: (variant: ProductVariant) => void;
  onQuickStockChange: (variantId: number, newStock: number) => void;
}

export const ModelCard: React.FC<ModelCardProps> = ({
  model,
  variants,
  isExpanded,
  onToggleExpand,
  onViewDetail,
  onAddMotif,
  onEditMotif,
  onDeactivateMotif,
  onToggleVariantStatus,
  onDeleteMotif,
  onQuickStockChange,
}) => {
  const { canViewHpp, hasModuleAccess } = useSettings();
  const canEditProducts = hasModuleAccess('products', 'edit');
  const isAktif = model.status === 'Aktif';

  // Metrics
  const totalMotifs = variants.length;
  const totalStock = variants.reduce((acc, v) => acc + (v.stock_qty || 0), 0);
  const prices = variants.map((v) => v.selling_price).filter((p) => p > 0);
  const defaultPrice = prices.length > 0 ? prices[0] : 0;

  // Visible motifs in expandable preview (first 5)
  const previewVariants = variants.slice(0, 5);
  const remainingCount = totalMotifs - previewVariants.length;

  return (
    <div
      id={`model-card-${model.model_code}`}
      className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden ${
        isExpanded
          ? 'border-blue-300 shadow-md shadow-blue-500/5 ring-1 ring-blue-400/20'
          : 'border-slate-200 hover:border-slate-300 shadow-xs'
      }`}
    >
      {/* Model Header Row */}
      <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Image & Model Info */}
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {/* Model Main Photo */}
          <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 shadow-2xs">
            <SafeImage
              src={model.main_image}
              alt={model.model_name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>

          {/* Details */}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                {model.model_name}
              </h3>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                  isAktif
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {model.status}
              </span>
            </div>

            {/* Sub-meta */}
            <div className="flex items-center gap-4 text-xs text-slate-500 mt-1 font-medium flex-wrap">
              <p>
                Kode Model : <span className="font-mono font-bold text-slate-800">{model.model_code}</span>
              </p>
              <span className="text-slate-300">&bull;</span>
              <p>
                Kategori : <span className="font-semibold text-slate-700">{model.category_id}</span>
              </p>
            </div>

            {/* Description */}
            <p className="text-xs text-slate-500 mt-1.5 line-clamp-1 max-w-2xl">
              {model.description}
            </p>
          </div>
        </div>

        {/* Right: Metrics & Actions */}
        <div className="flex items-center justify-between lg:justify-end gap-6 sm:gap-8 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          {/* Metric Stats */}
          <div className="flex items-center gap-6 sm:gap-8 text-left">
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Total Motif</p>
              <p className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
                {totalMotifs} <span className="text-xs font-normal text-slate-500">motif</span>
              </p>
            </div>

            <div>
              <p className="text-[11px] text-slate-400 font-medium">Total Stok</p>
              <p className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
                {totalStock.toLocaleString('id-ID')}{' '}
                <span className="text-xs font-normal text-slate-500">pcs</span>
              </p>
            </div>

            <div className="hidden sm:block">
              <p className="text-[11px] text-slate-400 font-medium">Acuan Harga{canViewHpp && model.base_hpp ? ' / HPP' : ''}</p>
              <p className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
                Rp {(model.base_price || defaultPrice).toLocaleString('id-ID')}
              </p>
              {canViewHpp && model.base_hpp && (
                <p className="text-[10px] font-semibold text-emerald-700">
                  HPP: Rp {model.base_hpp.toLocaleString('id-ID')}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              id={`btn-lihat-detail-${model.model_code}`}
              type="button"
              onClick={() => onViewDetail(model.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-200 rounded-xl transition-colors shadow-2xs"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500 hover:text-blue-600" />
              <span>Lihat Detail</span>
            </button>

            <button
              id={`btn-toggle-expand-${model.model_code}`}
              type="button"
              onClick={onToggleExpand}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-200"
              aria-label={isExpanded ? 'Tutup Daftar Motif' : 'Buka Daftar Motif'}
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Section: Visual Motif Grid */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Daftar Motif
              </h4>
              <span className="text-xs font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                {totalMotifs} Varian
              </span>
            </div>

            {canEditProducts && (
              <button
                type="button"
                onClick={() => onAddMotif(model)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200/80 transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Tambah Motif</span>
              </button>
            )}
          </div>

          {/* Grid of Motifs (Wide visual layout) */}
          {variants.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-200">
              <p className="text-sm font-semibold text-slate-700">Belum ada motif untuk model ini.</p>
              <p className="text-xs text-slate-400 mt-1">
                {canEditProducts
                  ? `Tambahkan motif pertama untuk membuat subkode otomatis (${model.model_code}-01).`
                  : 'Belum ada motif yang didaftarkan untuk model ini.'}
              </p>
              {canEditProducts && (
                <button
                  type="button"
                  onClick={() => onAddMotif(model)}
                  className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                >
                  + Tambah Motif Pertama
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {previewVariants.map((variant) => (
                <MotifCard
                  key={variant.id}
                  variant={variant}
                  onEdit={onEditMotif}
                  onDeactivate={onDeactivateMotif}
                  onToggleStatus={onToggleVariantStatus}
                  onDelete={onDeleteMotif}
                  onQuickStockChange={onQuickStockChange}
                />
              ))}

              {/* "Lihat Semua Motif" or "Tambah Motif" tile if there are remaining */}
              {remainingCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onViewDetail(model.id)}
                  className="group flex flex-col items-center justify-center p-4 bg-white hover:bg-blue-50/50 rounded-xl border-2 border-dashed border-blue-200 hover:border-blue-400 transition-all text-center min-h-[160px]"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-50 group-hover:bg-blue-100 text-blue-600 flex items-center justify-center mb-2 shadow-2xs group-hover:scale-110 transition-transform">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-blue-700 group-hover:text-blue-800">
                    Lihat semua
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {totalMotifs} motif
                  </span>
                </button>
              ) : canEditProducts ? (
                <button
                  type="button"
                  onClick={() => onAddMotif(model)}
                  className="group flex flex-col items-center justify-center p-4 bg-white hover:bg-blue-50/30 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-300 transition-all text-center min-h-[160px]"
                >
                  <div className="w-9 h-9 rounded-full bg-slate-100 group-hover:bg-blue-50 text-slate-500 group-hover:text-blue-600 flex items-center justify-center mb-2 transition-colors">
                    <Plus className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 group-hover:text-blue-600">
                    Tambah Motif
                  </span>
                </button>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
