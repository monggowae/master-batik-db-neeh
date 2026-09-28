import React, { useState, useMemo } from 'react';
import { useIncomingGoodsStore } from '../../context/IncomingGoodsContext';
import { IncomingGoods, IncomingGoodsStatus } from '../../types';
import {
  Package,
  Calendar,
  Search,
  CheckCircle2,
  Clock,
  Building2,
  TrendingUp,
  Plus,
  Filter,
  XCircle,
  Eye,
  Layers,
  Sparkles,
  ArrowUpDown,
  Check,
  Trash2,
  Camera,
  FileText,
  ExternalLink,
  Download,
  X,
  RotateCcw,
  Edit2,
  FileSpreadsheet,
} from 'lucide-react';
import { ModalAcceptBarangDatang } from './ModalAcceptBarangDatang';
import { ModalTambahBarangDatang } from './ModalTambahBarangDatang';
import { ModalEditBarangDatang } from './ModalEditBarangDatang';
import { ModalImportBarangDatang } from './ModalImportBarangDatang';
import { SafeImage } from '../common/SafeImage';
import { useSettingsStore } from '../../context/SettingsContext';

interface BarangDatangViewProps {
  onShowToast: (msg: string) => void;
  onNavigateToProducts?: () => void;
}

type PeriodFilterType = 'ALL' | 'TODAY' | 'YESTERDAY' | 'LAST_7_DAYS' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM';

export const BarangDatangView: React.FC<BarangDatangViewProps> = ({
  onShowToast,
  onNavigateToProducts,
}) => {
  const {
    shipments,
    acceptShipment,
    allocateShipmentToStock,
    rejectShipment,
    addShipment,
    deleteShipment,
  } = useIncomingGoodsStore();
  const { activeRole, hasModuleAccess } = useSettingsStore();
  const canEditShipping = hasModuleAccess('inbound', 'edit') || hasModuleAccess('shipping', 'edit');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | IncomingGoodsStatus>('ALL');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilterType>('ALL');
  const [customDate, setCustomDate] = useState<string>('');
  const [workshopFilter, setWorkshopFilter] = useState<string>('ALL');

  // Modals
  const [acceptingShipment, setAcceptingShipment] = useState<IncomingGoods | null>(null);
  const [editingShipment, setEditingShipment] = useState<IncomingGoods | null>(null);
  const [isTambahOpen, setIsTambahOpen] = useState(false);
  const [isImportExcelOpen, setIsImportExcelOpen] = useState(false);
  const [viewDetailShipment, setViewDetailShipment] = useState<IncomingGoods | null>(null);
  const [selectedNotaToView, setSelectedNotaToView] = useState<{
    image: string;
    batch_code: string;
    workshop_name: string;
    receipt_number?: string;
    date: string;
  } | null>(null);

  // Metrics
  const metrics = useMemo(() => {
    const totalBatches = shipments.length;
    const pendingBatches = shipments.filter((s) => s.status === 'MENUNGGU_VERIFIKASI');
    const pendingPcs = pendingBatches.reduce((sum, s) => sum + s.total_qty, 0);
    const acceptedBatches = shipments.filter((s) => s.status === 'DITERIMA');
    const totalPcsAccepted = acceptedBatches.reduce((sum, s) => sum + s.total_qty, 0);
    const addedToStockPcs = acceptedBatches
      .filter((s) => s.accepted_option === 'MASUK_STOK_JUAL')
      .reduce((sum, s) => sum + s.total_qty, 0);

    return {
      totalBatches,
      pendingCount: pendingBatches.length,
      pendingPcs,
      totalPcsAccepted,
      addedToStockPcs,
    };
  }, [shipments]);

  // Unique workshops for dropdown
  const availableWorkshops = useMemo(() => {
    return Array.from(new Set(shipments.map((s) => s.workshop_name))).sort();
  }, [shipments]);

  // Filtered shipments
  const filteredShipments = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().slice(0, 10);

    const currentYearMonth = todayStr.slice(0, 7);

    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthStr = lastMonthDate.toISOString().slice(0, 7);

    return shipments
      .filter((s) => {
        // 1. Status filter
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;

        // 2. Workshop filter
        if (workshopFilter !== 'ALL' && s.workshop_name !== workshopFilter) return false;

        // 3. Period filter (Single Dropdown)
        if (periodFilter === 'TODAY' && s.date !== todayStr) return false;
        if (periodFilter === 'YESTERDAY' && s.date !== yesterdayStr) return false;
        if (periodFilter === 'LAST_7_DAYS' && (s.date < sevenDaysAgoStr || s.date > todayStr)) return false;
        if (periodFilter === 'THIS_MONTH' && !s.date.startsWith(currentYearMonth)) return false;
        if (periodFilter === 'LAST_MONTH' && !s.date.startsWith(lastMonthStr)) return false;
        if (periodFilter === 'CUSTOM' && customDate && s.date !== customDate) return false;

        // 4. Keyword search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchBatch = (s.batch_code || '').toLowerCase().includes(q);
          const matchWorkshop = (s.workshop_name || '').toLowerCase().includes(q);
          const matchNotes = (s.notes || '').toLowerCase().includes(q);
          const matchDate = (s.date || '').includes(q);
          const matchNota = (s.receipt_number || '').toLowerCase().includes(q);
          const matchItems = (s.items || []).some(
            (it) =>
              (it.sub_code || '').toLowerCase().includes(q) ||
              (it.motif_name || '').toLowerCase().includes(q) ||
              (it.model_name || '').toLowerCase().includes(q)
          );
          if (!matchBatch && !matchWorkshop && !matchNotes && !matchDate && !matchNota && !matchItems) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [shipments, statusFilter, workshopFilter, periodFilter, customDate, searchQuery]);

  const handleConfirmAccept = (shipmentId: string, addToStock: boolean, acceptedBy: string) => {
    const result = acceptShipment(shipmentId, addToStock, acceptedBy);
    if (result.success) {
      onShowToast(result.message);
    }
  };

  const handleReject = (shipment: IncomingGoods) => {
    const reason = prompt('Masukkan alasan penolakan barang datang (opsional):', 'Kondisi barang cacat / tidak sesuai PO');
    if (reason !== null) {
      rejectShipment(shipment.id, reason);
      onShowToast(`Barang datang ${shipment.batch_code} telah ditolak.`);
    }
  };

  const isFilterActive =
    statusFilter !== 'ALL' ||
    workshopFilter !== 'ALL' ||
    periodFilter !== 'ALL' ||
    customDate !== '' ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setStatusFilter('ALL');
    setWorkshopFilter('ALL');
    setPeriodFilter('ALL');
    setCustomDate('');
    setSearchQuery('');
  };

  return (
    <div id="barang-datang-view" className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Penerimaan Barang Datang (Gudang)
            </h2>
            <span className="px-2.5 py-0.5 text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded-full">
              Inbound Stock
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pantau penerimaan batik, cek lampiran foto nota pengrajin, dan alokasikan ke stok jual secara real-time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onNavigateToProducts && (
            <button
              type="button"
              onClick={onNavigateToProducts}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              Lihat Stok Produk
            </button>
          )}

          {canEditShipping && (
            <>
              <button
                id="btn-import-excel-barang-datang"
                type="button"
                onClick={() => setIsImportExcelOpen(true)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Import data barang datang dari file Excel / CSV"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Import Excel</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTambahOpen(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                + Catat Barang Datang
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Kloter */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Kloter Masuk
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {metrics.totalBatches}{' '}
            <span className="text-xs font-semibold text-slate-400">Kloter</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Surat jalan tercatat</p>
        </div>

        {/* Card 2: Menunggu Verifikasi */}
        <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-xs bg-gradient-to-br from-amber-50/40 to-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Menunggu Verifikasi
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-950 mt-2">
            {metrics.pendingCount}{' '}
            <span className="text-xs font-bold text-amber-800">
              ({metrics.pendingPcs.toLocaleString('id-ID')} PCS)
            </span>
          </p>
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            Butuh pengecekan fisik gudang
          </p>
        </div>

        {/* Card 3: Total Diterima */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total PCS Diterima
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {metrics.totalPcsAccepted.toLocaleString('id-ID')}{' '}
            <span className="text-xs font-semibold text-slate-400">PCS</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Lolos pengecekan fisik</p>
        </div>

        {/* Card 4: Masuk ke Stok Jual */}
        <div className="bg-white rounded-2xl p-5 border border-emerald-200/80 shadow-xs bg-gradient-to-br from-emerald-50/40 to-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Masuk ke Stok Jual
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-950 mt-2">
            +{metrics.addedToStockPcs.toLocaleString('id-ID')}{' '}
            <span className="text-xs font-bold text-emerald-700">PCS</span>
          </p>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">
            Sinkron ke Manajemen Produk
          </p>
        </div>
      </div>

      {/* REFINED FILTER BAR: 1 Dropdown Periode + Workshop + Status + Search */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Dropdown Filters Group */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {/* 1. SINGLE DROPDOWN PERIODE */}
            <div className="relative min-w-[190px]">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <select
                id="filter-periode-barang-datang"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value as PeriodFilterType)}
                className="w-full bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
              >
                <option value="ALL">Periode: Semua Waktu</option>
                <option value="TODAY">Periode: Hari Ini</option>
                <option value="YESTERDAY">Periode: Kemarin</option>
                <option value="LAST_7_DAYS">Periode: 7 Hari Terakhir</option>
                <option value="THIS_MONTH">Periode: Bulan Ini</option>
                <option value="LAST_MONTH">Periode: Bulan Lalu</option>
                <option value="CUSTOM">Periode: Pilih Tanggal Spesifik...</option>
              </select>
            </div>

            {/* If CUSTOM is selected, show date input */}
            {periodFilter === 'CUSTOM' && (
              <div className="relative animate-in fade-in zoom-in-95 duration-150">
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold border border-blue-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-blue-50/50 text-blue-900"
                  title="Pilih tanggal spesifik"
                />
              </div>
            )}

            {/* 2. MITRA PENGRAJIN / WORKSHOP DROPDOWN */}
            <div className="relative min-w-[190px]">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Building2 className="w-3.5 h-3.5" />
              </div>
              <select
                id="filter-workshop-barang-datang"
                value={workshopFilter}
                onChange={(e) => setWorkshopFilter(e.target.value)}
                className="w-full bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
              >
                <option value="ALL">Mitra: Semua Pengrajin</option>
                {availableWorkshops.map((ws) => (
                  <option key={ws} value={ws}>
                    {ws}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. STATUS DROPDOWN */}
            <div className="relative min-w-[180px]">
              <select
                id="filter-status-barang-datang"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
              >
                <option value="ALL">Status: Semua Kloter</option>
                <option value="MENUNGGU_VERIFIKASI">
                  Menunggu Verifikasi {metrics.pendingCount > 0 ? `(${metrics.pendingCount})` : ''}
                </option>
                <option value="DITERIMA">Sudah Diterima</option>
                <option value="DITOLAK">Ditolak</option>
              </select>
            </div>

            {/* Reset Filters Button */}
            {isFilterActive && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Reset semua filter ke default"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          {/* 4. KEYWORD SEARCH BOX */}
          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari batch, nota, motif, subcode..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Filter Summary Label */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
          <span>
            Menampilkan <strong className="text-slate-800">{filteredShipments.length}</strong> kloter dari total {shipments.length} penerimaan
          </span>
          {isFilterActive && (
            <span className="text-blue-600 font-semibold">
              Filter aktif: {statusFilter !== 'ALL' ? `[Status: ${statusFilter}] ` : ''}
              {workshopFilter !== 'ALL' ? `[Mitra: ${workshopFilter}] ` : ''}
              {periodFilter !== 'ALL' ? `[Periode: ${periodFilter}] ` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                <th className="py-3.5 px-4">Tanggal &amp; No. Batch</th>
                <th className="py-3.5 px-4">Pengrajin / Workshop</th>
                <th className="py-3.5 px-4">Foto Nota / Surat Jalan</th>
                <th className="py-3.5 px-4">Rincian Motif Masuk</th>
                <th className="py-3.5 px-4 text-center">Total Qty</th>
                <th className="py-3.5 px-4">Status &amp; Alokasi</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">Tidak ada data barang datang</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Coba ubah filter periode atau tambahkan catatan penerimaan baru.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredShipments.map((shipment) => {
                  const isPending = shipment.status === 'MENUNGGU_VERIFIKASI';
                  const isAccepted = shipment.status === 'DITERIMA';
                  const isRejected = shipment.status === 'DITOLAK';

                  return (
                    <tr
                      key={shipment.id}
                      className="hover:bg-slate-50/60 transition-colors group"
                    >
                      {/* Column 1: Date & Batch */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-bold text-slate-900">{shipment.date}</span>
                        </div>
                        <div className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60 w-fit mt-1">
                          {shipment.batch_code}
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          ID: {shipment.id}
                        </span>
                      </td>

                      {/* Column 2: Workshop & Receiver */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{shipment.workshop_name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Penerima: <span className="font-medium text-slate-700">{shipment.received_by}</span>
                        </div>
                        {shipment.notes && (
                          <p className="text-[10px] text-slate-400 italic mt-0.5 line-clamp-1">
                            &quot;{shipment.notes}&quot;
                          </p>
                        )}
                      </td>

                      {/* Column 3: Foto Nota / Surat Jalan Mitra */}
                      <td className="py-3.5 px-4 align-top">
                        {shipment.receipt_image ? (
                          <div className="flex items-center gap-2.5">
                            <div
                              onClick={() =>
                                setSelectedNotaToView({
                                  image: shipment.receipt_image!,
                                  batch_code: shipment.batch_code,
                                  workshop_name: shipment.workshop_name,
                                  receipt_number: shipment.receipt_number,
                                  date: shipment.date,
                                })
                              }
                              className="relative group/thumb cursor-pointer overflow-hidden rounded-lg border border-slate-200 shadow-2xs shrink-0 w-12 h-12 bg-slate-50"
                              title="Klik untuk melihat foto nota fisik"
                            >
                              <SafeImage
                                src={shipment.receipt_image}
                                alt="Nota Mitra"
                                className="w-full h-full object-cover group-hover/thumb:scale-110 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <Eye className="w-3.5 h-3.5" />
                              </div>
                            </div>

                            <div className="space-y-0.5">
                              {shipment.receipt_number ? (
                                <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60 block w-fit">
                                  {shipment.receipt_number}
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-600">
                                  Nota Terlampir
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedNotaToView({
                                    image: shipment.receipt_image!,
                                    batch_code: shipment.batch_code,
                                    workshop_name: shipment.workshop_name,
                                    receipt_number: shipment.receipt_number,
                                    date: shipment.date,
                                  })
                                }
                                className="text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Lihat Nota</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded inline-block font-medium">
                              Belum Ada Foto
                            </span>
                            {shipment.receipt_number && (
                              <p className="font-mono text-[10px] text-slate-500">
                                No: {shipment.receipt_number}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Column 4: Motif Items Preview */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1.5 max-w-sm">
                          {shipment.items.slice(0, 3).map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between gap-2 p-1.5 bg-slate-50/80 rounded-lg border border-slate-200/60 text-[11px]"
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                <SafeImage
                                  src={item.image}
                                  alt={item.motif_name}
                                  className="w-6 h-6 rounded object-cover border border-slate-200 shrink-0"
                                />
                                <span className="font-mono font-bold text-slate-900 bg-white px-1.5 py-0.2 rounded border border-slate-200 text-[10px]">
                                  {item.sub_code}
                                </span>
                                <span className="truncate font-medium text-slate-700">
                                  {item.motif_name}
                                </span>
                              </div>
                              <span className="font-bold text-slate-800 shrink-0">
                                +{item.qty_received} pcs
                              </span>
                            </div>
                          ))}

                          {shipment.items.length > 3 && (
                            <button
                              type="button"
                              onClick={() => setViewDetailShipment(shipment)}
                              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              + {shipment.items.length - 3} motif lainnya (Lihat Rincian)
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Column 5: Total Qty */}
                      <td className="py-3.5 px-4 align-top text-center">
                        <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-900 font-extrabold text-sm rounded-xl">
                          {shipment.total_qty}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {shipment.items.length} Motif
                        </span>
                      </td>

                      {/* Column 6: Status & Allocation */}
                      <td className="py-3.5 px-4 align-top">
                        {isPending && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full font-bold text-[11px]">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            Menunggu Verifikasi
                          </div>
                        )}

                        {isAccepted && (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full font-bold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Diterima
                            </div>
                            {shipment.accepted_option === 'MASUK_STOK_JUAL' ? (
                              <div className="text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded border border-emerald-300/60 flex items-center gap-1 w-fit">
                                <TrendingUp className="w-3 h-3" />
                                Masuk Stok Jual
                              </div>
                            ) : (
                              <div className="text-[10px] font-semibold text-slate-500">
                                Arsip / Transit
                              </div>
                            )}
                          </div>
                        )}

                        {isRejected && (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-full font-bold text-[11px]">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              Ditolak
                            </div>
                            {shipment.rejection_reason && (
                              <p className="text-[10px] text-rose-600 italic line-clamp-1">
                                {shipment.rejection_reason}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Column 7: Actions */}
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {canEditShipping && isPending && (
                            <>
                              <button
                                type="button"
                                onClick={() => setAcceptingShipment(shipment)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                                title="Verifikasi dan terima barang"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Verifikasi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingShipment(shipment)}
                                className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit data barang datang (Hanya saat status Verifikasi)"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          {canEditShipping && isAccepted && shipment.accepted_option !== 'MASUK_STOK_JUAL' && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = allocateShipmentToStock(shipment.id, 'Admin Gudang');
                                onShowToast(res.message);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                              title="Alokasikan barang yang telah diterima ini ke Stok Siap Jual di Manajemen Produk"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Masukkan ke Stok Jual</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setViewDetailShipment(shipment)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Lihat Detail Rincian"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canEditShipping && activeRole === 'Super Admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = deleteShipment(shipment.id);
                                if (res.success) {
                                  onShowToast(`Surat jalan ${shipment.batch_code} berhasil dihapus.`);
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus List Surat Jalan (Khusus Super Admin)"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* Modal 1: Accept Shipment (Allows selecting 'Masukkan ke Stok Jual') */}
      <ModalAcceptBarangDatang
        isOpen={!!acceptingShipment}
        onClose={() => setAcceptingShipment(null)}
        shipment={acceptingShipment}
        onConfirm={handleConfirmAccept}
      />

      {/* Modal: Edit Pending Shipment (Hanya status Verifikasi) */}
      <ModalEditBarangDatang
        isOpen={!!editingShipment}
        onClose={() => setEditingShipment(null)}
        shipment={editingShipment}
        onSuccess={(msg) => onShowToast(msg)}
      />

      {/* Modal 2: Create New Incoming Shipment */}
      <ModalTambahBarangDatang
        isOpen={isTambahOpen}
        onClose={() => setIsTambahOpen(false)}
        onSubmit={(newData) => {
          const res = addShipment(newData);
          if (res.success) {
            onShowToast('Kloter barang datang berhasil dicatat.');
          }
        }}
      />

      {/* Modal: Import Excel Barang Datang */}
      <ModalImportBarangDatang
        isOpen={isImportExcelOpen}
        onClose={() => setIsImportExcelOpen(false)}
        onSuccess={(msg) => onShowToast(msg)}
      />

      {/* Modal 3: Detail Breakdown View */}
      {viewDetailShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">
                  Rincian Barang Datang: {viewDetailShipment.batch_code}
                </h3>
                <p className="text-xs text-slate-400">
                  Tanggal: {viewDetailShipment.date} &bull; {viewDetailShipment.workshop_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewDetailShipment(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Nota info badge in detail modal */}
              {viewDetailShipment.receipt_image && (
                <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <SafeImage
                      src={viewDetailShipment.receipt_image}
                      alt="Nota"
                      className="w-10 h-10 rounded-lg object-cover border border-blue-200 shrink-0 cursor-pointer shadow-2xs"
                      onClick={() =>
                        setSelectedNotaToView({
                          image: viewDetailShipment.receipt_image!,
                          batch_code: viewDetailShipment.batch_code,
                          workshop_name: viewDetailShipment.workshop_name,
                          receipt_number: viewDetailShipment.receipt_number,
                          date: viewDetailShipment.date,
                        })
                      }
                    />
                    <div>
                      <p className="text-xs font-bold text-blue-950">
                        Foto Nota / Surat Jalan Mitra Terlampir
                      </p>
                      <p className="text-[11px] text-blue-700 font-mono">
                        No. Nota: {viewDetailShipment.receipt_number || 'Tidak tercantum'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedNotaToView({
                        image: viewDetailShipment.receipt_image!,
                        batch_code: viewDetailShipment.batch_code,
                        workshop_name: viewDetailShipment.workshop_name,
                        receipt_number: viewDetailShipment.receipt_number,
                        date: viewDetailShipment.date,
                      })
                    }
                    className="px-3 py-1.5 text-xs font-bold text-blue-700 bg-white hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Ukuran Penuh</span>
                  </button>
                </div>
              )}

              <div className="max-h-80 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 divide-y divide-slate-100 custom-scrollbar">
                {viewDetailShipment.items.map((it, idx) => (
                  <div key={idx} className="pt-2 first:pt-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={it.image}
                        alt={it.motif_name}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-100"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                            {it.sub_code}
                          </span>
                          <span className="text-xs font-bold text-slate-800">{it.motif_name}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{it.model_name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold text-slate-900 bg-slate-100 px-2 py-1 rounded-lg">
                        +{it.qty_received} pcs
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-semibold gap-2">
                <span className="text-slate-500">
                  Total Barang: {viewDetailShipment.total_qty} Pcs
                </span>
                <div className="flex items-center gap-2">
                  {viewDetailShipment.status === 'DITERIMA' &&
                    viewDetailShipment.accepted_option !== 'MASUK_STOK_JUAL' && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = allocateShipmentToStock(viewDetailShipment.id, 'Admin Gudang');
                          onShowToast(res.message);
                          setViewDetailShipment((prev) =>
                            prev ? { ...prev, accepted_option: 'MASUK_STOK_JUAL' } : null
                          );
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Masukkan ke Stok Jual</span>
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => setViewDetailShipment(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox / Modal 4: View Full Nota Mitra Pengrajin */}
      {selectedNotaToView && (
        <div
          className="fixed inset-0 z-60 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedNotaToView(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-4 shadow-2xl overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Foto Nota / Surat Jalan Pengrajin</span>
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  No. Nota: <span className="font-mono font-bold text-blue-600">{selectedNotaToView.receipt_number || '-'}</span> &bull; Batch: <span className="font-mono font-bold text-slate-700">{selectedNotaToView.batch_code}</span> &bull; {selectedNotaToView.workshop_name} ({selectedNotaToView.date})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotaToView(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-auto flex items-center justify-center bg-slate-50 p-2 rounded-xl border border-slate-200">
              <SafeImage
                src={selectedNotaToView.image}
                alt="Nota Pengrajin Full"
                className="max-w-full h-auto object-contain rounded-lg shadow-sm"
              />
            </div>

            <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-400">
                Dokumen fisik terverifikasi tim gudang
              </span>
              <button
                type="button"
                onClick={() => setSelectedNotaToView(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
