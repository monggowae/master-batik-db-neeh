import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Truck,
  Settings,
  X,
  Sparkles,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { useOrderStore } from '../context/OrderContext';
import { useProductStore } from '../context/ProductContext';
import { useIncomingGoodsStore } from '../context/IncomingGoodsContext';
import { useSettings } from '../context/SettingsContext';
import { SafeImage } from './common/SafeImage';

interface SidebarProps {
  activeSubmenu?: string;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (open: boolean) => void;
  onNavigate?: (menu: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSubmenu = 'Dashboard',
  isMobileOpen = false,
  setIsMobileOpen,
  onNavigate,
}) => {
  const { orders, customers } = useOrderStore();
  const { models, variants } = useProductStore();
  const { shipments } = useIncomingGoodsStore();
  const { hasModuleAccess, currentUser, logout } = useSettings();

  const handleMenuClick = (menuName: string) => {
    if (onNavigate) onNavigate(menuName);
    if (setIsMobileOpen) setIsMobileOpen(false);
  };

  // Actionable notification badges (only show if there is an active item that needs attention)
  const pendingOrdersCount = orders.filter((o) =>
    ['SIAP_PROSES', 'MENUNGGU_PAYMENT'].includes(o.status)
  ).length;

  const ordersNeedShippingCount = orders.filter(
    (o) => o.status === 'PROCESSING' && (o.packing_status !== 'Selesai' || !o.resi_number)
  ).length;

  const pendingIncomingCount = shipments.filter((s) => s.status === 'MENUNGGU_VERIFIKASI').length;
  const outOfStockCount = variants.filter((v) => (v.stock_qty || 0) <= 0).length;

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#0B132B] text-slate-300 flex flex-col transition-transform duration-300 ease-in-out border-r border-slate-800/80 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-md shadow-blue-500/20 text-white font-bold">
              {/* Batik diamond emblem */}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L2 12l10 10 10-10L12 2zm0 4.5l5.5 5.5-5.5 5.5-5.5-5.5L12 6.5z" />
                <circle cx="12" cy="12" r="2.2" fill="#0B132B" />
              </svg>
            </div>
            <div>
              <h1 className="text-white font-bold text-sm tracking-tight leading-none">
                Grosir Batik Abdurrahman
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide mt-1">
                Pusat Grosir Batik Solo
              </p>
            </div>
          </div>
          {setIsMobileOpen && (
            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 text-sm select-none custom-scrollbar">
          {/* 1. Dashboard */}
          {hasModuleAccess('analytics', 'view') && (
            <button
              id="nav-dashboard"
              onClick={() => handleMenuClick('Dashboard')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-semibold text-left ${
                activeSubmenu === 'Dashboard'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard
                  className={`w-4 h-4 ${
                    activeSubmenu === 'Dashboard' ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span>Dashboard</span>
              </div>
            </button>
          )}

          {/* 2. Daftar Pembelian */}
          {hasModuleAccess('orders', 'view') && (
            <button
              id="nav-daftar-pembelian"
              onClick={() => handleMenuClick('Daftar Pembelian')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-semibold text-left ${
                activeSubmenu === 'Daftar Pembelian' || activeSubmenu === 'Master Order'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingCart
                  className={`w-4 h-4 ${
                    activeSubmenu === 'Daftar Pembelian' || activeSubmenu === 'Master Order'
                      ? 'text-white'
                      : 'text-slate-400'
                  }`}
                />
                <span>Daftar Pembelian</span>
              </div>
              {pendingOrdersCount > 0 && (
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    activeSubmenu === 'Daftar Pembelian' || activeSubmenu === 'Master Order'
                      ? 'bg-white text-blue-700'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {pendingOrdersCount} Perlu Aksi
                </span>
              )}
            </button>
          )}

          {/* 3. Manajemen Produk (With Submenu Kategori Produk) */}
          {hasModuleAccess('products', 'view') && (
            <div className="space-y-1">
              <button
                id="nav-manajemen-produk"
                onClick={() => handleMenuClick('Manajemen Produk')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-semibold text-left ${
                  activeSubmenu === 'Manajemen Produk' || activeSubmenu === 'Master Produk'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Package
                    className={`w-4 h-4 ${
                      activeSubmenu === 'Manajemen Produk' || activeSubmenu === 'Master Produk'
                        ? 'text-white'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>Manajemen Produk</span>
                </div>
                {outOfStockCount > 0 && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      activeSubmenu === 'Manajemen Produk' || activeSubmenu === 'Master Produk'
                        ? 'bg-white/20 text-white'
                        : 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {outOfStockCount} Habis
                  </span>
                )}
              </button>

              {/* Submenus under Manajemen Produk */}
              <div className="pl-4 pr-1 space-y-0.5">
                {/* Submenu: Daftar Produk */}
                <button
                  id="nav-sub-daftar-produk"
                  onClick={() => handleMenuClick('Manajemen Produk')}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                    activeSubmenu === 'Manajemen Produk' || activeSubmenu === 'Master Produk'
                      ? 'bg-blue-500/20 text-blue-300 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span>Daftar Produk</span>
                  </div>
                </button>

                {/* Submenu: Kategori Produk */}
                <button
                  id="nav-sub-kategori-produk"
                  onClick={() => handleMenuClick('Kategori Produk')}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                    activeSubmenu === 'Kategori Produk'
                      ? 'bg-blue-500/25 text-blue-300 font-bold border border-blue-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    <span>Kategori Produk</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* 4. Manajemen Customer */}
          {hasModuleAccess('customers', 'view') && (
            <button
              id="nav-manajemen-customer"
              onClick={() => handleMenuClick('Manajemen Customer')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-semibold text-left ${
                activeSubmenu === 'Manajemen Customer' || activeSubmenu === 'Customer'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users
                  className={`w-4 h-4 ${
                    activeSubmenu === 'Manajemen Customer' || activeSubmenu === 'Customer'
                      ? 'text-white'
                      : 'text-slate-400'
                  }`}
                />
                <span>Manajemen Customer</span>
              </div>
            </button>
          )}

          {/* 5. Pengiriman & Gudang */}
          {(hasModuleAccess('shipping', 'view') || hasModuleAccess('inbound', 'view')) && (
            <div className="space-y-1">
              <button
                id="nav-pengiriman-gudang"
                onClick={() => handleMenuClick('Pengiriman & Gudang')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-semibold text-left ${
                  activeSubmenu === 'Pengiriman & Gudang' || activeSubmenu === 'Pengiriman' || activeSubmenu === 'Pengiriman Pesanan'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Truck
                    className={`w-4 h-4 ${
                      activeSubmenu === 'Pengiriman & Gudang' || activeSubmenu === 'Pengiriman' || activeSubmenu === 'Pengiriman Pesanan'
                        ? 'text-white'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>Pengiriman &amp; Gudang</span>
                </div>
                {ordersNeedShippingCount > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                      activeSubmenu === 'Pengiriman & Gudang' || activeSubmenu === 'Pengiriman' || activeSubmenu === 'Pengiriman Pesanan'
                        ? 'bg-white text-blue-700'
                        : 'bg-purple-500/20 text-purple-300'
                    }`}
                  >
                    {ordersNeedShippingCount} Siap Kirim
                  </span>
                )}
              </button>

              {/* Submenus under Pengiriman & Gudang */}
              <div className="pl-4 pr-1 space-y-0.5">
                {/* Submenu: Antrean Pengiriman */}
                {hasModuleAccess('shipping', 'view') && (
                  <button
                    id="nav-pengiriman-pesanan"
                    onClick={() => handleMenuClick('Pengiriman & Gudang')}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                      activeSubmenu === 'Pengiriman & Gudang' || activeSubmenu === 'Pengiriman' || activeSubmenu === 'Pengiriman Pesanan'
                        ? 'bg-blue-500/20 text-blue-300 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                      <span>Antrean Pengiriman</span>
                    </div>
                  </button>
                )}

                {/* Submenu: Barang Datang */}
                {hasModuleAccess('inbound', 'view') && (
                  <button
                    id="nav-barang-datang"
                    onClick={() => handleMenuClick('Barang Datang')}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                      activeSubmenu === 'Barang Datang'
                        ? 'bg-blue-500/25 text-blue-300 font-bold border border-blue-500/40 shadow-xs'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>Barang Datang</span>
                    </div>
                    {pendingIncomingCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-amber-500/25 text-amber-300 border border-amber-500/40">
                        {pendingIncomingCount} Baru
                      </span>
                    )}
                  </button>
                )}

                {/* Submenu: Logistik */}
                {hasModuleAccess('shipping', 'view') && (
                  <button
                    id="nav-sub-logistik"
                    onClick={() => handleMenuClick('Logistik')}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                      activeSubmenu === 'Logistik' || activeSubmenu === 'Manajemen Logistik'
                        ? 'bg-blue-500/25 text-blue-300 font-bold border border-blue-500/40 shadow-xs'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                      <span>Logistik</span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 6. Pengaturan */}
          {hasModuleAccess('settings', 'view') && (
            <button
              id="nav-pengaturan"
              onClick={() => handleMenuClick('Pengaturan')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-semibold text-left ${
                activeSubmenu === 'Pengaturan'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings
                  className={`w-4 h-4 ${
                    activeSubmenu === 'Pengaturan' ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span>Pengaturan</span>
              </div>
            </button>
          )}
        </div>

        {/* Footer: User Account & Logout */}
        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-800 border border-slate-700 shrink-0">
                {currentUser?.avatar ? (
                  <SafeImage
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-blue-400 font-bold text-xs">
                    {currentUser?.name?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate leading-tight">
                  {currentUser?.name}
                </p>
                <p className="text-[10px] text-blue-400 font-medium truncate mt-0.5">
                  {currentUser?.role}
                </p>
              </div>
            </div>

            <button
              id="btn-sidebar-logout"
              type="button"
              onClick={() => {
                logout();
                if (setIsMobileOpen) setIsMobileOpen(false);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
              title="Logout &amp; Kembali ke Halaman Login"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
