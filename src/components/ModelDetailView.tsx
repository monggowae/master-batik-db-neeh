import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Plus,
  Edit,
  Search,
  SlidersHorizontal,
  Package,
  Layers,
  Sparkles,
  CheckCircle2,
  Ban,
  ArrowUpDown,
  Filter,
} from 'lucide-react';
import { ProductModel, ProductVariant } from '../types';
import { useProductStore } from '../context/ProductContext';
import { MotifCard } from './MotifCard';
import { SafeImage } from './common/SafeImage';
import { useSettings } from '../context/SettingsContext';

interface ModelDetailViewProps {
  model: ProductModel;
  onBack: () => void;
  onEditModel: (model: ProductModel) => void;
  onAddMotif: (model: ProductModel) => void;
  onEditMotif: (variant: ProductVariant) => void;
  onDeactivateMotif: (variant: ProductVariant) => void;
  onToggleVariantStatus: (variantId: number) => void;
  onDeleteMotif?: (variant: ProductVariant) => void;
  onQuickStockChange: (variantId: number, newStock: number) => void;
}

export const ModelDetailView: React.FC<ModelDetailViewProps> = ({
  model,
  onBack,
  onEditModel,
  onAddMotif,
  onEditMotif,
  onDeactivateMotif,
  onToggleVariantStatus,
  onDeleteMotif,
  onQuickStockChange,
}) => {
  const { canViewHpp, canDeleteProducts, hasModuleAccess } = useSettings();
  const canEditProducts = hasModuleAccess('products', 'edit');
  const { variants, toggleModelStatus } = useProductStore();

  const [motifSearch, setMotifSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Nonaktif'>('Semua');
  const [sortBy, setSortBy] = useState<'subcode_asc' | 'subcode_desc' | 'stock_desc' | 'stock_asc'>('subcode_asc');

  // Filter & sort all variants for this model
  const modelVariants = useMemo(() => {
    return variants.filter((v) => v.model_id === model.id);
  }, [variants, model.id]);

  const totalMotifs = modelVariants.length;
  const totalStock = modelVariants.reduce((sum, v) => sum + (v.stock_qty || 0), 0);
  const activeMotifs = modelVariants.filter((v) => v.status === 'Aktif').length;

  const filteredVariants = useMemo(() => {
    return modelVariants
      .filter((v) => {
        // Status filter
        if (statusFilter !== 'Semua' && v.status !== statusFilter) return false;

        // Search query
        if (motifSearch.trim()) {
          const q = motifSearch.toLowerCase().trim();
          const matchCode = (v.sub_code || '').toLowerCase().includes(q);
          const matchName = (v.motif_name || '').toLowerCase().includes(q);
          return matchCode || matchName;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'subcode_asc') {
          return a.sub_code.localeCompare(b.sub_code, undefined, { numeric: true });
        }
        if (sortBy === 'subcode_desc') {
          return b.sub_code.localeCompare(a.sub_code, undefined, { numeric: true });
        }
        if (sortBy === 'stock_desc') {
          return b.stock_qty - a.stock_qty;
        }
        if (sortBy === 'stock_asc') {
          return a.stock_qty - b.stock_qty;
        }
        return 0;
      });
  }, [modelVariants, statusFilter, motifSearch, sortBy]);

  const isModelActive = model.status === 'Aktif';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Back Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          id="btn-back-to-master"
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors w-fit group"
        >
          <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 group-hover:border-blue-300 flex items-center justify-center text-slate-500 group-hover:text-blue-600 shadow-2xs">
            <ArrowLeft className="w-4 h-4" />
          </div>
          <span>Kembali ke Master Produk</span>
        </button>

        {canEditProducts && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEditModel(model)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5 text-slate-500" />
              <span>Edit Model</span>
            </button>

            <button
              type="button"
              onClick={() => toggleModelStatus(model.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors shadow-2xs cursor-pointer ${
                isModelActive
                  ? 'bg-amber-50/80 text-amber-700 border-amber-200 hover:bg-amber-100'
                  : 'bg-emerald-50/80 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {isModelActive ? (
                <>
                  <Ban className="w-3.5 h-3.5" />
                  <span>Nonaktifkan Model</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Aktifkan Model</span>
                </>
              )}
            </button>

            <button
              id="btn-tambah-motif-detail"
              type="button"
              onClick={() => onAddMotif(model)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-500/20 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Motif</span>
            </button>
          </div>
        )}
      </div>

      {/* Model Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            {/* Model Photo */}
            <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 shadow-2xs">
              <SafeImage
                src={model.main_image}
                alt={model.model_name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Model Info */}
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-mono text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200/80">
                  {model.model_code}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {model.model_name}
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    isModelActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {model.status}
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 font-medium">
                <p>
                  Kategori : <span className="font-bold text-slate-800">{model.category_id}</span>
                </p>
                <span className="text-slate-300">&bull;</span>
                <p>
                  ID Internal : <span className="font-mono text-slate-600">#{model.id}</span>
                </p>
              </div>

              <p className="text-xs text-slate-600 mt-2 max-w-3xl leading-relaxed">
                {model.description}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats Grid matching exact section 9: TOTAL MOTIF & TOTAL STOK SIAP JUAL */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              TOTAL MOTIF
            </p>
            <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {totalMotifs} <span className="text-xs font-semibold text-slate-500">MOTIF</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{activeMotifs} motif aktif</p>
          </div>

          <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-200/70">
            <p className="text-[11px] uppercase tracking-wider font-bold text-blue-600">
              TOTAL STOK SIAP JUAL
            </p>
            <p className="text-xl sm:text-2xl font-black text-blue-900 mt-1">
              {totalStock.toLocaleString('id-ID')}{' '}
              <span className="text-xs font-semibold text-blue-700">PCS</span>
            </p>
            <p className="text-[11px] text-blue-600/80 mt-0.5">Siap dialokasikan untuk order</p>
          </div>

          <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/70">
            <p className="text-[11px] uppercase tracking-wider font-bold text-emerald-800">
              ACUAN MODEL (HARGA{canViewHpp ? ' & HPP' : ''})
            </p>
            <p className="text-sm font-bold text-slate-900 mt-1">
              Jual: Rp {(model.base_price || 0).toLocaleString('id-ID')}
            </p>
            {canViewHpp && (
              <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                HPP: Rp {(model.base_hpp || 95000).toLocaleString('id-ID')}
              </p>
            )}
          </div>

          <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              SUBCODE BERIKUTNYA
            </p>
            <p className="text-lg sm:text-xl font-mono font-bold text-slate-800 mt-1">
              {model.model_code}-
              {String((modelVariants.length > 0 ? Math.max(...modelVariants.map(v => parseInt(v.sub_code.split('-')[1], 10) || 0)) : 0) + 1).padStart(2, '0')}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Otomatis jika tambah motif</p>
          </div>

          <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/70">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              STATUS MODEL
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isModelActive ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              <span className="text-sm font-bold text-slate-800">{model.status}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isModelActive ? 'Tersedia untuk order sales' : 'Diarsipkan sementara'}
            </p>
          </div>
        </div>
      </div>

      {/* Motif Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search within motifs */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={motifSearch}
            onChange={(e) => setMotifSearch(e.target.value)}
            placeholder={`Cari motif atau subkode dalam model ${model.model_code}...`}
            className="w-full bg-slate-50 text-slate-800 text-xs pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
          />
        </div>

        {/* Filter by status */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {(['Semua', 'Aktif', 'Nonaktif'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Sort */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
            >
              <option value="subcode_asc">Subcode (01 &rarr; 99)</option>
              <option value="subcode_desc">Subcode (99 &rarr; 01)</option>
              <option value="stock_desc">Stok Terbanyak</option>
              <option value="stock_asc">Stok Terkecil</option>
            </select>
          </div>
        </div>
      </div>

      {/* Visual Grid of Motifs */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-sm font-bold text-slate-800">
            Daftar Motif Visual ({filteredVariants.length})
          </h3>
          <p className="text-xs text-slate-400">
            Setiap motif memiliki gambar dan stok siap jual mandiri
          </p>
        </div>

        {filteredVariants.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada motif yang sesuai dengan filter pencarian.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Coba reset filter atau tambahkan motif baru ke model ini.
            </p>
            {canEditProducts && (
              <button
                type="button"
                onClick={() => onAddMotif(model)}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                + Tambah Motif Baru
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
            {filteredVariants.map((variant) => (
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

            {/* Always provide a "+ Tambah Motif" card at the end of the grid if user has edit permission */}
            {canEditProducts && (
              <button
                type="button"
                onClick={() => onAddMotif(model)}
                className="group flex flex-col items-center justify-center p-4 bg-white hover:bg-blue-50/40 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-400 transition-all text-center min-h-[190px] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-blue-50 group-hover:bg-blue-100 text-blue-600 flex items-center justify-center mb-2 shadow-2xs group-hover:scale-110 transition-transform">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-blue-700 group-hover:text-blue-800">
                  + Tambah Motif
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  Auto-generate Subcode
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
