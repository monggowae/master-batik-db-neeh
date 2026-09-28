import React, { useState } from 'react';
import { Edit2, MoreVertical, CheckCircle, Ban, ArrowUpDown, Eye, Trash2 } from 'lucide-react';
import { ProductVariant } from '../types';
import { SafeImage } from './common/SafeImage';
import { useSettings } from '../context/SettingsContext';

interface MotifCardProps {
  variant: ProductVariant;
  onEdit: (variant: ProductVariant) => void;
  onDeactivate: (variant: ProductVariant) => void;
  onToggleStatus: (variantId: number) => void;
  onDelete?: (variant: ProductVariant) => void;
  onQuickStockChange?: (variantId: number, newStock: number) => void;
}

export const MotifCard: React.FC<MotifCardProps> = ({
  variant,
  onEdit,
  onDeactivate,
  onToggleStatus,
  onDelete,
  onQuickStockChange,
}) => {
  const { canViewHpp, canDeleteProducts, hasModuleAccess, canUploadImages } = useSettings();
  const canEditProducts = hasModuleAccess('products', 'edit');
  const canEditMotif = canEditProducts || canUploadImages;
  const isImageOnly = !canEditProducts && canUploadImages;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditingStock, setIsEditingStock] = useState(false);
  const [stockInput, setStockInput] = useState(String(variant.stock_qty));
  const isAktif = variant.status === 'Aktif';

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(stockInput, 10);
    if (!isNaN(num) && num >= 0 && onQuickStockChange) {
      onQuickStockChange(variant.id, num);
    }
    setIsEditingStock(false);
  };

  return (
    <div
      id={`motif-card-${variant.sub_code}`}
      className={`group relative bg-white rounded-xl border transition-all duration-200 hover:shadow-md hover:border-slate-300 flex flex-col overflow-hidden ${
        isAktif ? 'border-slate-200' : 'border-slate-200/60 bg-slate-50/50 opacity-80'
      }`}
    >
      {/* Visual Image Banner with Subcode overlay */}
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden border-b border-slate-100">
        <SafeImage
          src={variant.image}
          alt={variant.motif_name}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            !isAktif ? 'grayscale-40 contrast-75' : ''
          }`}
          loading="lazy"
        />

        {/* Subcode Badge top left */}
        <div className="absolute top-2 left-2 bg-slate-900/85 backdrop-blur-xs text-white text-[11px] font-mono font-bold px-2 py-0.5 rounded shadow-sm">
          {variant.sub_code}
        </div>

        {/* 3-dots action menu top right */}
        {canEditMotif && (
          <div className="absolute top-2 right-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMenuOpen(!isMenuOpen);
              }}
              className="w-6 h-6 rounded-md bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center shadow-xs transition-colors cursor-pointer"
              aria-label="Menu Aksi Motif"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {isMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setIsMenuOpen(false)}
                />
                <div className="absolute right-0 top-7 z-30 w-38 bg-white rounded-xl shadow-lg border border-slate-100 py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onEdit(variant);
                    }}
                    className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isImageOnly ? 'Edit Foto Motif' : 'Edit Motif'}</span>
                  </button>

                  {/* Status Toggle - Hanya untuk role dengan izin edit produk lengkap */}
                  {canEditProducts && (
                    <>
                      {isAktif ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onDeactivate(variant);
                          }}
                          className="w-full px-3 py-1.5 text-left text-amber-600 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Nonaktifkan</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onToggleStatus(variant.id);
                          }}
                          className="w-full px-3 py-1.5 text-left text-emerald-600 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Aktifkan</span>
                        </button>
                      )}
                    </>
                  )}

                  {onDelete && canDeleteProducts && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onDelete(variant);
                      }}
                      className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 border-t border-slate-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Motif</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Motif Name */}
          <h4
            className="text-xs font-bold text-slate-800 line-clamp-1 hover:line-clamp-none"
            title={variant.motif_name}
          >
            {variant.motif_name}
          </h4>

          {/* Selling Price & HPP */}
          <div className="mt-1 flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-medium">Jual:</span>
              <span className="font-bold text-blue-600">
                Rp {variant.selling_price.toLocaleString('id-ID')}
              </span>
            </div>
            {canViewHpp && variant.hpp !== undefined && (
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-medium">HPP:</span>
                <span className="font-semibold text-emerald-700">
                  Rp {variant.hpp.toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Stock & Status Bar */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
          {/* Stok Siap Jual */}
          {isEditingStock ? (
            <form onSubmit={handleStockSubmit} className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                autoFocus
                value={stockInput}
                onChange={(e) => setStockInput(e.target.value)}
                onBlur={handleStockSubmit}
                className="w-14 px-1 py-0.5 text-xs font-bold border border-blue-500 rounded text-slate-800 bg-white"
              />
              <button
                type="submit"
                className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1 py-0.5 rounded"
              >
                OK
              </button>
            </form>
          ) : canEditProducts ? (
            <button
              type="button"
              onClick={() => {
                setStockInput(String(variant.stock_qty));
                setIsEditingStock(true);
              }}
              title="Klik untuk ubah stok cepat"
              className="text-left group/stock flex items-center gap-1 cursor-pointer"
            >
              <span className="text-[11px] text-slate-500">Stok:</span>
              <span className="text-xs font-bold text-slate-800 group-hover/stock:text-blue-600">
                {variant.stock_qty} pcs
              </span>
            </button>
          ) : (
            <div className="text-left flex items-center gap-1">
              <span className="text-[11px] text-slate-500">Stok:</span>
              <span className="text-xs font-bold text-slate-800">
                {variant.stock_qty} pcs
              </span>
            </div>
          )}

          {/* Status Indicator */}
          <div className="flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAktif ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            <span
              className={`text-[11px] font-medium ${
                isAktif ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {variant.status}
            </span>
          </div>
        </div>

        {/* Bottom Edit Action Button */}
        {canEditProducts && (
          <div className="mt-2 pt-2 border-t border-slate-50">
            <button
              type="button"
              onClick={() => onEdit(variant)}
              className="w-full py-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600 bg-slate-50 hover:bg-blue-50/50 rounded border border-slate-200/80 transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <Edit2 className="w-3 h-3" />
              <span>Edit</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
