import React, { useState, useMemo, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Plus,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Layers,
  Sparkles,
  CheckCircle2,
  X,
  ExternalLink,
  Package,
  Lock,
} from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { ModelCard } from './components/ModelCard';
import { ProductTableView } from './components/products/ProductTableView';
import { CategoryManagementView } from './components/products/CategoryManagementView';
import { ModelDetailView } from './components/ModelDetailView';
import { ModalTambahModel } from './components/ModalTambahModel';
import { ModalEditModel } from './components/ModalEditModel';
import { ModalTambahMotif } from './components/ModalTambahMotif';
import { ModalEditMotif } from './components/ModalEditMotif';
import { ModalNonaktifkanMotif } from './components/ModalNonaktifkanMotif';
import { ModalHapusMotif } from './components/ModalHapusMotif';
import { ModalImportExcel } from './components/ModalImportExcel';
import { ProductProvider, useProductStore } from './context/ProductContext';
import { OrderProvider, useOrderStore } from './context/OrderContext';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { IncomingGoodsProvider } from './context/IncomingGoodsContext';
import { LogisticsProvider } from './context/LogisticsContext';
import { LoginPage } from './components/auth/LoginPage';
import { DashboardView } from './components/dashboard/DashboardView';
import { OrderListView } from './components/orders/OrderListView';
import { OrderDetailView } from './components/orders/OrderDetailView';
import { CustomerManagementView } from './components/customer/CustomerManagementView';
import { ShippingManagementView } from './components/shipping/ShippingManagementView';
import { LogisticManagementView } from './components/shipping/LogisticManagementView';
import { SettingsView } from './components/settings/SettingsView';
import { ProductModel, ProductVariant, SortOption, AppModuleId } from './types';
import { exportMasterProdukToExcel } from './utils/exportExcel';

const getModuleForMenu = (menu: string): AppModuleId => {
  switch (menu) {
    case 'Dashboard':
      return 'analytics';
    case 'Daftar Pembelian':
    case 'Master Order':
      return 'orders';
    case 'Manajemen Produk':
    case 'Master Produk':
    case 'Kategori Produk':
      return 'products';
    case 'Manajemen Customer':
    case 'Customer':
      return 'customers';
    case 'Pengiriman & Gudang':
    case 'Pengiriman':
    case 'Logistik':
      return 'shipping';
    case 'Barang Datang':
      return 'inbound';
    case 'Pengaturan':
      return 'settings';
    default:
      return 'analytics';
  }
};

function NusantaraBatikApp() {
  const { isAuthenticated, logout, currentUser, hasModuleAccess } = useSettings();
  const canEditProducts = hasModuleAccess('products', 'edit');
  const {
    models,
    variants,
    categories: masterCategories,
    selectedModelId,
    setSelectedModelId,
    toggleModelStatus,
    deleteModel,
    toggleVariantStatus,
    updateStockQty,
  } = useProductStore();

  const {
    selectedOrderId,
    setSelectedOrderId,
    getOrderById,
  } = useOrderStore();

  // Navigation and UI state (Dashboard by default with summary & report)
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Dynamic permission guard: If current activeMenu is not accessible by the logged-in role,
  // redirect automatically to the first accessible menu
  useEffect(() => {
    const requiredModule = getModuleForMenu(activeMenu);
    if (!hasModuleAccess(requiredModule, 'view')) {
      const fallbackMenus: { menu: string; module: AppModuleId }[] = [
        { menu: 'Dashboard', module: 'analytics' },
        { menu: 'Daftar Pembelian', module: 'orders' },
        { menu: 'Manajemen Produk', module: 'products' },
        { menu: 'Manajemen Customer', module: 'customers' },
        { menu: 'Pengiriman & Gudang', module: 'shipping' },
        { menu: 'Barang Datang', module: 'inbound' },
        { menu: 'Pengaturan', module: 'settings' },
      ];
      const accessible = fallbackMenus.find((item) => hasModuleAccess(item.module, 'view'));
      if (accessible && accessible.menu !== activeMenu) {
        setActiveMenu(accessible.menu);
        setSelectedOrderId(null);
        setSelectedModelId(null);
      }
    }
  }, [activeMenu, hasModuleAccess, currentUser?.role]);

  // Search & Filter state for Manajemen Produk (Compact dropdowns to save space)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [modelStatusTab, setModelStatusTab] = useState<'Semua' | 'Aktif' | 'Nonaktif'>('Semua');
  const [stockStatusFilter, setStockStatusFilter] = useState<'Semua' | 'Tersedia' | 'Rendah' | 'Habis'>('Semua');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Expanded rows state (by default expand the first model e.g. KMSF as in reference)
  const [expandedModelIds, setExpandedModelIds] = useState<Record<number, boolean>>({ 1: true });

  // Modals state
  const [isTambahModelOpen, setIsTambahModelOpen] = useState(false);
  const [isImportExcelOpen, setIsImportExcelOpen] = useState(false);
  const [modelToEdit, setModelToEdit] = useState<ProductModel | null>(null);
  const [targetModelForAddMotif, setTargetModelForAddMotif] = useState<ProductModel | null>(null);
  const [variantToEdit, setVariantToEdit] = useState<ProductVariant | null>(null);
  const [variantToDeactivate, setVariantToDeactivate] = useState<ProductVariant | null>(null);
  const [variantToDelete, setVariantToDelete] = useState<ProductVariant | null>(null);

  const handleOpenAddMotif = (model: ProductModel) => {
    if (!canEditProducts) {
      showToast('Role Anda hanya memiliki izin lihat dan tidak dapat menambah motif baru.');
      return;
    }
    setTargetModelForAddMotif(model);
  };

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Keyboard shortcut Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key || '').toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search-bar');
        if (searchInput) {
          searchInput.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Categories list derived from master categories and existing models
  const categories = useMemo(() => {
    const set = new Set<string>(masterCategories || []);
    models.forEach((m) => {
      if (m.category_id) set.add(m.category_id);
    });
    return ['Semua', ...Array.from(set)];
  }, [models, masterCategories]);

  // Model counts for status tabs
  const countSemua = models.length;
  const countAktif = models.filter((m) => m.status === 'Aktif').length;
  const countNonaktif = models.filter((m) => m.status === 'Nonaktif').length;

  // Toggle model expansion
  const toggleExpand = (modelId: number) => {
    setExpandedModelIds((prev) => ({
      ...prev,
      [modelId]: !prev[modelId],
    }));
  };

  // Direct Motif matches for global search
  // "Cari kode model, subkode, nama model, atau motif..."
  const matchedVariants = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return variants.filter((v) => {
      const matchSub = (v.sub_code || '').toLowerCase().includes(q);
      const matchMotif = (v.motif_name || '').toLowerCase().includes(q);
      return matchSub || matchMotif;
    });
  }, [variants, searchQuery]);

  // Filter and sort Models
  const filteredModels = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return models
      .filter((m) => {
        // Tab filter: Semua / Aktif / Nonaktif
        if (modelStatusTab !== 'Semua' && m.status !== modelStatusTab) {
          return false;
        }

        // Category filter
        if (selectedCategory !== 'Semua' && m.category_id !== selectedCategory) {
          return false;
        }

        // Stock status filter
        if (stockStatusFilter !== 'Semua') {
          const mVariants = variants.filter((v) => v.model_id === m.id);
          const totalStock = mVariants.reduce((sum, v) => sum + v.stock_qty, 0);
          if (stockStatusFilter === 'Tersedia' && totalStock === 0) return false;
          if (stockStatusFilter === 'Rendah' && !mVariants.some((v) => v.stock_qty > 0 && v.stock_qty < 10)) return false;
          if (stockStatusFilter === 'Habis' && totalStock > 0) return false;
        }

        // Search query matching Model Code, Model Name, or contains matching motif/subcode
        if (q) {
          const matchCode = (m.model_code || '').toLowerCase().includes(q);
          const matchName = (m.model_name || '').toLowerCase().includes(q);
          const hasMatchingMotif = variants.some(
            (v) =>
              v.model_id === m.id &&
              ((v.sub_code || '').toLowerCase().includes(q) || (v.motif_name || '').toLowerCase().includes(q))
          );
          if (!matchCode && !matchName && !hasMatchingMotif) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const aVars = variants.filter((v) => v.model_id === a.id);
        const bVars = variants.filter((v) => v.model_id === b.id);
        const aStock = aVars.reduce((sum, v) => sum + v.stock_qty, 0);
        const bStock = bVars.reduce((sum, v) => sum + v.stock_qty, 0);

        if (sortBy === 'name_asc') {
          return a.model_name.localeCompare(b.model_name);
        }
        if (sortBy === 'name_desc') {
          return b.model_name.localeCompare(a.model_name);
        }
        if (sortBy === 'stock_desc') {
          return bStock - aStock;
        }
        if (sortBy === 'stock_asc') {
          return aStock - bStock;
        }
        if (sortBy === 'oldest') {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        // newest default
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [models, variants, searchQuery, modelStatusTab, selectedCategory, sortBy]);

  // Selected Model for Detail View
  const currentDetailModel = useMemo(() => {
    if (!selectedModelId) return null;
    return models.find((m) => m.id === selectedModelId) || null;
  }, [models, selectedModelId]);

  // Export Excel action
  const handleExportExcel = () => {
    exportMasterProdukToExcel(models, variants);
    showToast('Data Master Produk berhasil diexport ke file Excel/CSV!');
  };

  // If user is not authenticated, show LoginPage as default home screen
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => showToast('Selamat datang kembali di sistem Grosir Batik!')} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Left Sidebar (Dark Navy, compact, responsive) */}
      <Sidebar
        activeSubmenu={activeMenu}
        isMobileOpen={isMobileSidebarOpen}
        setIsMobileOpen={setIsMobileSidebarOpen}
        onNavigate={(m) => {
          const mod = getModuleForMenu(m);
          if (!hasModuleAccess(mod, 'view')) {
            showToast(`Role Anda (${currentUser?.role || 'User'}) tidak memiliki izin akses ke menu ${m}.`);
            return;
          }
          setActiveMenu(m);
          if (m === 'Manajemen Produk' || m === 'Master Produk') {
            setSelectedModelId(null);
          }
          if (m === 'Daftar Pembelian' || m === 'Pengiriman & Gudang' || m === 'Dashboard') {
            setSelectedOrderId(null);
          }
        }}
      />

      {/* Main Content Area (Wide, No right sidebar, maximum browser coverage) */}
      <div className="flex-1 min-w-0 lg:pl-64 flex flex-col">
        {/* Top Navbar */}
        <Navbar
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onSearchFocus={() => {
            const input = document.getElementById('global-search-bar');
            if (input) input.focus();
          }}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSearchSubmit={() => {
            if (!hasModuleAccess('products', 'view')) {
              showToast('Role Anda tidak memiliki izin untuk melihat Manajemen Produk.');
              return;
            }
            setActiveMenu('Manajemen Produk');
            setSelectedModelId(null);
            setSelectedOrderId(null);
          }}
          onSelectProductModel={(id) => {
            if (!hasModuleAccess('products', 'view')) {
              showToast('Role Anda tidak memiliki izin untuk melihat Manajemen Produk.');
              return;
            }
            setActiveMenu('Manajemen Produk');
            setSelectedModelId(id);
            setSelectedOrderId(null);
          }}
          activeMenu={activeMenu}
          selectedModelName={currentDetailModel ? `${currentDetailModel.model_code} - ${currentDetailModel.model_name}` : null}
          onBackToMaster={() => setSelectedModelId(null)}
          selectedOrderId={selectedOrderId}
          onBackToOrders={() => setSelectedOrderId(null)}
          onLogout={() => {
            showToast('Anda telah keluar (logout) dari sistem.');
          }}
        />

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6">
          {!hasModuleAccess(getModuleForMenu(activeMenu), 'view') ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-lg mx-auto mt-12 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900">Akses Menu Dibatasi</h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Role akun Anda (<strong>{currentUser?.role || 'User'}</strong>) saat ini belum memiliki izin akses untuk menu <strong>{activeMenu}</strong>.
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Silakan hubungi Super Admin untuk menambahkan hak akses pada menu ini di menu Pengaturan &gt; Pengguna &amp; Role.
              </p>
            </div>
          ) : selectedOrderId && getOrderById(selectedOrderId) ? (
            /* 1. ORDER DETAIL VIEW (Shown when an order is selected) */
            <OrderDetailView
              order={getOrderById(selectedOrderId)!}
              onBack={() => setSelectedOrderId(null)}
              onShowToast={showToast}
              fromShipping={
                activeMenu === 'Pengiriman & Gudang' ||
                activeMenu === 'Pengiriman' ||
                activeMenu === 'Barang Datang'
              }
            />
          ) : activeMenu === 'Dashboard' ? (
            /* 2. DASHBOARD VIEW (Summary KPI & Reports) */
            <DashboardView
              onNavigate={(m) => {
                const mod = getModuleForMenu(m);
                if (!hasModuleAccess(mod, 'view')) {
                  showToast(`Role Anda tidak memiliki izin akses ke menu ${m}.`);
                  return;
                }
                setActiveMenu(m);
                if (m === 'Manajemen Produk' || m === 'Master Produk') setSelectedModelId(null);
                if (m === 'Daftar Pembelian' || m === 'Pengiriman & Gudang') setSelectedOrderId(null);
              }}
              onSelectOrder={(orderId) => {
                if (!hasModuleAccess('orders', 'view')) {
                  showToast('Role Anda tidak memiliki izin untuk melihat detail pesanan.');
                  return;
                }
                setSelectedOrderId(orderId);
              }}
            />
          ) : activeMenu === 'Daftar Pembelian' || activeMenu === 'Master Order' ? (
            /* 3. DAFTAR PEMBELIAN & MASTER ORDER SALES VIEW */
            <OrderListView
              onSelectOrder={(orderId) => setSelectedOrderId(orderId)}
              onShowToast={showToast}
            />
          ) : activeMenu === 'Manajemen Customer' || activeMenu === 'Customer' ? (
            /* 4. MANAJEMEN CUSTOMER VIEW */
            <CustomerManagementView
              onSelectCustomerForOrder={() => {
                setSelectedOrderId(null);
                setActiveMenu('Daftar Pembelian');
                showToast('Silakan buat Master Order untuk customer yang dipilih.');
              }}
              onShowToast={showToast}
            />
          ) : activeMenu === 'Pengiriman & Gudang' || activeMenu === 'Pengiriman' || activeMenu === 'Barang Datang' ? (
            /* 5. PENGIRIMAN & GUDANG VIEW (Termasuk Submenu Barang Datang) */
            <ShippingManagementView
              initialSubmenu={activeMenu === 'Barang Datang' ? 'BARANG_DATANG' : 'PENGIRIMAN'}
              onSelectOrder={(orderId) => setSelectedOrderId(orderId)}
              onShowToast={showToast}
              onNavigateToProducts={() => {
                setActiveMenu('Manajemen Produk');
                setSelectedModelId(null);
              }}
            />
          ) : activeMenu === 'Logistik' || activeMenu === 'Manajemen Logistik' ? (
            /* 5b. SUBMENU LOGISTIK: Kelola jenis ekspedisi & kurir */
            <LogisticManagementView
              onShowToast={showToast}
              onNavigateToNewOrder={() => {
                setActiveMenu('Daftar Pembelian');
                setSelectedOrderId(null);
              }}
            />
          ) : activeMenu === 'Kategori Produk' ? (
            /* 6. KATEGORI PRODUK VIEW */
            <CategoryManagementView
              onShowToast={showToast}
              onNavigateToProducts={(cat) => {
                setActiveMenu('Manajemen Produk');
                setSelectedModelId(null);
                if (cat) setSelectedCategory(cat);
              }}
            />
          ) : activeMenu === 'Pengaturan' ? (
            /* 7. PENGATURAN VIEW */
            <SettingsView onShowToast={showToast} />
          ) : currentDetailModel ? (
            /* 8. DETAIL MODEL PRODUK VIEW */
            <ModelDetailView
              model={currentDetailModel}
              onBack={() => setSelectedModelId(null)}
              onEditModel={(m) => setModelToEdit(m)}
              onAddMotif={handleOpenAddMotif}
              onEditMotif={(v) => setVariantToEdit(v)}
              onDeactivateMotif={(v) => setVariantToDeactivate(v)}
              onDeleteMotif={(v) => setVariantToDelete(v)}
              onToggleVariantStatus={(id) => {
                toggleVariantStatus(id);
                showToast('Status motif berhasil diperbarui.');
              }}
              onQuickStockChange={(id, stock) => {
                updateStockQty(id, stock);
                showToast(`Stok siap jual diperbarui menjadi ${stock} pcs.`);
              }}
            />
          ) : (
            /* 8. MANAJEMEN PRODUK LIST VIEW */
            <>
              {/* Header Manajemen Produk */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Manajemen Produk
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Kelola model produk, motif, kode produk, gambar, dan stok siap jual. Harga acuan model otomatis menjadi patokan harga tiap motif.
                  </p>
                </div>

                {/* Action buttons: Import Excel, Export Excel, + Tambah Model */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  {canEditProducts && (
                    <button
                      id="btn-import-excel"
                      type="button"
                      onClick={() => setIsImportExcelOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100/80 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>Import Excel</span>
                    </button>
                  )}

                  <button
                    id="btn-export-excel"
                    type="button"
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100/80 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                    <span>Export Excel</span>
                  </button>

                  {canEditProducts ? (
                    <button
                      id="btn-tambah-model-utama"
                      type="button"
                      onClick={() => setIsTambahModelOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-500/20 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Tambah Model</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-500 bg-slate-100 rounded-xl border border-slate-200">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Mode Hanya Lihat</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Space-Saving Compact Dropdown Filter Toolbar */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
                  {/* Big Search Input */}
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="global-search-bar"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari kode model, subkode, nama model, atau motif..."
                      className="w-full bg-slate-50 text-slate-800 text-xs sm:text-sm pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Dropdown Filters Toolbar */}
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {/* 1. Status Model Dropdown */}
                    <select
                      id="filter-status-model"
                      value={modelStatusTab}
                      onChange={(e) => setModelStatusTab(e.target.value as 'Semua' | 'Aktif' | 'Nonaktif')}
                      className="bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
                    >
                      <option value="Semua">Status Model: Semua ({countSemua})</option>
                      <option value="Aktif">Status: Aktif ({countAktif})</option>
                      <option value="Nonaktif">Status: Nonaktif ({countNonaktif})</option>
                    </select>

                    {/* 2. Kategori Dropdown */}
                    <select
                      id="filter-category"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === 'Semua' ? 'Kategori: Semua' : `Kategori: ${cat}`}
                        </option>
                      ))}
                    </select>

                    {/* 3. Filter Stok Dropdown */}
                    <select
                      id="filter-stock-status"
                      value={stockStatusFilter}
                      onChange={(e) => setStockStatusFilter(e.target.value as 'Semua' | 'Tersedia' | 'Rendah' | 'Habis')}
                      className="bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
                    >
                      <option value="Semua">Filter Stok: Semua</option>
                      <option value="Tersedia">Stok: Siap Jual (&gt;0)</option>
                      <option value="Rendah">Stok: Rendah (&lt;10)</option>
                      <option value="Habis">Stok: Habis (0)</option>
                    </select>

                    {/* 4. Sorting Dropdown */}
                    <select
                      id="filter-sort"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 cursor-pointer transition-colors shadow-2xs"
                    >
                      <option value="newest">Urutan: Terbaru</option>
                      <option value="oldest">Urutan: Terlama</option>
                      <option value="name_asc">Nama Model A-Z</option>
                      <option value="name_desc">Nama Model Z-A</option>
                      <option value="stock_desc">Stok Terbesar</option>
                      <option value="stock_asc">Stok Terkecil</option>
                    </select>
                  </div>
                </div>

                {/* Active filters / quick clear */}
                {(searchQuery || selectedCategory !== 'Semua' || modelStatusTab !== 'Semua' || stockStatusFilter !== 'Semua') && (
                  <div className="flex items-center gap-2 pt-1 text-xs text-slate-500 flex-wrap">
                    <span className="font-semibold text-slate-700">Filter aktif:</span>
                    {searchQuery && (
                      <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md border border-blue-100 font-medium text-[11px]">
                        Cari: "{searchQuery}"
                        <button onClick={() => setSearchQuery('')} className="hover:text-blue-900">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {modelStatusTab !== 'Semua' && (
                      <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md border border-blue-100 font-medium text-[11px]">
                        Status: {modelStatusTab}
                        <button onClick={() => setModelStatusTab('Semua')} className="hover:text-blue-900">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {selectedCategory !== 'Semua' && (
                      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium text-[11px]">
                        Kategori: {selectedCategory}
                        <button onClick={() => setSelectedCategory('Semua')} className="hover:text-slate-900">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {stockStatusFilter !== 'Semua' && (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md border border-amber-200 font-medium text-[11px]">
                        Stok: {stockStatusFilter}
                        <button onClick={() => setStockStatusFilter('Semua')} className="hover:text-amber-900">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('Semua');
                        setModelStatusTab('Semua');
                        setStockStatusFilter('Semua');
                      }}
                      className="text-blue-600 hover:text-blue-800 font-semibold underline text-xs ml-1"
                    >
                      Reset Semua Filter
                    </button>
                  </div>
                )}
              </div>

              {/* Instant Motif Search Results (Requirement 15: "KMSF-03" or "Mega Mendung") */}
              {searchQuery.trim() && matchedVariants.length > 0 && (
                <div className="p-4 bg-gradient-to-r from-blue-50/80 to-indigo-50/60 rounded-2xl border border-blue-200/80 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <h4 className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                        Hasil Langsung Subkode &amp; Motif ({matchedVariants.length} ditemukan)
                      </h4>
                    </div>
                    <span className="text-[11px] text-blue-600 font-medium">
                      Klik motif untuk membuka model
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {matchedVariants.map((v) => {
                      const parent = models.find((m) => m.id === v.model_id);
                      return (
                        <div
                          key={v.id}
                          onClick={() => {
                            if (parent) {
                              setSelectedModelId(parent.id);
                            }
                          }}
                          className="flex items-center gap-3 p-2.5 bg-white rounded-xl border border-blue-100 hover:border-blue-300 shadow-2xs hover:shadow-xs cursor-pointer transition-all group"
                        >
                          <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                            <img src={v.image} alt={v.motif_name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold text-blue-600">
                                {v.sub_code}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                {v.stock_qty} pcs
                              </span>
                            </div>
                            <p className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600">
                              {v.motif_name}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {parent ? parent.model_name : '-'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Product Table View (Tabel Rapi & Bagus) */}
              <div className="space-y-4">
                {filteredModels.length === 0 ? (
                  <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
                    <p className="text-base font-bold text-slate-700">Tidak ada Model Produk yang cocok.</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Pencarian "{searchQuery}" tidak menemukan model atau motif yang sesuai. Coba periksa ejaan atau buat Model baru.
                    </p>
                    {canEditProducts && (
                      <button
                        type="button"
                        onClick={() => setIsTambahModelOpen(true)}
                        className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                      >
                        + Tambah Model Baru
                      </button>
                    )}
                  </div>
                ) : (
                  <ProductTableView
                    models={filteredModels}
                    variants={variants}
                    expandedModelIds={expandedModelIds}
                    onToggleExpand={toggleExpand}
                    onViewDetail={(id) => setSelectedModelId(id)}
                    onAddMotif={handleOpenAddMotif}
                    onEditMotif={(v) => setVariantToEdit(v)}
                    onDeactivateMotif={(v) => setVariantToDeactivate(v)}
                    onDeleteMotif={(v) => setVariantToDelete(v)}
                    onToggleVariantStatus={(id) => {
                      toggleVariantStatus(id);
                      showToast('Status motif berhasil diperbarui.');
                    }}
                    onToggleModelStatus={(id) => {
                      toggleModelStatus(id);
                      showToast('Status model berhasil diperbarui.');
                    }}
                    onDeleteModel={(id) => {
                      deleteModel(id);
                      showToast('Model produk berhasil dihapus.');
                    }}
                    onQuickStockChange={(id, stock) => {
                      updateStockQty(id, stock);
                      showToast(`Stok siap jual diperbarui menjadi ${stock} pcs.`);
                    }}
                    onShowToast={showToast}
                  />
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* MODALS */}
      {/* 1. Modal Tambah Model */}
      <ModalTambahModel
        isOpen={isTambahModelOpen}
        onClose={() => setIsTambahModelOpen(false)}
        onSuccess={(newId) => {
          setIsTambahModelOpen(false);
          setSelectedModelId(newId);
          showToast('Model baru berhasil dibuat! Anda dapat langsung menambahkan motif.');
        }}
      />

      {/* 2. Modal Edit Model */}
      <ModalEditModel
        isOpen={!!modelToEdit}
        onClose={() => setModelToEdit(null)}
        model={modelToEdit}
        onSuccess={() => {
          setModelToEdit(null);
          showToast('Data Model berhasil diperbarui.');
        }}
      />

      {/* 3. Modal Tambah Motif */}
      <ModalTambahMotif
        isOpen={!!targetModelForAddMotif}
        onClose={() => setTargetModelForAddMotif(null)}
        targetModel={targetModelForAddMotif}
        onSuccess={() => {
          setTargetModelForAddMotif(null);
          showToast('Motif baru berhasil ditambahkan dengan auto-subcode!');
        }}
      />

      {/* 4. Modal Edit Motif */}
      <ModalEditMotif
        isOpen={!!variantToEdit}
        onClose={() => setVariantToEdit(null)}
        variant={variantToEdit}
        onSuccess={() => {
          setVariantToEdit(null);
          showToast('Perubahan motif berhasil disimpan.');
        }}
      />

      {/* 5. Modal Nonaktifkan Motif Confirmation */}
      <ModalNonaktifkanMotif
        isOpen={!!variantToDeactivate}
        onClose={() => setVariantToDeactivate(null)}
        variant={variantToDeactivate}
        onSuccess={() => {
          setVariantToDeactivate(null);
          showToast('Motif berhasil dinonaktifkan.');
        }}
      />

      {/* 5b. Modal Hapus Motif Confirmation */}
      <ModalHapusMotif
        isOpen={!!variantToDelete}
        onClose={() => setVariantToDelete(null)}
        variant={variantToDelete}
        onSuccess={() => {
          setVariantToDelete(null);
          showToast('Motif berhasil dihapus dari sistem.');
        }}
      />

      {/* 6. Modal Import Excel */}
      <ModalImportExcel
        isOpen={isImportExcelOpen}
        onClose={() => setIsImportExcelOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ProductProvider>
        <IncomingGoodsProvider>
          <LogisticsProvider>
            <OrderProvider>
              <NusantaraBatikApp />
            </OrderProvider>
          </LogisticsProvider>
        </IncomingGoodsProvider>
      </ProductProvider>
    </SettingsProvider>
  );
}
