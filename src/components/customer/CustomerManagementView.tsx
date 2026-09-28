import React, { useState, useMemo } from 'react';
import { useOrderStore } from '../../context/OrderContext';
import { useSettings } from '../../context/SettingsContext';
import { Customer, CustomerTier } from '../../types';
import {
  Search,
  Plus,
  Users,
  Crown,
  Star,
  UserCheck,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  ExternalLink,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Building2,
  FileSpreadsheet,
  Eye,
  Calendar,
  Upload,
  ChevronDown,
} from 'lucide-react';
import { TierBadge } from '../orders/OrderBadges';
import { ModalImportCustomer } from './ModalImportCustomer';
import { exportToExcel, exportToCSV } from '../../utils/excelHelper';

interface CustomerManagementViewProps {
  onSelectCustomerForOrder?: (customerId: number) => void;
  onShowToast: (msg: string) => void;
}

export const CustomerManagementView: React.FC<CustomerManagementViewProps> = ({
  onSelectCustomerForOrder,
  onShowToast,
}) => {
  const { customers, orders, addCustomer, updateCustomer, deleteCustomer } = useOrderStore();
  const { hasModuleAccess, canDeleteCustomers } = useSettings();
  const canEditCustomers = hasModuleAccess('customers', 'edit');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTierFilter, setSelectedTierFilter] = useState<CustomerTier | 'SEMUA'>('SEMUA');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'SEMUA' | 'Aktif' | 'Nonaktif'>('SEMUA');
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'orders_desc' | 'spending_desc'>('name_asc');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null);
  const [customerToView, setCustomerToView] = useState<Customer | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formStoreName, setFormStoreName] = useState('');
  const [formTier, setFormTier] = useState<CustomerTier>('Regular');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formPostalCode, setFormPostalCode] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [formError, setFormError] = useState<string | null>(null);

  // Customer statistics mapping
  const customerStats = useMemo(() => {
    const map = new Map<
      number,
      { totalOrders: number; totalSpending: number; activeOrdersCount: number; lastOrderDate: string | null }
    >();

    customers.forEach((c) => {
      map.set(c.id, { totalOrders: 0, totalSpending: 0, activeOrdersCount: 0, lastOrderDate: null });
    });

    orders.forEach((o) => {
      const entry = map.get(o.customer_id);
      if (entry) {
        entry.totalOrders += 1;
        entry.totalSpending += o.grand_total;
        if (['DRAFT', 'SIAP_PROSES', 'MENUNGGU_PAYMENT', 'PROCESSING'].includes(o.status)) {
          entry.activeOrdersCount += 1;
        }
        if (!entry.lastOrderDate || new Date(o.created_at) > new Date(entry.lastOrderDate)) {
          entry.lastOrderDate = o.created_at;
        }
      }
    });

    return map;
  }, [customers, orders]);

  // Counts
  const counts = useMemo(() => {
    return {
      total: customers.length,
      vip: customers.filter((c) => c.tier === 'VIP').length,
      priority: customers.filter((c) => c.tier === 'Priority').length,
      regular: customers.filter((c) => c.tier === 'Regular').length,
    };
  }, [customers]);

  // Filtered & sorted customers
  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => {
        if (selectedTierFilter !== 'SEMUA' && c.tier !== selectedTierFilter) {
          return false;
        }
        const custStatus = c.status || 'Aktif';
        if (selectedStatusFilter !== 'SEMUA' && custStatus !== selectedStatusFilter) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = (c.name || '').toLowerCase().includes(q);
          const matchStore = (c.store_name || '').toLowerCase().includes(q);
          const matchCity = (c.city || '').toLowerCase().includes(q);
          const matchPhone = (c.phone || '').toLowerCase().includes(q);
          if (!matchName && !matchStore && !matchCity && !matchPhone) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name_asc') {
          return (a.name || '').localeCompare(b.name || '');
        }
        if (sortBy === 'name_desc') {
          return (b.name || '').localeCompare(a.name || '');
        }
        const statA = customerStats.get(a.id) || { totalOrders: 0, totalSpending: 0 };
        const statB = customerStats.get(b.id) || { totalOrders: 0, totalSpending: 0 };
        if (sortBy === 'orders_desc') {
          return statB.totalOrders - statA.totalOrders;
        }
        if (sortBy === 'spending_desc') {
          return statB.totalSpending - statA.totalSpending;
        }
        return 0;
      });
  }, [customers, selectedTierFilter, selectedStatusFilter, searchQuery, sortBy, customerStats]);

  const openCreateModal = (tier: CustomerTier = 'Regular') => {
    setCustomerToEdit(null);
    setFormName('');
    setFormStoreName('');
    setFormTier(tier);
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormCity('');
    setFormPostalCode('');
    setFormNotes('');
    setFormStatus('Aktif');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setCustomerToEdit(customer);
    setFormName(customer.name);
    setFormStoreName(customer.store_name || '');
    setFormTier(customer.tier);
    setFormPhone(customer.phone);
    setFormEmail(customer.email || '');
    setFormAddress(customer.address);
    setFormCity(customer.city);
    setFormPostalCode(customer.postal_code || '');
    setFormNotes(customer.notes || '');
    setFormStatus(customer.status || 'Aktif');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Nama Customer wajib diisi.');
      return;
    }
    if (!formPhone.trim()) {
      setFormError('Nomor WhatsApp / Telepon wajib diisi.');
      return;
    }
    if (!formAddress.trim() || !formCity.trim()) {
      setFormError('Alamat dan Kota wajib diisi untuk tujuan pengiriman.');
      return;
    }

    if (customerToEdit) {
      updateCustomer(customerToEdit.id, {
        name: formName.trim(),
        store_name: formStoreName.trim() || undefined,
        tier: formTier,
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        city: formCity.trim(),
        postal_code: formPostalCode.trim(),
        notes: formNotes.trim() || undefined,
        status: formStatus,
      });
      onShowToast(`Data customer "${formName}" berhasil diperbarui.`);
    } else {
      const newCust = addCustomer({
        name: formName.trim(),
        store_name: formStoreName.trim() || undefined,
        tier: formTier,
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        city: formCity.trim(),
        postal_code: formPostalCode.trim(),
        notes: formNotes.trim() || undefined,
        status: formStatus,
        joined_date: new Date().toISOString(),
      });
      onShowToast(`Customer ${formTier} "${newCust.name}" berhasil ditambahkan.`);
    }

    setIsModalOpen(false);
  };

  const handleDelete = (customer: Customer) => {
    const stats = customerStats.get(customer.id);
    if (stats && stats.totalOrders > 0) {
      alert(`Customer "${customer.name}" memiliki ${stats.totalOrders} riwayat transaksi. Untuk menjaga integritas pembukuan, customer tidak dapat dihapus permanen. Ubah statusnya menjadi Nonaktif.`);
      return;
    }
    if (confirm(`Yakin ingin menghapus customer "${customer.name}"?`)) {
      deleteCustomer(customer.id);
      onShowToast(`Customer "${customer.name}" berhasil dihapus.`);
    }
  };

  const getCustomerExportData = () => {
    return filteredCustomers.map((c) => {
      const st = customerStats.get(c.id) || { totalSpending: 0, totalOrders: 0 };
      return {
        'ID Customer': c.id,
        'Nama Customer': c.name,
        'Nama Toko': c.store_name || '-',
        'Status Tier': c.tier,
        'Status Akun': c.status || 'Aktif',
        'No WhatsApp / Telepon': c.phone,
        'Email': c.email || '-',
        'Kota': c.city,
        'Alamat Lengkap': c.address,
        'Kode Pos': c.postal_code || '-',
        'Total Transaksi (Rp)': st.totalSpending,
        'Jumlah Order': st.totalOrders,
        'Tanggal Bergabung': c.joined_date ? c.joined_date.slice(0, 10) : '-',
      };
    });
  };

  const handleExportExcel = () => {
    const data = getCustomerExportData();
    exportToExcel(
      data,
      `Daftar_Customer_GrosirBatik_${new Date().toISOString().slice(0, 10)}.xlsx`,
      'Data Customer'
    );
    setShowExportDropdown(false);
    onShowToast('Data customer berhasil diexport ke Excel (.xlsx).');
  };

  const handleExportCSV = () => {
    const data = getCustomerExportData();
    exportToCSV(
      data,
      `Daftar_Customer_GrosirBatik_${new Date().toISOString().slice(0, 10)}.csv`
    );
    setShowExportDropdown(false);
    onShowToast('Data customer berhasil diexport ke CSV.');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span>Manajemen Customer</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {customers.length} Terdaftar
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola data pelanggan toko pusat, klasifikasi status tier (Reguler, VIP, Priority), riwayat belanja, dan alamat pengiriman.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap relative">
          {/* Tombol Import Excel / CSV */}
          {canEditCustomers && (
            <button
              type="button"
              id="btn-import-customer-excel"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              <span>Import Excel</span>
            </button>
          )}

          {/* Tombol Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              id="btn-export-customer-dropdown"
              onClick={() => setShowExportDropdown((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export Data</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showExportDropdown && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-lg z-20 py-1 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Download Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                  <span>Download CSV (.csv)</span>
                </button>
              </div>
            )}
          </div>

          {/* Tombol Tambah Customer Tunggal */}
          {canEditCustomers && (
            <button
              type="button"
              id="btn-tambah-customer"
              onClick={() => openCreateModal('Regular')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Customer</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Semua Customer</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{counts.total}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 p-3.5 rounded-2xl border border-amber-500/20 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
              <Crown className="w-3 h-3 text-amber-600" />
              <span>Customer VIP</span>
            </p>
            <p className="text-xl font-bold text-amber-950 mt-0.5">{counts.vip}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-700">
            <Crown className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 p-3.5 rounded-2xl border border-purple-500/20 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-purple-700 flex items-center gap-1">
              <Star className="w-3 h-3 text-purple-600" />
              <span>Customer Priority</span>
            </p>
            <p className="text-xl font-bold text-purple-950 mt-0.5">{counts.priority}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-700">
            <Star className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 p-3.5 rounded-2xl border border-blue-500/20 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-blue-700 flex items-center gap-1">
              <UserCheck className="w-3 h-3 text-blue-600" />
              <span>Customer Reguler</span>
            </p>
            <p className="text-xl font-bold text-blue-950 mt-0.5">{counts.regular}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-700">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Space-saving Dropdown Filters & Search */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
          {/* Search */}
          <div className="sm:col-span-12 lg:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="search-customer"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pelanggan, nama toko, kota, no WhatsApp..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2.5 outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Tier Status Dropdown */}
          <div className="sm:col-span-4 lg:col-span-3">
            <select
              id="filter-customer-tier"
              value={selectedTierFilter}
              onChange={(e) => setSelectedTierFilter(e.target.value as any)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="SEMUA">Status: Semua Tier ({counts.total})</option>
              <option value="VIP">Status: Khusus VIP ({counts.vip})</option>
              <option value="Priority">Status: Khusus Priority ({counts.priority})</option>
              <option value="Regular">Status: Khusus Reguler ({counts.regular})</option>
            </select>
          </div>

          {/* Active Status Dropdown */}
          <div className="sm:col-span-4 lg:col-span-2">
            <select
              id="filter-customer-status"
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="SEMUA">Status: Semua Akun</option>
              <option value="Aktif">Status: Hanya Aktif</option>
              <option value="Nonaktif">Status: Nonaktif</option>
            </select>
          </div>

          {/* Sort Dropdown */}
          <div className="sm:col-span-4 lg:col-span-2">
            <select
              id="sort-customer"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2.5 outline-none focus:border-blue-500 focus:bg-white text-slate-700 cursor-pointer"
            >
              <option value="name_asc">Nama: A &rarr; Z</option>
              <option value="name_desc">Nama: Z &rarr; A</option>
              <option value="orders_desc">Order Terbanyak</option>
              <option value="spending_desc">Total Belanja Terbesar</option>
            </select>
          </div>
        </div>

        {/* Active Filter Indicators */}
        {(selectedTierFilter !== 'SEMUA' || selectedStatusFilter !== 'SEMUA' || searchQuery) && (
          <div className="flex items-center gap-2 pt-1 border-t border-slate-100 flex-wrap text-[11px] text-slate-500">
            <span className="font-semibold text-slate-700">Filter Aktif:</span>
            {selectedTierFilter !== 'SEMUA' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                Tier: {selectedTierFilter}
                <button onClick={() => setSelectedTierFilter('SEMUA')} className="hover:text-amber-950 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            {selectedStatusFilter !== 'SEMUA' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                Akun: {selectedStatusFilter}
                <button onClick={() => setSelectedStatusFilter('SEMUA')} className="hover:text-slate-900 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                Pencarian: "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="hover:text-blue-900 ml-0.5">
                  &times;
                </button>
              </span>
            )}
            <button
              onClick={() => {
                setSelectedTierFilter('SEMUA');
                setSelectedStatusFilter('SEMUA');
                setSearchQuery('');
              }}
              className="text-rose-600 hover:text-rose-800 font-bold ml-1 hover:underline"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </div>

      {/* Customer Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5">Customer &amp; Toko</th>
                <th className="p-3.5">Status Tier</th>
                <th className="p-3.5">Kontak</th>
                <th className="p-3.5">Kota &amp; Alamat Kirim</th>
                <th className="p-3.5 text-right">Total Belanja</th>
                <th className="p-3.5 text-center">Order Aktif</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-slate-600">Tidak ada customer yang sesuai filter.</p>
                    <p className="text-xs mt-1">Coba sesuaikan kata kunci pencarian atau reset filter.</p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => {
                  const stats = customerStats.get(customer.id) || {
                    totalOrders: 0,
                    totalSpending: 0,
                    activeOrdersCount: 0,
                    lastOrderDate: null,
                  };
                  const isCustomerActive = (customer.status || 'Aktif') === 'Aktif';

                  return (
                    <tr
                      key={customer.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        !isCustomerActive ? 'opacity-60 bg-slate-50/40' : ''
                      }`}
                    >
                      {/* Name & Store */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                              customer.tier === 'VIP'
                                ? 'bg-amber-500/20 text-amber-700'
                                : customer.tier === 'Priority'
                                ? 'bg-purple-500/20 text-purple-700'
                                : 'bg-blue-500/20 text-blue-700'
                            }`}
                          >
                            {customer.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{customer.name}</p>
                            {customer.store_name ? (
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3 text-slate-400" />
                                <span>{customer.store_name}</span>
                              </p>
                            ) : (
                              <p className="text-[11px] text-slate-400 italic">Pelanggan Retail</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Tier Badge */}
                      <td className="p-3.5">
                        <TierBadge tier={customer.tier} />
                      </td>

                      {/* Contact */}
                      <td className="p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>{customer.phone}</span>
                        </div>
                        {customer.email && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Mail className="w-3 h-3" />
                            <span>{customer.email}</span>
                          </div>
                        )}
                      </td>

                      {/* City & Address */}
                      <td className="p-3.5 max-w-[200px]">
                        <p className="font-bold text-slate-800 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span className="truncate">{customer.city}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5" title={customer.address}>
                          {customer.address}
                        </p>
                      </td>

                      {/* Total Spending */}
                      <td className="p-3.5 text-right">
                        <p className="font-extrabold text-slate-900">
                          Rp {stats.totalSpending.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {stats.totalOrders} Transaksi
                        </p>
                      </td>

                      {/* Active Order */}
                      <td className="p-3.5 text-center">
                        {stats.activeOrdersCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            <span>{stats.activeOrdersCount} Order Aktif</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">&mdash;</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isCustomerActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {customer.status || 'Aktif'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCustomerToView(customer)}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                            title="Lihat profil detail customer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEditCustomers && (
                            <button
                              type="button"
                              onClick={() => openEditModal(customer)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Edit data customer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEditCustomers && canDeleteCustomers && (
                            <button
                              type="button"
                              onClick={() => handleDelete(customer)}
                              className="p-1.5 rounded-lg text-rose-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Hapus customer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT CUSTOMER */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {customerToEdit ? 'Edit Data Customer' : 'Tambah Customer Baru'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lengkapi data identitas, status tier (Reguler, VIP, Priority), dan alamat pengiriman
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Status Tier Customer Selection */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Status Tier Customer <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border cursor-pointer transition-all ${
                      formTier === 'Regular'
                        ? 'border-blue-500 bg-blue-50/70 text-blue-900 font-bold ring-1 ring-blue-400'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="tier"
                      value="Regular"
                      checked={formTier === 'Regular'}
                      onChange={() => setFormTier('Regular')}
                      className="sr-only"
                    />
                    <UserCheck className="w-4 h-4 mb-1 text-blue-600" />
                    <span>Reguler</span>
                    <span className="text-[9px] text-slate-400 font-normal">Umum / Retail</span>
                  </label>

                  <label
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border cursor-pointer transition-all ${
                      formTier === 'Priority'
                        ? 'border-purple-500 bg-purple-50/70 text-purple-900 font-bold ring-1 ring-purple-400'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="tier"
                      value="Priority"
                      checked={formTier === 'Priority'}
                      onChange={() => setFormTier('Priority')}
                      className="sr-only"
                    />
                    <Star className="w-4 h-4 mb-1 text-purple-600" />
                    <span>Priority</span>
                    <span className="text-[9px] text-slate-400 font-normal">Grosir / Reseller</span>
                  </label>

                  <label
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border cursor-pointer transition-all ${
                      formTier === 'VIP'
                        ? 'border-amber-500 bg-amber-50/70 text-amber-900 font-bold ring-1 ring-amber-400'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="tier"
                      value="VIP"
                      checked={formTier === 'VIP'}
                      onChange={() => setFormTier('VIP')}
                      className="sr-only"
                    />
                    <Crown className="w-4 h-4 mb-1 text-amber-600" />
                    <span>VIP</span>
                    <span className="text-[9px] text-slate-400 font-normal">Master Order & Tempo</span>
                  </label>
                </div>
              </div>

              {/* Nama Customer & Nama Toko */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Customer <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Ibu Hj. Endang"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Toko / Boutique <span className="text-slate-400 font-normal">(opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={formStoreName}
                    onChange={(e) => setFormStoreName(e.target.value)}
                    placeholder="e.g. Boutique Heritage Solo"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* No Telepon / WA & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    No. WhatsApp / Telepon <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email <span className="text-slate-400 font-normal">(opsional)</span>
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="customer@email.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Alamat Pengiriman */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Alamat Pengiriman Lengkap <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Jl. Raya No. XX, RT/RW, Kelurahan, Kecamatan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none resize-none"
                />
              </div>

              {/* Kota, Kode Pos & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kota / Kabupaten <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="Contoh: Surabaya"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kode Pos
                  </label>
                  <input
                    type="text"
                    value={formPostalCode}
                    onChange={(e) => setFormPostalCode(e.target.value)}
                    placeholder="60111"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Status Akun */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Status Keaktifan Akun
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Aktif">Aktif (Dapat membuat pesanan)</option>
                  <option value="Nonaktif">Nonaktif (Dibekukan sementara)</option>
                </select>
              </div>

              {/* Catatan Khusus */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Catatan Tambahan Customer
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="e.g. Preferensi ekspedisi Baraka Kargo, packing dus tebal..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              {/* Footer Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors"
                >
                  {customerToEdit ? 'Simpan Perubahan' : 'Simpan Customer Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Customer Modal */}
      {customerToView && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-lg flex items-center justify-center shadow-sm">
                  {(customerToView.name || 'CU').substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{customerToView.name}</h3>
                    <TierBadge tier={customerToView.tier} />
                  </div>
                  {customerToView.store_name && (
                    <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {customerToView.store_name}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomerToView(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              {/* Stats Summary */}
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Total Belanja</p>
                  <p className="text-xs font-black text-blue-700 mt-0.5">
                    Rp {(customerStats[customerToView.id]?.totalSpent || 0).toLocaleString('id-ID')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Total Order</p>
                  <p className="text-xs font-black text-slate-900 mt-0.5">
                    {customerStats[customerToView.id]?.orderCount || 0} Order
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Status Akun</p>
                  <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] mt-0.5 ${
                    customerToView.status === 'Aktif'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}>
                    {customerToView.status || 'Aktif'}
                  </span>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50/60">
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-slate-700">{customerToView.phone}</span>
                  </div>
                  <a
                    href={`https://wa.me/${customerToView.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    Chat WA <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {customerToView.email && (
                  <div className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-100">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="font-semibold text-slate-700">{customerToView.email}</span>
                  </div>
                )}

                <div className="p-2.5 rounded-xl border border-slate-100 space-y-1">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800 leading-relaxed">
                        {customerToView.address || 'Alamat belum diatur'}
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        Kota: <span className="font-semibold text-slate-700">{customerToView.city || '-'}</span> | Kode Pos: <span className="font-semibold text-slate-700">{customerToView.postal_code || '-'}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {customerToView.notes && (
                  <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/60">
                    <p className="text-[11px] font-bold text-amber-900">Catatan Khusus:</p>
                    <p className="text-slate-700 mt-0.5">{customerToView.notes}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              {canEditCustomers ? (
                <button
                  type="button"
                  onClick={() => {
                    const cust = customerToView;
                    setCustomerToView(null);
                    openEditModal(cust);
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Data
                </button>
              ) : <div />}
              <button
                type="button"
                onClick={() => setCustomerToView(null)}
                className="px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Import Excel / CSV */}
      <ModalImportCustomer
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={(count) => {
          onShowToast(`Berhasil mengimpor ${count} data customer baru ke sistem.`);
        }}
      />
    </div>
  );
};
