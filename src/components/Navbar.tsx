import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Menu,
  X,
  Package,
  Layers,
  ArrowRight,
  LogOut,
  ChevronDown,
  Shield,
} from 'lucide-react';
import { useProductStore } from '../context/ProductContext';
import { useSettings } from '../context/SettingsContext';
import { SafeImage } from './common/SafeImage';

interface NavbarProps {
  onOpenMobileSidebar: () => void;
  onSearchFocus: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSearchSubmit?: () => void;
  activeMenu?: string;
  selectedModelName?: string | null;
  onBackToMaster?: () => void;
  selectedOrderId?: string | null;
  onBackToOrders?: () => void;
  onSelectProductModel?: (modelId: number) => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenMobileSidebar,
  onSearchFocus,
  searchQuery,
  setSearchQuery,
  onSearchSubmit,
  activeMenu = 'Master Produk',
  selectedModelName,
  onBackToMaster,
  selectedOrderId,
  onBackToOrders,
  onSelectProductModel,
  onLogout,
}) => {
  const { models, variants } = useProductStore();
  const { currentUser, logout } = useSettings();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const input = document.getElementById('global-top-search');
        if (input) {
          input.focus();
          setIsDropdownOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const q = searchQuery.trim().toLowerCase();

  // Search matches
  const matchedModels = q
    ? models
        .filter(
          (m) =>
            (m.model_name || '').toLowerCase().includes(q) ||
            (m.model_code || '').toLowerCase().includes(q) ||
            (m.category_id || '').toLowerCase().includes(q)
        )
        .slice(0, 3)
    : [];

  const matchedVariants = q
    ? variants
        .filter(
          (v) =>
            (v.motif_name || '').toLowerCase().includes(q) ||
            (v.sub_code || '').toLowerCase().includes(q)
        )
        .slice(0, 4)
    : [];

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setIsDropdownOpen(false);
      if (onSearchSubmit) {
        onSearchSubmit();
      }
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  const handleSelectModel = (modelId: number) => {
    setIsDropdownOpen(false);
    if (onSelectProductModel) {
      onSelectProductModel(modelId);
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile trigger & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="btn-open-sidebar"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          aria-label="Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
          {activeMenu === 'Dashboard' ? (
            <>
              <span className="text-slate-500">Overview</span>
              <span className="text-slate-300">/</span>
              <span className="text-blue-600 font-semibold">Dashboard &amp; Laporan</span>
            </>
          ) : activeMenu === 'Kategori Produk' ? (
            <>
              <span className="text-slate-500">Katalog</span>
              <span className="text-slate-300">/</span>
              <span className="text-indigo-600 font-semibold">Kategori Produk</span>
            </>
          ) : activeMenu === 'Manajemen Produk' || activeMenu === 'Master Produk' ? (
            <>
              <span className="text-slate-500">Katalog</span>
              <span className="text-slate-300">/</span>
              {selectedModelName ? (
                <>
                  <button
                    onClick={onBackToMaster}
                    className="text-slate-500 hover:text-blue-600 transition-colors font-medium"
                  >
                    Manajemen Produk
                  </button>
                  <span className="text-slate-300">/</span>
                  <span className="text-blue-600 font-semibold truncate max-w-[200px]">
                    {selectedModelName}
                  </span>
                </>
              ) : (
                <span className="text-blue-600 font-semibold">Manajemen Produk</span>
              )}
            </>
          ) : activeMenu === 'Manajemen Customer' ? (
            <>
              <span className="text-slate-500">Pelanggan</span>
              <span className="text-slate-300">/</span>
              <span className="text-blue-600 font-semibold">Manajemen Customer</span>
            </>
          ) : activeMenu === 'Barang Datang' ? (
            <>
              <span className="text-slate-500">Logistik &amp; Gudang</span>
              <span className="text-slate-300">/</span>
              <span className="text-emerald-600 font-semibold">Barang Datang (Inbound)</span>
            </>
          ) : activeMenu === 'Pengiriman & Gudang' || activeMenu === 'Pengiriman' ? (
            <>
              <span className="text-slate-500">Logistik</span>
              <span className="text-slate-300">/</span>
              <span className="text-purple-600 font-semibold">Pengiriman &amp; Gudang</span>
            </>
          ) : activeMenu === 'Pengaturan' ? (
            <>
              <span className="text-slate-500">Konfigurasi</span>
              <span className="text-slate-300">/</span>
              <span className="text-blue-600 font-semibold">Pengaturan Sistem</span>
            </>
          ) : (
            <>
              <span className="text-slate-500">Penjualan</span>
              <span className="text-slate-300">/</span>
              {selectedOrderId ? (
                <>
                  <button
                    onClick={onBackToOrders}
                    className="text-slate-500 hover:text-blue-600 transition-colors font-medium"
                  >
                    Daftar Pembelian
                  </button>
                  <span className="text-slate-300">/</span>
                  <span className="text-blue-600 font-semibold font-mono">
                    {selectedOrderId}
                  </span>
                </>
              ) : (
                <span className="text-blue-600 font-semibold">Daftar Pembelian</span>
              )}
            </>
          )}
        </nav>
      </div>

      {/* Center: Global Functional Search Bar with Instant Results */}
      <div ref={searchContainerRef} className="flex-1 max-w-xl mx-2 relative">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="global-top-search"
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsDropdownOpen(true);
            }}
            onFocus={() => {
              setIsDropdownOpen(true);
              onSearchFocus();
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Cari produk, model, motif, kode..."
            className="w-full bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-800 text-sm pl-10 pr-20 py-2 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-2xs"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setIsDropdownOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/60"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded shadow-2xs">
                Ctrl + K
              </kbd>
            )}
          </div>
        </div>

        {/* Instant Search Suggestions Dropdown */}
        {isDropdownOpen && q.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-scale-in">
            <div className="p-2 space-y-1 max-h-[380px] overflow-y-auto">
              {matchedModels.length === 0 && matchedVariants.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  Tidak ada model atau motif yang cocok dengan "{searchQuery}". Tekan Enter untuk mencari di Manajemen Produk.
                </div>
              ) : (
                <>
                  {/* Matched Models */}
                  {matchedModels.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Model Produk
                      </div>
                      {matchedModels.map((m) => (
                        <div
                          key={m.id}
                          onClick={() => handleSelectModel(m.id)}
                          className="flex items-center gap-3 px-3 py-2 hover:bg-blue-50/80 rounded-xl cursor-pointer transition-colors group"
                        >
                          <div className="w-8 h-10 rounded bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                            <SafeImage src={m.main_image} alt={m.model_name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 truncate">
                              {m.model_name}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                              <span className="font-mono font-semibold text-blue-600">{m.model_code}</span>
                              <span>•</span>
                              <span>{m.category_id}</span>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-500 shrink-0" />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Matched Motifs */}
                  {matchedVariants.length > 0 && (
                    <div className="pt-1 border-t border-slate-100">
                      <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Motif &amp; Subkode
                      </div>
                      {matchedVariants.map((v) => {
                        const parent = models.find((m) => m.id === v.model_id);
                        return (
                          <div
                            key={v.id}
                            onClick={() => parent && handleSelectModel(parent.id)}
                            className="flex items-center gap-3 px-3 py-2 hover:bg-indigo-50/80 rounded-xl cursor-pointer transition-colors group"
                          >
                            <div className="w-8 h-8 rounded bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                              <SafeImage src={v.image} alt={v.motif_name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-blue-600">
                                  {v.sub_code}
                                </span>
                                <span className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 truncate">
                                  {v.motif_name}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400">
                                {parent ? parent.model_name : '-'} • Stok: {v.stock_qty} pcs
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* View all in Manajemen Produk button */}
              <div className="pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    if (onSearchSubmit) onSearchSubmit();
                  }}
                  className="w-full py-2 px-3 text-center text-xs font-bold text-blue-600 hover:bg-blue-50 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Buka Hasil Lengkap di Manajemen Produk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: User Profile with Logout & Quick Switch */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0" ref={userMenuRef}>
        {/* User Card Trigger */}
        <div className="relative">
          <button
            id="btn-user-profile-menu"
            type="button"
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer text-left"
            title="Menu Akun & Profil"
          >
            <div className="relative">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 p-0.5 shadow-xs overflow-hidden">
                {currentUser?.avatar ? (
                  <SafeImage
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-blue-700 flex items-center justify-center text-white font-bold text-xs">
                    {currentUser?.name?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>

            <div className="hidden md:block text-left leading-tight">
              <p className="text-xs font-bold text-slate-800 truncate max-w-[130px]">
                {currentUser?.name || 'Pengguna'}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">
                  {currentUser?.role || 'Staff'}
                </span>
              </div>
            </div>

            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform hidden sm:block ${isUserMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* User Profile Dropdown Menu */}
          {isUserMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-scale-in">
              {/* Header Info */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                  {currentUser?.avatar ? (
                    <SafeImage
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
                      {currentUser?.name?.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {currentUser?.name}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">
                    @{currentUser?.username || currentUser?.email?.split('@')[0]}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                      <Shield className="w-3 h-3 text-blue-600" />
                      <span>{currentUser?.role}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Logout Action */}
              <div className="mt-2 pt-2 border-t border-slate-100">
                <button
                  id="btn-nav-logout-dropdown"
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    logout();
                    if (onLogout) onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Logout &amp; Kembali ke Halaman Login</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Direct Logout Button Icon */}
        <button
          id="btn-nav-direct-logout"
          type="button"
          onClick={() => {
            logout();
            if (onLogout) onLogout();
          }}
          className="p-2 sm:px-2.5 sm:py-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50/80 rounded-xl transition-colors border border-transparent hover:border-rose-100 flex items-center gap-1.5 cursor-pointer"
          title="Logout dan kembali ke halaman login"
        >
          <LogOut className="w-4 h-4 text-slate-500 group-hover:text-rose-600" />
          <span className="hidden lg:inline text-xs font-semibold">Logout</span>
        </button>
      </div>
    </header>
  );
};
