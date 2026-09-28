import React, { useState, useMemo } from 'react';
import {
  Truck,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  RotateCcw,
  Info,
  Layers,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Package,
} from 'lucide-react';
import { useLogisticsStore } from '../../context/LogisticsContext';
import { useSettings } from '../../context/SettingsContext';
import { LogisticService, LogisticServiceType } from '../../types';

interface LogisticManagementViewProps {
  onShowToast: (msg: string) => void;
  onNavigateToNewOrder?: () => void;
}

const SERVICE_TYPES: LogisticServiceType[] = [
  'Reguler',
  'Kargo / Trucking',
  'Express / Next Day',
  'Instan / Sameday',
  'Ambil Sendiri',
  'Lainnya',
];

export const LogisticManagementView: React.FC<LogisticManagementViewProps> = ({
  onShowToast,
  onNavigateToNewOrder,
}) => {
  const {
    logistics,
    activeLogistics,
    addLogistic,
    updateLogistic,
    deleteLogistic,
    toggleLogisticStatus,
    resetToDefaultLogistics,
  } = useLogisticsStore();
  const { hasModuleAccess } = useSettings();
  const canEditLogistics = hasModuleAccess('shipping', 'edit');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | 'Aktif' | 'Nonaktif'>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLogistic, setEditingLogistic] = useState<LogisticService | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    service_type: 'Reguler' as LogisticServiceType,
    default_cost: 0,
    is_active: true,
    description: '',
  });

  // Modal Delete Confirm
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filtered logistics
  const filteredLogistics = useMemo(() => {
    return logistics.filter((item) => {
      if (selectedStatusFilter === 'Aktif' && !item.is_active) return false;
      if (selectedStatusFilter === 'Nonaktif' && item.is_active) return false;
      if (selectedTypeFilter !== 'ALL' && item.service_type !== selectedTypeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (item.name || '').toLowerCase().includes(q);
        const matchCode = (item.code || '').toLowerCase().includes(q);
        const matchDesc = (item.description || '').toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchDesc) return false;
      }
      return true;
    });
  }, [logistics, selectedStatusFilter, selectedTypeFilter, searchQuery]);

  const handleOpenAdd = () => {
    setEditingLogistic(null);
    setFormData({
      name: '',
      code: '',
      service_type: 'Reguler',
      default_cost: 0,
      is_active: true,
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: LogisticService) => {
    setEditingLogistic(item);
    setFormData({
      name: item.name,
      code: item.code,
      service_type: item.service_type,
      default_cost: item.default_cost,
      is_active: item.is_active,
      description: item.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      onShowToast('Nama logistik wajib diisi!');
      return;
    }

    if (editingLogistic) {
      updateLogistic(editingLogistic.id, {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase() || formData.name.slice(0, 4).toUpperCase(),
        service_type: formData.service_type,
        default_cost: Number(formData.default_cost) || 0,
        is_active: formData.is_active,
        description: formData.description.trim(),
      });
      onShowToast(`Jenis logistik "${formData.name}" berhasil diperbarui!`);
    } else {
      addLogistic({
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase() || formData.name.slice(0, 4).toUpperCase(),
        service_type: formData.service_type,
        default_cost: Number(formData.default_cost) || 0,
        is_active: formData.is_active,
        description: formData.description.trim(),
      });
      onShowToast(`Jenis logistik "${formData.name}" berhasil ditambahkan!`);
    }

    setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    deleteLogistic(id);
    setDeletingId(null);
    onShowToast('Jenis logistik berhasil dihapus.');
  };

  const getTypeBadgeClass = (type: LogisticServiceType) => {
    switch (type) {
      case 'Kargo / Trucking':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Express / Next Day':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Ambil Sendiri':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Instan / Sameday':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Manajemen Logistik &amp; Ekspedisi
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Grosir Batik Abdurrahman
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Atur jenis-jenis ekspedisi yang akan ditampilkan di dropdown form pesanan baru sales. Tersedia juga opsi otomatis <strong>CUSTOM</strong> pada form order.
          </p>
        </div>

        {canEditLogistics && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset daftar logistik ke konfigurasi standar grosir?')) {
                  resetToDefaultLogistics();
                  onShowToast('Daftar logistik direset ke setelan standar.');
                }
              }}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Kembalikan opsi logistik standar"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Reset Default</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Logistik</span>
            </button>
          </div>
        )}
      </div>

      {/* Info Banner on Form Integration & CUSTOM option */}
      <div className="p-4 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-200/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Truck className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <p className="font-bold text-slate-900 flex items-center gap-2">
              <span>Integrasi Dropdown Form Pesanan Baru</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                Fitur Aktif
              </span>
            </p>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              Semua logistik dengan status <strong>Aktif</strong> akan otomatis muncul sebagai opsi dropdown saat sales membuat pesanan baru. Pilihan <strong>CUSTOM</strong> selalu tersedia di posisi bawah dropdown agar sales leluasa mengisi nama ekspedisi &amp; nominal ongkir khusus.
            </p>
          </div>
        </div>

        {onNavigateToNewOrder && (
          <button
            type="button"
            onClick={onNavigateToNewOrder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-200 rounded-xl transition-colors shrink-0 shadow-2xs self-start md:self-auto"
          >
            <span>Buka Form Pesanan Baru</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Ekspedisi</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{logistics.length}</span>
            <span className="text-xs text-slate-500 font-medium">Layanan</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">Aktif di Form Order</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-emerald-600">{activeLogistics.length}</span>
            <span className="text-xs text-slate-500 font-medium">Tampil di Dropdown</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Nonaktif</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-600">{logistics.length - activeLogistics.length}</span>
            <span className="text-xs text-slate-500 font-medium">Disembunyikan</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-purple-200/80 bg-gradient-to-br from-white to-purple-50/40 shadow-2xs">
          <p className="text-[11px] font-semibold text-purple-600 uppercase tracking-wider">Opsi Tambahan</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-base font-extrabold text-purple-700">CUSTOM</span>
            <span className="text-xs text-purple-600 font-medium">(Bebas Input)</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama ekspedisi, kode (JNE, BARAKA, SICEPAT), atau keterangan..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="w-full md:w-auto text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="ALL">Semua Jenis Layanan</option>
              {SERVICE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
              className="w-full md:w-auto text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              <option value="Aktif">Aktif (Tampil)</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logistics Table View */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4">Nama Ekspedisi &amp; Kode</th>
                <th className="py-3 px-4">Jenis Layanan</th>
                <th className="py-3 px-4">Tarif Acuan Default</th>
                <th className="py-3 px-4">Tampil di Form Order</th>
                <th className="py-3 px-4">Keterangan / Catatan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogistics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Truck className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold">Tidak ada data logistik yang sesuai filter.</p>
                    <p className="text-[11px] mt-0.5">Coba ubah kata kunci pencarian atau tambah logistik baru.</p>
                  </td>
                </tr>
              ) : (
                filteredLogistics.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      !item.is_active ? 'opacity-65 bg-slate-50/30' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 text-center text-slate-400 font-mono text-[11px]">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-xs">{item.name}</p>
                          <span className="font-mono text-[10px] text-slate-500 font-semibold bg-slate-100 px-1.5 py-0.5 rounded">
                            {item.code}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${getTypeBadgeClass(
                          item.service_type
                        )}`}
                      >
                        {item.service_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {item.default_cost > 0 ? (
                        <div>
                          <span className="font-bold text-slate-900 text-xs">
                            Rp {item.default_cost.toLocaleString('id-ID')}
                          </span>
                          <p className="text-[10px] text-slate-400">Dapat diedit saat order</p>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Dihitung Manual / Rp 0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {canEditLogistics ? (
                        <button
                          type="button"
                          onClick={() => {
                            toggleLogisticStatus(item.id);
                            onShowToast(
                              `Status "${item.name}" diubah menjadi ${!item.is_active ? 'AKTIF (Tampil di form)' : 'NONAKTIF'}`
                            );
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer border ${
                            item.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                          title="Klik untuk ubah visibilitas di form order"
                        >
                          {item.is_active ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Tampil (Aktif)</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-slate-400" />
                              <span>Disembunyikan</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <div
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-default ${
                            item.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {item.is_active ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Tampil (Aktif)</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-slate-400" />
                              <span>Disembunyikan</span>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed">
                        {item.description || '-'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {canEditLogistics ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Logistik"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingId(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Logistik"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Lihat Saja</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT LOGISTIK */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-scale-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingLogistic ? 'Edit Jenis Logistik' : 'Tambah Jenis Logistik Baru'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Atur ekspedisi untuk pilihan form pesanan baru
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Ekspedisi / Logistik <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Baraka Sarana Tama Cargo, J&T Cargo, dsb."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kode Singkat</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="Contoh: BARAKA"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jenis Layanan</label>
                  <select
                    value={formData.service_type}
                    onChange={(e) =>
                      setFormData({ ...formData, service_type: e.target.value as LogisticServiceType })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-medium cursor-pointer"
                  >
                    {SERVICE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nominal Acuan Ongkir Default (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.default_cost}
                  onChange={(e) =>
                    setFormData({ ...formData, default_cost: Math.max(0, parseInt(e.target.value, 10) || 0) })
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-semibold text-slate-900"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Biaya ini akan otomatis terisi saat opsi ini dipilih di form order, namun sales tetap bisa menyesuaikannya.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan / Catatan</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Contoh: Kargo khusus kiriman grosir minimal 10 kg, jangkauan Jawa-Bali..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Tampilkan di Form Pesanan Baru</p>
                  <p className="text-[10px] text-slate-500">
                    Jika dicentang, opsi ini akan muncul di dropdown kurir order.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors"
                >
                  {editingLogistic ? 'Simpan Perubahan' : 'Tambah Logistik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-200 shadow-xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Hapus Jenis Logistik?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Data jenis ekspedisi ini akan dihapus dari sistem. Pesanan lama yang telah dibuat tidak akan terpengaruh.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deletingId)}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
