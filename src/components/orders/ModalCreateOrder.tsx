import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useProductStore } from '../../context/ProductContext';
import { useOrderStore } from '../../context/OrderContext';
import { useLogisticsStore } from '../../context/LogisticsContext';
import { Customer, PaymentMethod } from '../../types';
import {
  X,
  Search,
  Plus,
  Minus,
  AlertTriangle,
  CheckCircle2,
  User,
  Truck,
  CreditCard,
  Layers,
  ChevronDown,
  Send,
  Sparkles,
} from 'lucide-react';
import { TierBadge } from './OrderBadges';
import { SafeImage } from '../common/SafeImage';

interface ModalCreateOrderProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newOrderId: string) => void;
  onOpenExistingOrder?: (orderId: string) => void;
}

export const ModalCreateOrder: React.FC<ModalCreateOrderProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onOpenExistingOrder,
}) => {
  const { variants, models } = useProductStore();
  const { customers, createMasterOrder, getActiveOrderByCustomerId } = useOrderStore();
  const { activeLogistics } = useLogisticsStore();

  const [step, setStep] = useState<'customer' | 'items' | 'shipping'>('customer');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  // Search & dropdown state for Customer Selection
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const customerDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (customerDropdownRef.current && !customerDropdownRef.current.contains(event.target as Node)) {
        setIsCustomerDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Items selection state: { [variantId]: qty }
  const [selectedItems, setSelectedItems] = useState<Record<number, number>>({});
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [selectedModelFilter, setSelectedModelFilter] = useState<number | 'ALL'>('ALL');

  // Shipping & payment details
  const [selectedLogisticMode, setSelectedLogisticMode] = useState<string>('JNE Reguler');
  const [courierName, setCourierName] = useState('JNE Reguler');
  const [shippingCost, setShippingCost] = useState(18000);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transfer BCA');
  const [orderNotes, setOrderNotes] = useState('');

  // Sync initial logistic selection if activeLogistics exists
  useEffect(() => {
    if (activeLogistics.length > 0 && (!selectedLogisticMode || selectedLogisticMode === 'JNE Reguler')) {
      const defaultLog = activeLogistics.find((l) => l.name === 'JNE Reguler') || activeLogistics[0];
      if (defaultLog) {
        setSelectedLogisticMode(defaultLog.name);
        setCourierName(defaultLog.name);
        if (defaultLog.default_cost > 0 && shippingCost === 0) {
          setShippingCost(defaultLog.default_cost);
        }
      }
    }
  }, [activeLogistics]);

  // Dropship section state
  const [isDropship, setIsDropship] = useState(false);
  const [dropshipSenderName, setDropshipSenderName] = useState('');
  const [dropshipSenderPhone, setDropshipSenderPhone] = useState('');

  // Custom address overrides if needed
  const [customAddress, setCustomAddress] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customRecipient, setCustomRecipient] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if selected customer is VIP / Priority and has active order
  const selectedCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomerId) || null;
  }, [customers, selectedCustomerId]);

  const activeOrderForCustomer = useMemo(() => {
    if (!selectedCustomerId) return null;
    return getActiveOrderByCustomerId(selectedCustomerId);
  }, [selectedCustomerId, getActiveOrderByCustomerId]);

  // Filtered customer list for searchable dropdown (Customer nonaktif TIDAK dimunculkan)
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      // Exclude Nonaktif customers per requirement
      if (c.status === 'Nonaktif') {
        return false;
      }
      if (customerSearchQuery.trim()) {
        const q = customerSearchQuery.toLowerCase().trim();
        const matchName = (c.name || '').toLowerCase().includes(q);
        const matchCity = (c.city || '').toLowerCase().includes(q);
        const matchPhone = (c.phone || '').toLowerCase().includes(q);
        const matchStore = (c.store_name || '').toLowerCase().includes(q);
        if (!matchName && !matchCity && !matchPhone && !matchStore) return false;
      }
      return true;
    });
  }, [customers, customerSearchQuery]);

  // When customer changes, pre-populate shipping defaults
  const handleSelectCustomer = (c: Customer) => {
    setSelectedCustomerId(c.id);
    setCustomerSearchQuery(c.name || '');
    setCustomRecipient(c.name || '');
    setCustomPhone(c.phone || '');
    setCustomAddress(`${c.address || ''}, ${c.city || ''} (${c.postal_code || ''})`);
    setIsCustomerDropdownOpen(false);
    setErrorMsg(null);
  };

  // Filter available active variants with ready stock
  const availableVariants = useMemo(() => {
    return variants.filter((v) => {
      if (v.status !== 'Aktif') return false;
      if (selectedModelFilter !== 'ALL' && v.model_id !== selectedModelFilter) return false;
      if (itemSearchQuery.trim()) {
        const q = itemSearchQuery.toLowerCase().trim();
        const matchSub = (v.sub_code || '').toLowerCase().includes(q);
        const matchMotif = (v.motif_name || '').toLowerCase().includes(q);
        if (!matchSub && !matchMotif) return false;
      }
      return true;
    });
  }, [variants, selectedModelFilter, itemSearchQuery]);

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
        setErrorMsg(`Stok tidak mencukupi! Tersedia hanya ${maxStock} pcs.`);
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
  const subtotalAmount: number = Object.entries(selectedItems).reduce((sum, [varId, q]) => {
    const v = variants.find((item) => item.id === Number(varId));
    return sum + (v ? v.selling_price * Number(q) : 0);
  }, 0);
  const grandTotal = Math.max(0, subtotalAmount - discountAmount + shippingCost);

  const handleSubmitOrder = () => {
    if (!selectedCustomerId) {
      setErrorMsg('Pilih customer terlebih dahulu.');
      setStep('customer');
      return;
    }

    if (activeOrderForCustomer && (selectedCustomer?.tier === 'VIP' || selectedCustomer?.tier === 'Priority')) {
      setErrorMsg(`Customer ${selectedCustomer.tier} sudah memiliki Master Order aktif (${activeOrderForCustomer.id}). Tambahkan order pada Master Order tersebut.`);
      return;
    }

    if (selectedCount === 0) {
      setErrorMsg('Pilih minimal 1 motif batik untuk order.');
      setStep('items');
      return;
    }

    if (isDropship && !dropshipSenderName.trim()) {
      setErrorMsg('Harap isi Nama Pengirim untuk pengiriman Dropship.');
      setStep('shipping');
      return;
    }

    const itemsInput = Object.entries(selectedItems).map(([varId, qty]) => ({
      variant_id: Number(varId),
      qty,
    }));

    setIsSubmitting(true);
    const res = createMasterOrder({
      customer_id: selectedCustomerId,
      items: itemsInput,
      notes: orderNotes,
      discount_amount: discountAmount,
      shipping_cost: shippingCost,
      courier_name: courierName,
      custom_recipient_name: customRecipient,
      custom_recipient_phone: customPhone,
      custom_shipping_address: customAddress,
      payment_method: paymentMethod,
      is_dropship: isDropship,
      dropship_sender_name: isDropship ? dropshipSenderName : undefined,
      dropship_sender_phone: isDropship ? dropshipSenderPhone : undefined,
    });
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Gagal membuat Master Order.');
      return;
    }

    if (res.newOrder) {
      onSuccess(res.newOrder.id);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Buat Pesanan Baru
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stok siap jual pada motif akan langsung dipotong saat order DRAFT tersimpan.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Steps */}
        <div className="px-6 py-2.5 bg-slate-100/70 border-b border-slate-200 flex items-center gap-4 text-xs font-semibold">
          <button
            onClick={() => setStep('customer')}
            className={`flex items-center gap-1.5 py-1 px-3 rounded-lg transition-colors ${
              step === 'customer'
                ? 'bg-blue-600 text-white shadow-xs'
                : selectedCustomerId
                ? 'text-emerald-700 bg-emerald-50'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span>
            <span>Pilih Customer {selectedCustomer && `(${selectedCustomer.name})`}</span>
          </button>

          <span className="text-slate-400">→</span>

          <button
            onClick={() => {
              if (selectedCustomerId) setStep('items');
            }}
            disabled={!selectedCustomerId}
            className={`flex items-center gap-1.5 py-1 px-3 rounded-lg transition-colors ${
              step === 'items'
                ? 'bg-blue-600 text-white shadow-xs'
                : selectedCount > 0
                ? 'text-emerald-700 bg-emerald-50'
                : 'text-slate-400 disabled:opacity-50'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span>
            <span>Pilih Motif &amp; Stok {selectedCount > 0 && `(${totalPcs} pcs)`}</span>
          </button>

          <span className="text-slate-400">→</span>

          <button
            onClick={() => {
              if (selectedCustomerId && selectedCount > 0) setStep('shipping');
            }}
            disabled={!selectedCustomerId || selectedCount === 0}
            className={`flex items-center gap-1.5 py-1 px-3 rounded-lg transition-colors ${
              step === 'shipping'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-400 disabled:opacity-50'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span>
            <span>Pengiriman &amp; Pembayaran</span>
          </button>
        </div>

        {/* Error notification */}
        {errorMsg && (
          <div className="mx-6 mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="flex-1">{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: CUSTOMER SELECTION (SEARCHABLE DROPDOWN) */}
        {step === 'customer' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Pilih Customer Pemesan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ketik langsung di kolom pencarian di bawah untuk menemukan dan memilih customer.
              </p>
            </div>

            <div className="max-w-2xl space-y-4">
              {/* Direct Single Searchable Customer Field */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Pilih / Cari Customer <span className="text-rose-500">*</span></span>
                  {customerSearchQuery && (
                    <span className="text-[11px] text-slate-400 font-normal">
                      Hasil: {filteredCustomers.length} customer
                    </span>
                  )}
                </label>

                {/* Single direct search bar */}
                <div className="relative" ref={customerDropdownRef}>
                  <div className="relative flex items-center">
                    <Search className="w-4 h-4 absolute left-3.5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      id="input-search-customer-direct"
                      value={customerSearchQuery}
                      onChange={(e) => {
                        setCustomerSearchQuery(e.target.value);
                        setIsCustomerDropdownOpen(true);
                      }}
                      onFocus={() => setIsCustomerDropdownOpen(true)}
                      placeholder="Ketik nama customer, kota, atau nomor telepon..."
                      className="w-full text-xs sm:text-sm pl-10 pr-20 py-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 text-slate-900 placeholder:text-slate-400 shadow-2xs transition-all"
                    />
                    <div className="absolute right-2.5 flex items-center gap-1">
                      {customerSearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomerSearchQuery('');
                            setSelectedCustomerId(null);
                            setIsCustomerDropdownOpen(true);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
                          title="Hapus pencarian"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCustomerDropdownOpen((prev) => !prev)}
                        className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
                        title={isCustomerDropdownOpen ? 'Tutup daftar' : 'Buka daftar customer'}
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isCustomerDropdownOpen ? 'rotate-180 text-blue-600' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Dropdown Options List */}
                  {isCustomerDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                      {/* Customer list status notice */}
                      <div className="px-3 py-2 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Hanya Menampilkan Customer Aktif
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {filteredCustomers.length} customer aktif
                        </span>
                      </div>

                      {/* Dropdown Options List */}
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 custom-scrollbar">
                        {filteredCustomers.length === 0 ? (
                          <div className="p-6 text-center text-xs text-slate-500">
                            Tidak ditemukan customer dengan kata kunci &quot;{customerSearchQuery}&quot;
                          </div>
                        ) : (
                          filteredCustomers.map((c) => {
                            const isSelected = selectedCustomerId === c.id;
                            const activeOrder = getActiveOrderByCustomerId(c.id);

                            return (
                              <div
                                key={c.id}
                                onClick={() => handleSelectCustomer(c)}
                                className={`p-3 hover:bg-blue-50/70 cursor-pointer transition-colors flex items-center justify-between ${
                                  isSelected ? 'bg-blue-50/90' : ''
                                }`}
                              >
                                <div className="min-w-0 pr-3 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-slate-900">
                                      {c.name}
                                    </span>
                                    <span
                                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                        c.status === 'Aktif'
                                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                                      }`}
                                    >
                                      {c.status}
                                    </span>
                                    {activeOrder ? (
                                      <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                        Ada Order Aktif ({activeOrder.id})
                                      </span>
                                    ) : (
                                      <span className="text-[10px] px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-500 border border-slate-200">
                                        Belum Ada Order Aktif
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500">
                                    {c.city} • {c.phone}
                                  </p>
                                </div>

                                {isSelected && (
                                  <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                                    ✓
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Selected Customer Highlight Card */}
                {selectedCustomer && (
                  <div className="p-3.5 bg-gradient-to-r from-blue-50/90 via-slate-50/90 to-blue-50/50 border border-blue-200 rounded-xl flex items-center justify-between shadow-2xs animate-in fade-in duration-150">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                        {(selectedCustomer.name || 'CU').substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">
                            Customer Terpilih: {selectedCustomer.name}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              selectedCustomer.status === 'Aktif'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {selectedCustomer.status}
                          </span>
                          {activeOrderForCustomer ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Ada Order Aktif ({activeOrderForCustomer.id})
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-500 border border-slate-200">
                              Belum Ada Order Aktif
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 truncate mt-0.5">
                          {selectedCustomer.city} • {selectedCustomer.phone}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomerId(null);
                        setCustomerSearchQuery('');
                        setIsCustomerDropdownOpen(true);
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold px-2.5 py-1.5 hover:bg-blue-100/60 border border-blue-200 rounded-lg transition-colors shrink-0 ml-2 cursor-pointer"
                    >
                      Ganti Customer
                    </button>
                  </div>
                )}
              </div>

              {/* Warning block if selected customer has active order (VIP / Priority) */}
              {activeOrderForCustomer && (selectedCustomer?.tier === 'VIP' || selectedCustomer?.tier === 'Priority') && (
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-800">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Aturan Penambahan Master Order VIP/Priority:</span>
                  </div>
                  <p>
                    Customer <strong>{selectedCustomer.name}</strong> ({selectedCustomer.tier}) saat ini sudah memiliki Master Order aktif bernomor <strong>{activeOrderForCustomer.id}</strong> dengan status <strong>{activeOrderForCustomer.status}</strong>.
                  </p>
                  <div className="pt-1 flex items-center gap-2">
                    {onOpenExistingOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenExistingOrder(activeOrderForCustomer.id);
                        }}
                        className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                      >
                        Buka &amp; Tambah Item ke {activeOrderForCustomer.id} →
                      </button>
                    )}
                    <span className="text-[11px] text-amber-700">
                      Atau selesaikan/batalkan order aktif terlebih dahulu jika ingin membuat order terpisah.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: SELECT ITEMS & STOCKS */}
        {step === 'items' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Search and Model filter */}
            <div className="p-4 border-b border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={itemSearchQuery}
                  onChange={(e) => setItemSearchQuery(e.target.value)}
                  placeholder="Cari motif atau subkode produk..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <select
                  value={selectedModelFilter}
                  onChange={(e) => setSelectedModelFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-blue-500"
                >
                  <option value="ALL">Semua Model Batik</option>
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.model_code} - {m.model_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Motifs Grid */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {availableVariants.map((v) => {
                  const currentQty = selectedItems[v.id] || 0;
                  const parent = models.find((m) => m.id === v.model_id);
                  const remainingStock = Math.max(0, v.stock_qty - currentQty);

                  return (
                    <div
                      key={v.id}
                      className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                        currentQty > 0
                          ? 'border-blue-500 bg-blue-50/40 ring-1 ring-blue-500/20'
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

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          {currentQty > 0 ? (
                            <span className="text-blue-700 font-semibold">
                              Sisa: {remainingStock} pcs
                            </span>
                          ) : (
                            'Tentukan qty'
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
          </div>
        )}

        {/* STEP 3: SHIPPING & PAYMENT SUMMARY */}
        {step === 'shipping' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Shipping Destination & Dropship Snapshot */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Truck className="w-4 h-4 text-blue-600" />
                  <span>Snapshot Alamat Pengiriman</span>
                </div>

                {/* Section: Kirim Sebagai Dropship */}
                <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="checkbox-is-dropship" className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        id="checkbox-is-dropship"
                        type="checkbox"
                        checked={isDropship}
                        onChange={(e) => setIsDropship(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-blue-600" />
                        Kirim Sebagai Dropship
                      </span>
                    </label>
                    {isDropship && (
                      <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Mode Dropship Aktif
                      </span>
                    )}
                  </div>

                  {isDropship && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 animate-in fade-in duration-150">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">
                          Nama Pengirim <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={dropshipSenderName}
                          onChange={(e) => setDropshipSenderName(e.target.value)}
                          placeholder="Contoh: Toko Batik Berkah"
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">
                          Nomor Telp <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={dropshipSenderPhone}
                          onChange={(e) => setDropshipSenderPhone(e.target.value)}
                          placeholder="Contoh: 08123456789"
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500 focus:bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Nama Penerima</label>
                  <input
                    type="text"
                    value={customRecipient}
                    onChange={(e) => setCustomRecipient(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600">No. Telepon Penerima</label>
                  <input
                    type="text"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Alamat Lengkap Tujuan</label>
                  <textarea
                    rows={2}
                    value={customAddress}
                    onChange={(e) => setCustomAddress(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                      <span>Pilihan Ekspedisi / Logistik <span className="text-rose-500">*</span></span>
                      <span className="text-[10px] text-blue-600 font-medium">Bentuk Dropdown</span>
                    </label>

                    <select
                      value={selectedLogisticMode}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedLogisticMode(val);
                        if (val === '__CUSTOM__') {
                          // Clear or allow typing custom name
                          if (activeLogistics.some((l) => l.name === courierName)) {
                            setCourierName('');
                          }
                        } else {
                          const match = activeLogistics.find((l) => l.name === val);
                          if (match) {
                            setCourierName(match.name);
                            if (match.default_cost > 0) {
                              setShippingCost(match.default_cost);
                            }
                          }
                        }
                      }}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 mt-1 outline-none focus:border-blue-500 font-medium cursor-pointer"
                    >
                      <option value="">-- Pilih Jenis Logistik --</option>
                      <optgroup label="Ekspedisi Terdaftar (Master Logistik)">
                        {activeLogistics.map((log) => (
                          <option key={log.id} value={log.name}>
                            {log.name} ({log.service_type}){log.default_cost > 0 ? ` - Acuan: Rp ${log.default_cost.toLocaleString('id-ID')}` : ''}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Pilihan Bebas">
                        <option value="__CUSTOM__">⚡ CUSTOM (Sales Isi Nama &amp; Nominal Bebas)</option>
                      </optgroup>
                    </select>
                  </div>

                  {/* If CUSTOM selected: show text input for sales to enter custom courier name */}
                  {selectedLogisticMode === '__CUSTOM__' && (
                    <div className="p-2.5 bg-purple-50/80 border border-purple-200 rounded-xl space-y-1.5 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-purple-900 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                          Logistik CUSTOM Dipilih
                        </span>
                        <span className="text-[10px] bg-purple-200/80 text-purple-800 px-1.5 py-0.5 rounded font-bold">
                          Bebas Nama &amp; Tarif
                        </span>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-700 block mb-1">
                          Nama Logistik / Ekspedisi Custom <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={courierName}
                          onChange={(e) => setCourierName(e.target.value)}
                          placeholder="Tulis nama kurir/travel/cargo (e.g. Travel Rama Sakti, Laris Cargo Solo, dsb.)..."
                          className="w-full text-xs bg-white border border-purple-300 rounded-lg p-2 outline-none focus:border-purple-600 font-medium"
                          autoFocus
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                      <span>Biaya Ongkir (Rp)</span>
                      {selectedLogisticMode === '__CUSTOM__' && (
                        <span className="text-[10px] text-purple-700 font-semibold">Nominal Bebas Diatur Sales</span>
                      )}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={shippingCost}
                      onChange={(e) => setShippingCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      placeholder="0"
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500 font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* Payment & Order Summary */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Metode Pembayaran &amp; Ringkasan</span>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Metode Bayar</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500"
                  >
                    <option value="Transfer BCA">Transfer Bank BCA</option>
                    <option value="Transfer Mandiri">Transfer Bank Mandiri</option>
                    <option value="Transfer BRI">Transfer Bank BRI</option>
                    <option value="QRIS">QRIS Standar</option>
                    <option value="COD">Cash On Delivery (COD)</option>
                    <option value="Tempo VIP (14 Hari)">Tempo VIP (14 Hari)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Potongan / Diskon (Rp)</label>
                  <input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    placeholder="0"
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Catatan Order / Sales</label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Contoh: Packing kado, minta kirim hari Senin..."
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 mt-1 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Total Kuantitas ({selectedCount} Motif):</span>
                    <span className="font-bold text-slate-800">{totalPcs} pcs (~{(totalPcs * 0.25).toFixed(1)} kg)</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal Produk:</span>
                    <span>Rp {subtotalAmount.toLocaleString('id-ID')}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Diskon:</span>
                      <span>-Rp {discountAmount.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-500">
                    <span>Biaya Ongkir:</span>
                    <span>Rp {shippingCost.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Total Tagihan:</span>
                    <span className="text-blue-600">Rp {grandTotal.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {selectedCustomer && (
              <div className="text-xs">
                <span className="text-slate-400">Customer: </span>
                <span className="font-bold text-slate-800">{selectedCustomer.name}</span>
              </div>
            )}
            {selectedCount > 0 && (
              <div className="text-xs border-l border-slate-200 pl-3">
                <span className="text-slate-400">Total: </span>
                <span className="font-extrabold text-blue-600">{totalPcs} pcs (Rp {grandTotal.toLocaleString('id-ID')})</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step === 'items' && (
              <button
                type="button"
                onClick={() => setStep('customer')}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
              >
                ← Kembali
              </button>
            )}

            {step === 'shipping' && (
              <button
                type="button"
                onClick={() => setStep('items')}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
              >
                ← Ubah Motif
              </button>
            )}

            {step === 'customer' && (
              <button
                type="button"
                onClick={() => {
                  if (activeOrderForCustomer && (selectedCustomer?.tier === 'VIP' || selectedCustomer?.tier === 'Priority')) {
                    setErrorMsg(`Customer ${selectedCustomer.tier} memiliki Master Order aktif. Buka order tersebut untuk menambah item.`);
                    return;
                  }
                  if (!selectedCustomerId) {
                    setErrorMsg('Pilih customer terlebih dahulu.');
                    return;
                  }
                  setStep('items');
                }}
                disabled={!selectedCustomerId || Boolean(activeOrderForCustomer && (selectedCustomer?.tier === 'VIP' || selectedCustomer?.tier === 'Priority'))}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors"
              >
                Lanjut Pilih Motif →
              </button>
            )}

            {step === 'items' && (
              <button
                type="button"
                onClick={() => {
                  if (selectedCount === 0) {
                    setErrorMsg('Pilih minimal 1 motif dengan kuantitas > 0.');
                    return;
                  }
                  setStep('shipping');
                }}
                disabled={selectedCount === 0}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors"
              >
                Lanjut Pengiriman ({totalPcs} pcs) →
              </button>
            )}

            {step === 'shipping' && (
              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-6 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-sm shadow-emerald-600/20 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan Order (DRAFT) &amp; Potong Stok</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
