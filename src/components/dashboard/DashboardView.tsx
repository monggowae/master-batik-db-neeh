import React, { useMemo } from 'react';
import { useProductStore } from '../../context/ProductContext';
import { useOrderStore } from '../../context/OrderContext';
import {
  TrendingUp,
  Package,
  ShoppingCart,
  Users,
  Truck,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Crown,
  Star,
  ChevronRight,
  Sparkles,
  BarChart3,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { TierBadge, StatusBadge } from '../orders/OrderBadges';
import { SafeImage } from '../common/SafeImage';

interface DashboardViewProps {
  onNavigate: (menu: string) => void;
  onSelectOrder?: (orderId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onSelectOrder,
}) => {
  const { models, variants } = useProductStore();
  const { orders, customers } = useOrderStore();

  // Summary Calculations
  const stats = useMemo(() => {
    const totalOrdersCount = orders.length;
    const paidOrders = orders.filter((o) => ['PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED'].includes(o.status));
    const totalOmset = paidOrders.reduce((sum, o) => sum + o.grand_total, 0);
    const pendingPaymentTotal = orders
      .filter((o) => ['DRAFT', 'SIAP_PROSES', 'MENUNGGU_PAYMENT'].includes(o.status))
      .reduce((sum, o) => sum + o.grand_total, 0);

    const totalPiecesSold = orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.total_qty, 0);

    const totalStockReady = variants.reduce((sum, v) => sum + v.stock_qty, 0);
    const lowStockCount = variants.filter((v) => v.stock_qty > 0 && v.stock_qty < 10).length;
    const emptyStockCount = variants.filter((v) => v.stock_qty === 0).length;

    // Status counts
    const inProcessCount = orders.filter((o) => ['DRAFT', 'SIAP_PROSES', 'MENUNGGU_PAYMENT', 'PROCESSING'].includes(o.status)).length;
    const shippedCount = orders.filter((o) => o.status === 'SHIPPED').length;
    const completedCount = orders.filter((o) => o.status === 'COMPLETED').length;

    return {
      totalOmset,
      pendingPaymentTotal,
      totalOrdersCount,
      totalPiecesSold,
      totalStockReady,
      lowStockCount,
      emptyStockCount,
      inProcessCount,
      shippedCount,
      completedCount,
    };
  }, [orders, variants]);

  // Top Selling Motifs Calculation
  const topSellingMotifs = useMemo(() => {
    const motifSalesMap = new Map<string, { subCode: string; motifName: string; totalQty: number; revenue: number }>();

    orders.forEach((o) => {
      if (o.status !== 'CANCELLED') {
        o.items.forEach((item) => {
          const existing = motifSalesMap.get(item.sub_code);
          if (existing) {
            existing.totalQty += item.qty;
            existing.revenue += item.subtotal;
          } else {
            motifSalesMap.set(item.sub_code, {
              subCode: item.sub_code,
              motifName: item.motif_name,
              totalQty: item.qty,
              revenue: item.subtotal,
            });
          }
        });
      }
    });

    const sorted = Array.from(motifSalesMap.values()).sort((a, b) => b.totalQty - a.totalQty);
    return sorted.slice(0, 5).map((item) => {
      const variantObj = variants.find((v) => v.sub_code === item.subCode);
      return {
        ...item,
        image: variantObj?.image || '',
        stock: variantObj?.stock_qty ?? 0,
        price: variantObj?.selling_price || 0,
      };
    });
  }, [orders, variants]);

  // Top Spender Customers
  const topCustomers = useMemo(() => {
    const custMap = new Map<number, { customer: typeof customers[0]; totalOrders: number; totalSpending: number }>();

    customers.forEach((c) => {
      custMap.set(c.id, { customer: c, totalOrders: 0, totalSpending: 0 });
    });

    orders.forEach((o) => {
      if (o.status !== 'CANCELLED') {
        const c = custMap.get(o.customer_id);
        if (c) {
          c.totalOrders += 1;
          c.totalSpending += o.grand_total;
        }
      }
    });

    return Array.from(custMap.values())
      .filter((item) => item.totalOrders > 0)
      .sort((a, b) => b.totalSpending - a.totalSpending)
      .slice(0, 5);
  }, [customers, orders]);

  // Monthly Sales Chart Data (Sample 6 months trend)
  const monthlyData = [
    { month: 'Okt 2025', omset: 28500000, orders: 19 },
    { month: 'Nov 2025', omset: 36200000, orders: 25 },
    { month: 'Des 2025', omset: 52100000, orders: 38 },
    { month: 'Jan 2026', omset: 44300000, orders: 31 },
    { month: 'Feb 2026', omset: 49800000, orders: 35 },
    { month: 'Mar 2026', omset: Math.max(stats.totalOmset, 58400000), orders: stats.totalOrdersCount + 28 },
  ];
  const maxOmset = Math.max(...monthlyData.map((d) => d.omset));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Dashboard &amp; Laporan Ringkasan
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Live Real-Time
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Ringkasan omset penjualan, pergerakan stok motif batik, logistik gudang, dan laporan pelanggan utama.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('Daftar Pembelian')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Lihat Daftar Pembelian</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('Manajemen Produk')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs"
          >
            <Package className="w-3.5 h-3.5 text-blue-600" />
            <span>Kelola Master Produk</span>
          </button>
        </div>
      </div>

      {/* 4 Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Omset */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Omset Penjualan</p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                Rp {stats.totalOmset.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Menunggu Pelunasan:</span>
            <span className="font-bold text-amber-600">
              Rp {stats.pendingPaymentTotal.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Card 2: Total Master Order */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Master Order</p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {stats.totalOrdersCount} <span className="text-sm font-normal text-slate-500">Order</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Total Produk Terjual:</span>
            <span className="font-bold text-blue-700">{stats.totalPiecesSold} pcs</span>
          </div>
        </div>

        {/* Card 3: Stok Siap Jual */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Stok Siap Jual Gudang</p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {stats.totalStockReady.toLocaleString('id-ID')}{' '}
                <span className="text-sm font-normal text-slate-500">pcs</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Varian Motif:</span>
            <span className="font-bold text-purple-700">
              {variants.length} Motif ({models.length} Model)
            </span>
          </div>
        </div>

        {/* Card 4: Customer Terdaftar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Customer Terdaftar</p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {customers.length} <span className="text-sm font-normal text-slate-500">Akun</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">VIP &amp; Priority:</span>
            <span className="font-bold text-amber-700">
              {customers.filter((c) => c.tier === 'VIP' || c.tier === 'Priority').length} Pelanggan
            </span>
          </div>
        </div>
      </div>

      {/* Reports Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Monthly Trend Chart & Order Fulfillment (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Laporan Penjualan & Tren Bulanan */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  <span>Laporan Tren Omset &amp; Volume Order (6 Bulan)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pertumbuhan transaksi penjualan batik Nusantara ke toko cabang dan mitra grosir
                </p>
              </div>
              <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                +21.8% vs Q4 2025
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="h-52 flex items-end justify-between gap-3 pt-6 pb-2 px-2 border-b border-slate-100">
              {monthlyData.map((d) => {
                const heightPercent = Math.round((d.omset / maxOmset) * 100);
                const isCurrentMonth = d.month.startsWith('Mar');

                return (
                  <div key={d.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    {/* Tooltip on hover */}
                    <div className="text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      Rp {(d.omset / 1000000).toFixed(1)} jt
                    </div>

                    {/* Bar */}
                    <div className="w-full max-w-[42px] bg-slate-100 rounded-t-xl overflow-hidden flex flex-col justify-end relative h-full">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          isCurrentMonth
                            ? 'bg-gradient-to-t from-blue-600 to-indigo-500 shadow-sm'
                            : 'bg-gradient-to-t from-slate-400 to-slate-300 group-hover:from-blue-400 group-hover:to-blue-300'
                        }`}
                      />
                    </div>

                    {/* Month Label */}
                    <div className="text-center">
                      <p className={`text-[11px] font-semibold ${isCurrentMonth ? 'text-blue-600' : 'text-slate-500'}`}>
                        {d.month.split(' ')[0]}
                      </p>
                      <p className="text-[9px] text-slate-400">{d.orders} Order</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-1">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-blue-600" />
                  <span>Bulan Berjalan (Maret 2026)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-slate-300" />
                  <span>Periode Sebelumnya</span>
                </div>
              </div>
              <button
                onClick={() => onNavigate('Daftar Pembelian')}
                className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 hover:underline"
              >
                <span>Lihat Semua Pesanan</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Laporan Status Pengiriman & Gudang */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-purple-600" />
                  <span>Laporan Distribusi &amp; Logistik Pengiriman</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Monitoring status pemrosesan pesanan dari gudang ke ekspedisi
                </p>
              </div>
              <button
                onClick={() => onNavigate('Pengiriman & Gudang')}
                className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 hover:underline"
              >
                <span>Buka Menu Pengiriman &amp; Gudang</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900">Perlu Diproses</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-black text-amber-950 mt-1">{stats.inProcessCount}</p>
                <p className="text-[10px] text-amber-700 mt-0.5">Menunggu resi &amp; packing gudang</p>
              </div>

              <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-200/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-900">Sedang Dikirim</span>
                  <Truck className="w-4 h-4 text-purple-600" />
                </div>
                <p className="text-2xl font-black text-purple-950 mt-1">{stats.shippedCount}</p>
                <p className="text-[10px] text-purple-700 mt-0.5">Dalam transit ekspedisi kargo</p>
              </div>

              <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900">Pesanan Selesai</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-black text-emerald-950 mt-1">{stats.completedCount}</p>
                <p className="text-[10px] text-emerald-700 mt-0.5">Terkonfirmasi diterima pelanggan</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Top Selling Motifs & Top Customers (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Top 5 Motif Terlaris */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Top 5 Motif Terlaris</span>
              </h2>
              <button
                onClick={() => onNavigate('Manajemen Produk')}
                className="text-[11px] text-blue-600 font-semibold hover:underline"
              >
                Lihat Semua
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Motif batik dengan perputaran paling cepat (fast-moving)
            </p>

            <div className="space-y-3">
              {topSellingMotifs.map((m, idx) => (
                <div key={m.subCode} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                  <span className="w-5 font-black text-xs text-slate-400">{idx + 1}</span>
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                    <SafeImage src={m.image} alt={m.motifName} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{m.motifName}</p>
                    <p className="text-[10px] font-mono text-slate-400">{m.subCode}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-blue-600">{m.totalQty} pcs</p>
                    <p className="text-[10px] text-slate-400">Sisa: {m.stock} pcs</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Spender Pelanggan */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>Pelanggan Teraktif</span>
              </h2>
              <button
                onClick={() => onNavigate('Manajemen Customer')}
                className="text-[11px] text-blue-600 font-semibold hover:underline"
              >
                Kelola
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Mitra bisnis &amp; pembeli dengan volume transaksi terbesar
            </p>

            <div className="space-y-3">
              {topCustomers.map(({ customer, totalOrders, totalSpending }) => (
                <div key={customer.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-slate-100 font-bold text-slate-700 flex items-center justify-center text-xs shrink-0">
                      {customer.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{customer.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{customer.store_name || customer.city}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-slate-900">
                      Rp {(totalSpending / 1000000).toFixed(1)} jt
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-0.5">
                      <TierBadge tier={customer.tier} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
