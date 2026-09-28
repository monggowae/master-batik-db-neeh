import React, { useState, useMemo } from 'react';
import { MasterOrder } from '../../types';
import { useProductStore } from '../../context/ProductContext';
import { useOrderStore } from '../../context/OrderContext';
import { X, Search, Plus, Minus, AlertCircle, Sparkles, Check } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';

interface ModalAddItemToOrderProps {
  isOpen: boolean;
  onClose: () => void;
  order: MasterOrder;
  onSuccess: () => void;
}

export const ModalAddItemToOrder: React.FC<ModalAddItemToOrderProps> = ({
  isOpen,
  onClose,
  order,
  onSuccess,
}) => {
  const { variants, models } = useProductStore();
  const { addItemToOrder } = useOrderStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModelId, setSelectedModelId] = useState<number | 'ALL'>('ALL');
  const [selectedItems, setSelectedItems] = useState<Record<number, number>>({});
  const [salesName, setSalesName] = useState('Rian Sales (VIP Lead)');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Next batch number
  const nextBatchNo = (order.items.length > 0 ? Math.max(...order.items.map((i) => i.batch_no || 1)) : 1) + 1;

  // Filter available active variants with stock > 0
  const availableVariants = useMemo(() => {
    return variants.filter((v) => {
      if (v.status !== 'Aktif') return false;
      if (selectedModelId !== 'ALL' && v.model_id !== selectedModelId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchSub = (v.sub_code || '').toLowerCase().includes(q);
        const matchMotif = (v.motif_name || '').toLowerCase().includes(q);
        if (!matchSub && !matchMotif) return false;
      }
      return true;
    });
  }, [variants, selectedModelId, searchQuery]);

  const handleQtyChange = (variantId: number, qty: number, maxStock: number) => {
    setErrorMsg(null);
    if (qty <= 0) {
      setSelectedItems((prev) => {
        const copy = { ...prev };
        delete copy[variantId];
        return copy;
      });
    } else {
      if (qty > maxStock) {
        setErrorMsg(`Stok tidak mencukupi! Maksimal ${maxStock} pcs.`);
        return;
      }
      setSelectedItems((prev) => ({
        ...prev,
        [variantId]: qty,
      }));
    }
  };

  const selectedCount = Object.keys(selectedItems).length;
  const totalPcs: number = (Object.values(selectedItems) as number[]).reduce((sum, q) => sum + q, 0);
  const totalSubtotal: number = Object.entries(selectedItems).reduce((sum, [varId, q]) => {
    const v = variants.find((item) => item.id === Number(varId));
    return sum + (v ? v.selling_price * Number(q) : 0);
  }, 0);

  const handleSubmit = () => {
    if (selectedCount === 0) {
      setErrorMsg('Pilih minimal 1 motif dan tentukan kuantitas pemesanan.');
      return;
    }

    const itemsToAdd = Object.entries(selectedItems).map(([varId, qty]) => ({
      variant_id: Number(varId),
      qty,
    }));

    setIsSubmitting(true);
    const res = addItemToOrder(order.id, itemsToAdd, salesName.trim() || 'Sales');
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menambahkan item.');
      return;
    }

    setSelectedItems({});
    onSuccess();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                Batch {nextBatchNo}
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Tambah Item ke Master Order: {order.id}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Customer: <span className="font-semibold text-slate-800">{order.customer_snapshot.name}</span> ({order.customer_snapshot.tier}) • Stok siap jual langsung dipotong otomatis saat ditambahkan.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters & Search */}
        <div className="p-4 border-b border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari subkode (e.g. KMSF-01) atau nama motif batik..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div>
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-blue-500"
            >
              <option value="ALL">Semua Model Produk</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.model_code} - {m.model_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Error notification */}
        {errorMsg && (
          <div className="mx-6 mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Motifs Grid */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Menampilkan {availableVariants.length} motif siap jual</span>
            <span>{selectedCount} motif dipilih ({totalPcs} pcs)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {availableVariants.map((v) => {
              const currentQty = selectedItems[v.id] || 0;
              const parent = models.find((m) => m.id === v.model_id);
              const remainingAfter = Math.max(0, v.stock_qty - currentQty);

              return (
                <div
                  key={v.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                    currentQty > 0
                      ? 'border-blue-500 bg-blue-50/40 shadow-xs ring-1 ring-blue-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                      <SafeImage src={v.image} alt={v.motif_name} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-blue-600">
                          {v.sub_code}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            v.stock_qty <= 5
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          Stok: {v.stock_qty} pcs
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 truncate mt-0.5">
                        {v.motif_name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {parent ? parent.model_name : '-'}
                      </p>
                      <p className="text-xs font-semibold text-slate-700 mt-1">
                        Rp {v.selling_price.toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>

                  {/* Qty controller */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {currentQty > 0 ? (
                        <span className="text-blue-700 font-semibold">
                          Sisa: {remainingAfter} pcs
                        </span>
                      ) : (
                        'Pilih kuantitas'
                      )}
                    </span>

                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(v.id, currentQty - 1, v.stock_qty)}
                        disabled={currentQty <= 0}
                        className="w-6 h-6 flex items-center justify-center rounded bg-white text-slate-600 disabled:opacity-40 shadow-2xs hover:bg-slate-50"
                      >
                        <Minus className="w-3 h-3" />
                      </button>

                      <input
                        type="number"
                        min="0"
                        max={v.stock_qty}
                        value={currentQty === 0 ? '' : currentQty}
                        placeholder="0"
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          handleQtyChange(v.id, isNaN(val) ? 0 : val, v.stock_qty);
                        }}
                        className="w-12 text-center text-xs font-bold bg-transparent outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => handleQtyChange(v.id, currentQty + 1, v.stock_qty)}
                        disabled={currentQty >= v.stock_qty}
                        className="w-6 h-6 flex items-center justify-center rounded bg-white text-slate-600 disabled:opacity-40 shadow-2xs hover:bg-slate-50"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer info & action */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-[11px] text-slate-500">Sales PIC:</p>
              <input
                type="text"
                value={salesName}
                onChange={(e) => setSalesName(e.target.value)}
                placeholder="Nama Sales"
                className="text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
            <div className="border-l border-slate-200 pl-3">
              <p className="text-[11px] text-slate-500">Tambahan Qty:</p>
              <p className="text-sm font-extrabold text-blue-600">
                +{totalPcs} pcs <span className="text-xs font-normal text-slate-500">({selectedCount} motif)</span>
              </p>
            </div>
            <div className="border-l border-slate-200 pl-3">
              <p className="text-[11px] text-slate-500">Subtotal Tambahan:</p>
              <p className="text-sm font-extrabold text-slate-900">
                +Rp {totalSubtotal.toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-100/80 transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={selectedCount === 0 || isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:pointer-events-none rounded-xl shadow-sm shadow-blue-500/20 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Simpan Batch {nextBatchNo} &amp; Potong Stok</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
