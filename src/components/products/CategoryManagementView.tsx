import React, { useState } from 'react';
import { useProductStore } from '../../context/ProductContext';
import { useSettingsStore } from '../../context/SettingsContext';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  Search,
  Package,
  CheckCircle2,
  AlertCircle,
  X,
  Check,
} from 'lucide-react';

interface CategoryManagementViewProps {
  onShowToast: (msg: string) => void;
  onNavigateToProducts?: (categoryName?: string) => void;
}

export const CategoryManagementView: React.FC<CategoryManagementViewProps> = ({
  onShowToast,
  onNavigateToProducts,
}) => {
  const { categories, addCategory, updateCategory, deleteCategory, models } = useProductStore();
  const { activeRole, canDeleteProducts, hasModuleAccess } = useSettingsStore();
  const canEditProducts = hasModuleAccess('products', 'edit');

  const [searchQuery, setSearchQuery] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // Edit category modal / state
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // Delete confirm modal
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);

  // Filtered categories
  const filteredCategories = categories.filter((cat) =>
    (cat || '').toLowerCase().includes((searchQuery || '').toLowerCase())
  );

  // Calculate product model count per category
  const getModelCount = (catName: string) => {
    return models.filter((m) => (m.category_id || '').toLowerCase() === (catName || '').toLowerCase()).length;
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditProducts) {
      onShowToast('Role Anda tidak memiliki izin untuk menambah kategori produk.');
      return;
    }
    if (!newCategoryName.trim()) return;

    const res = addCategory(newCategoryName);
    if (res.success) {
      onShowToast(`Kategori "${newCategoryName.trim()}" berhasil ditambahkan.`);
      setNewCategoryName('');
      setIsAdding(false);
    } else {
      onShowToast(res.error || 'Gagal menambahkan kategori.');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditProducts) {
      onShowToast('Role Anda tidak memiliki izin untuk mengubah kategori produk.');
      return;
    }
    if (!editingCategory || !editName.trim()) return;

    const res = updateCategory(editingCategory, editName);
    if (res.success) {
      onShowToast(`Kategori berhasil diubah menjadi "${editName.trim()}".`);
      setEditingCategory(null);
      setEditName('');
    } else {
      onShowToast(res.error || 'Gagal mengubah kategori.');
    }
  };

  const handleDeleteConfirm = () => {
    if (!canDeleteProducts) {
      onShowToast('Role Anda tidak memiliki izin untuk menghapus kategori produk.');
      return;
    }
    if (!deletingCategory) return;
    const catToDelete = deletingCategory;
    const res = deleteCategory(catToDelete);
    if (res.success) {
      onShowToast(`Kategori "${catToDelete}" berhasil dihapus.`);
      setDeletingCategory(null);
    } else {
      onShowToast(res.error || 'Gagal menghapus kategori.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Kategori Produk
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Kelola kategori busana batik. Perubahan nama kategori akan otomatis disinkronkan ke seluruh model produk terkait.
          </p>
        </div>

        {canEditProducts && (
          <button
            id="btn-tambah-kategori"
            type="button"
            onClick={() => {
              setIsAdding(true);
              setNewCategoryName('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori Baru</span>
          </button>
        )}
      </div>

      {/* Add Category Card (Collapsible) */}
      {isAdding && canEditProducts && (
        <div className="bg-blue-50/50 border border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600" />
              Tambah Kategori Produk
            </h3>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Contoh: Kemeja Pria, Gamis, Blouse..."
              className="flex-1 px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                Simpan Kategori
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3.5 py-2 bg-white text-slate-600 hover:bg-slate-100 text-xs font-semibold rounded-xl border border-slate-200 transition-colors"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kategori..."
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 outline-none focus:border-blue-500 focus:bg-white transition-colors"
          />
        </div>
        <div className="text-xs font-semibold text-slate-500">
          Total: <span className="text-slate-900 font-bold">{categories.length}</span> Kategori
        </div>
      </div>

      {/* Categories Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-4 w-12 text-center">#</th>
                <th className="p-4">Nama Kategori</th>
                <th className="p-4">Model Terkait</th>
                {(canEditProducts || canDeleteProducts) && (
                  <th className="p-4 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={canEditProducts || canDeleteProducts ? 4 : 3} className="p-8 text-center text-slate-400 font-medium">
                    Tidak ada kategori yang sesuai dengan "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredCategories.map((cat, idx) => {
                  const modelCount = getModelCount(cat);
                  return (
                    <tr key={cat} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-4 text-center font-mono text-slate-400 text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs border border-blue-100 shrink-0">
                            {(cat || 'C').substring(0, 1).toUpperCase()}
                          </div>
                          <span className="font-bold text-slate-900 text-sm">{cat}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => onNavigateToProducts && onNavigateToProducts(cat)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                          title="Lihat produk dengan kategori ini"
                        >
                          <Package className="w-3.5 h-3.5 text-slate-400" />
                          <span>{modelCount} Model Produk</span>
                        </button>
                      </td>
                      {(canEditProducts || canDeleteProducts) && (
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Edit Button */}
                            {canEditProducts && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategory(cat);
                                  setEditName(cat);
                                }}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Kategori"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {/* Delete Button */}
                            {canDeleteProducts && (
                              <button
                                type="button"
                                onClick={() => setDeletingCategory(cat)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Hapus Kategori"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Category */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-5 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                Edit Kategori Produk
              </h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  autoFocus
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Seluruh model produk berkategori "{editingCategory}" akan otomatis diperbarui menjadi "{editName || '...'}"
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Delete Confirm */}
      {deletingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-5 space-y-4 animate-scale-in">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Hapus Kategori?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kategori: <strong className="text-slate-800 font-semibold">{deletingCategory}</strong>
                </p>
              </div>
            </div>

            {getModelCount(deletingCategory) > 0 ? (
              <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                Perhatian: Terdapat <strong>{getModelCount(deletingCategory)} model produk</strong> yang menggunakan kategori ini. Menghapus kategori ini tidak akan menghapus produk, namun kategori akan dihapus dari daftar master.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus kategori ini? Tindakan ini tidak dapat dibatalkan.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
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
