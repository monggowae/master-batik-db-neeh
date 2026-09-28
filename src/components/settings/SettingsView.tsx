import React, { useState, useEffect } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { DeleteConfirmModal } from '../common/DeleteConfirmModal';
import {
  SystemUser,
  PaymentAccount,
  StoreSettings,
  AppModuleId,
  RolePermissions,
  GranularPermissions,
} from '../../types';
import {
  Store,
  CreditCard,
  UserCheck,
  Plus,
  Save,
  Trash2,
  Edit2,
  Check,
  X,
  Building2,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  AlertCircle,
  QrCode,
  ShieldAlert,
  Users,
  KeyRound,
  CheckSquare,
  Square,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { uploadFileToStorage, deleteFileFromStorage } from '../../services/storageService';

interface SettingsViewProps {
  onShowToast: (msg: string) => void;
}

const MODULE_DEFINITIONS: { id: AppModuleId; label: string; description: string }[] = [
  { id: 'products', label: 'Daftar Produk', description: 'Katalog model batik, motif, dan stok' },
  { id: 'orders', label: 'Pesanan & Invoice', description: 'Order customer, nota, dan status lunas' },
  { id: 'shipping', label: 'Pengiriman & Logistik', description: 'Antrean packing dan resi ekspedisi' },
  { id: 'inbound', label: 'Barang Datang (Gudang)', description: 'Penerimaan stok dari workshop batik' },
  { id: 'customers', label: 'Data Customer', description: 'Pelanggan retail, grosir, dan VIP' },
  { id: 'analytics', label: 'Dashboard & Analitik', description: 'Grafik omzet, ringkasan dan statistik' },
  { id: 'settings', label: 'Pengaturan Sistem', description: 'Profil toko, rekening, dan user' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ onShowToast }) => {
  const {
    storeSettings,
    updateStoreSettings,
    users,
    addUser,
    updateUser,
    deleteUser,
    paymentAccounts,
    addPaymentAccount,
    updatePaymentAccount,
    deletePaymentAccount,
    roles,
    addCustomRole,
    updateRolePermission,
    updateRoleAction,
    deleteCustomRole,
    deleteRole,
    saveAllRoles,
    currentUser,
    setCurrentUser,
    activeRole,
    canManageUsers,
    canViewHpp,
  } = useSettings();

  // Active sub-tab
  const [activeTab, setActiveTab] = useState<'store' | 'payment' | 'users'>('store');

  // Store form state
  const [storeForm, setStoreForm] = useState<StoreSettings>({ ...storeSettings });

  // Role Matrix draft & save state
  const [matrixRoles, setMatrixRoles] = useState<RolePermissions[]>(() => roles);
  const [hasUnsavedRoleChanges, setHasUnsavedRoleChanges] = useState(false);
  const [isSavingRoles, setIsSavingRoles] = useState(false);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);

  // Sync matrix roles when context roles change externally
  useEffect(() => {
    setMatrixRoles(roles);
    setHasUnsavedRoleChanges(false);
  }, [roles]);

  const handleMatrixPermissionChange = (
    roleName: string,
    moduleId: AppModuleId,
    field: 'view' | 'edit',
    value: boolean
  ) => {
    setMatrixRoles((prev) =>
      prev.map((r) => {
        if (r.role_name === roleName) {
          const currentMod = r.modules[moduleId] || { view: false, edit: false };
          let updatedView = currentMod.view;
          let updatedEdit = currentMod.edit;

          if (field === 'view') {
            updatedView = value;
            if (!value) updatedEdit = false;
          } else {
            updatedEdit = value;
            if (value) updatedView = true;
          }

          return {
            ...r,
            modules: {
              ...r.modules,
              [moduleId]: { view: updatedView, edit: updatedEdit },
            },
          };
        }
        return r;
      })
    );
    setHasUnsavedRoleChanges(true);
  };

  const handleMatrixActionChange = (
    roleName: string,
    actionKey: keyof GranularPermissions,
    value: boolean
  ) => {
    setMatrixRoles((prev) =>
      prev.map((r) => {
        if (r.role_name === roleName) {
          return {
            ...r,
            actions: {
              ...r.actions,
              [actionKey]: value,
            },
          };
        }
        return r;
      })
    );
    setHasUnsavedRoleChanges(true);
  };

  const handleSaveRoleMatrix = () => {
    setIsSavingRoles(true);
    saveAllRoles(matrixRoles);
    setHasUnsavedRoleChanges(false);
    setTimeout(() => {
      setIsSavingRoles(false);
      onShowToast('Pengaturan hak akses per role berhasil disimpan!');
    }, 250);
  };

  // Dedicated Delete Confirmation States (Avoid window.confirm blocked by iframes)
  const [userToDelete, setUserToDelete] = useState<SystemUser | null>(null);
  const [roleNameToDelete, setRoleNameToDelete] = useState<string | null>(null);

  const handleDeleteRoleFromMatrix = (roleName: string) => {
    if (roleName === 'Admin Utama') {
      onShowToast('Role Admin Utama dilindungi sistem dan tidak dapat dihapus.');
      return;
    }
    setRoleNameToDelete(roleName);
  };

  const confirmDeleteRole = () => {
    if (!roleNameToDelete) return;
    const roleName = roleNameToDelete;
    const res = deleteRole(roleName);
    setRoleNameToDelete(null);
    if (res && !res.success) {
      onShowToast(res.message || 'Gagal menghapus role.');
    } else {
      onShowToast(`Role "${roleName}" berhasil dihapus.`);
    }
  };

  // User modal state
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<SystemUser | null>(null);
  const [userName, setUserName] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userAvatar, setUserAvatar] = useState('');
  const [userPassword, setUserPassword] = useState('batik123');
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [userRole, setUserRole] = useState<string>('Sales Executive');
  const [userStatus, setUserStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [userError, setUserError] = useState<string | null>(null);

  // Custom role creation in modal
  const [isCustomRoleMode, setIsCustomRoleMode] = useState(false);
  const [customRoleName, setCustomRoleName] = useState('');
  const [customRoleDesc, setCustomRoleDesc] = useState('');
  const [customRoleModules, setCustomRoleModules] = useState<
    Record<AppModuleId, { view: boolean; edit: boolean }>
  >({
    products: { view: true, edit: false },
    orders: { view: false, edit: false },
    shipping: { view: false, edit: false },
    inbound: { view: false, edit: false },
    customers: { view: false, edit: false },
    analytics: { view: false, edit: false },
    settings: { view: false, edit: false },
  });
  const [customRoleActions, setCustomRoleActions] = useState<GranularPermissions>({
    can_upload_images: true,
    can_delete_products: false,
    can_view_hpp: false,
    can_delete_orders: false,
    can_manage_users: false,
  });

  // New Custom Role Dedicated Modal
  const [isNewRoleModalOpen, setIsNewRoleModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentToEdit, setPaymentToEdit] = useState<PaymentAccount | null>(null);
  const [providerName, setProviderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [accountType, setAccountType] = useState<PaymentAccount['account_type']>('BANK_TRANSFER');
  const [branch, setBranch] = useState('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Handle store save
  const handleSaveStore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeForm.store_name.trim()) {
      onShowToast('Nama Toko Pusat wajib diisi.');
      return;
    }
    updateStoreSettings(storeForm);
    onShowToast('Pengaturan Profil Toko Pusat berhasil disimpan.');
  };

  // User Actions
  const openAddUser = () => {
    setUserToEdit(null);
    setUserName('');
    setUserUsername('');
    setUserEmail('');
    setUserPhone('');
    setUserAvatar('');
    setUserPassword('batik123');
    setShowModalPassword(false);
    setUserRole(roles[1]?.role_name || 'Sales Executive');
    setUserStatus('Aktif');
    setIsCustomRoleMode(false);
    setUserError(null);
    setIsUserModalOpen(true);
  };

  const openEditUser = (user: SystemUser) => {
    setUserToEdit(user);
    setUserName(user.name);
    setUserUsername(user.username || '');
    setUserEmail(user.email);
    setUserPhone(user.phone || '');
    setUserAvatar(user.avatar || '');
    setUserPassword(user.password || 'batik123');
    setShowModalPassword(false);
    setUserRole(user.role);
    setUserStatus(user.status);
    setIsCustomRoleMode(false);
    setUserError(null);
    setIsUserModalOpen(true);
  };

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setUserError('Format file harus berupa gambar (JPG, PNG, WebP).');
        return;
      }
      setIsUploadingAvatar(true);
      const res = await uploadFileToStorage({
        file,
        featureName: 'avatars',
        itemId: userToEdit?.id || 'new-user',
      });
      setIsUploadingAvatar(false);
      if (res.error) {
        setUserError(res.error);
      } else if (res.path) {
        if (userAvatar && userAvatar !== res.path) {
          deleteFileFromStorage(userAvatar);
        }
        setUserAvatar(res.path);
      }
    }
  };

  const handleRemoveAvatar = () => {
    if (userAvatar) {
      deleteFileFromStorage(userAvatar);
      setUserAvatar('');
    }
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);

    if (!userName.trim() || !userEmail.trim()) {
      setUserError('Nama user dan email wajib diisi.');
      return;
    }

    let finalRole = userRole;

    // If custom role is being defined on the fly
    if (isCustomRoleMode) {
      if (!customRoleName.trim()) {
        setUserError('Nama role custom wajib diisi.');
        return;
      }
      finalRole = customRoleName.trim();
      addCustomRole({
        role_name: finalRole,
        is_system_role: false,
        description: customRoleDesc.trim() || 'Role custom yang dibuat oleh Super Admin',
        modules: customRoleModules,
        actions: customRoleActions,
      });
    }

    const cleanUsername = userUsername.trim() || userEmail.trim().split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cleanPassword = userPassword.trim() || 'batik123';

    if (userToEdit) {
      updateUser(userToEdit.id, {
        name: userName.trim(),
        username: cleanUsername,
        email: userEmail.trim(),
        phone: userPhone.trim(),
        password: cleanPassword,
        avatar: userAvatar.trim() || undefined,
        role: finalRole,
        status: userStatus,
      });
      onShowToast(`Akun user "${userName}" berhasil diperbarui.`);
    } else {
      addUser({
        name: userName.trim(),
        username: cleanUsername,
        email: userEmail.trim(),
        phone: userPhone.trim(),
        password: cleanPassword,
        avatar: userAvatar.trim() || undefined,
        role: finalRole,
        status: userStatus,
      });
      onShowToast(`User baru "${userName}" (${finalRole}) berhasil ditambahkan.`);
    }

    setIsUserModalOpen(false);
  };

  const handleDeleteUser = (user: SystemUser) => {
    if (user.id === currentUser.id) {
      onShowToast('Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif digunakan.');
      return;
    }
    setUserToDelete(user);
  };

  const confirmDeleteUser = () => {
    if (!userToDelete) return;
    const name = userToDelete.name;
    deleteUser(userToDelete.id);
    setUserToDelete(null);
    onShowToast(`Akun user "${name}" berhasil dihapus dari sistem.`);
  };

  // Payment Actions
  const openAddPayment = () => {
    setPaymentToEdit(null);
    setProviderName('');
    setAccountNumber('');
    setAccountHolder(storeSettings.store_name.toUpperCase());
    setAccountType('BANK_TRANSFER');
    setBranch('');
    setIsActive(true);
    setPaymentNotes('');
    setPaymentError(null);
    setIsPaymentModalOpen(true);
  };

  const openEditPayment = (p: PaymentAccount) => {
    setPaymentToEdit(p);
    setProviderName(p.provider_name);
    setAccountNumber(p.account_number);
    setAccountHolder(p.account_holder);
    setAccountType(p.account_type);
    setBranch(p.branch || '');
    setIsActive(p.is_active);
    setPaymentNotes(p.notes || '');
    setPaymentError(null);
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);

    if (!providerName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      setPaymentError('Nama bank/provider, nomor rekening, dan pemilik rekening wajib diisi.');
      return;
    }

    if (paymentToEdit) {
      updatePaymentAccount(paymentToEdit.id, {
        provider_name: providerName.trim(),
        account_number: accountNumber.trim(),
        account_holder: accountHolder.trim(),
        account_type: accountType,
        branch: branch.trim() || undefined,
        is_active: isActive,
        notes: paymentNotes.trim() || undefined,
      });
      onShowToast(`Rekening "${providerName}" berhasil diperbarui.`);
    } else {
      addPaymentAccount({
        provider_name: providerName.trim(),
        account_number: accountNumber.trim(),
        account_holder: accountHolder.trim(),
        account_type: accountType,
        branch: branch.trim() || undefined,
        is_active: isActive,
        notes: paymentNotes.trim() || undefined,
      });
      onShowToast(`Rekening pembayaran baru berhasil ditambahkan.`);
    }

    setIsPaymentModalOpen(false);
  };

  const handleDeletePayment = (p: PaymentAccount) => {
    if (confirm(`Hapus metode pembayaran "${p.provider_name} - ${p.account_number}"?`)) {
      deletePaymentAccount(p.id);
      onShowToast(`Metode pembayaran "${p.provider_name}" berhasil dihapus.`);
    }
  };

  const handleCreateNewRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      alert('Nama role baru wajib diisi.');
      return;
    }
    addCustomRole({
      role_name: newRoleName.trim(),
      is_system_role: false,
      description: newRoleDesc.trim() || 'Role custom baru',
      modules: {
        products: { view: true, edit: false },
        orders: { view: false, edit: false },
        shipping: { view: false, edit: false },
        inbound: { view: false, edit: false },
        customers: { view: false, edit: false },
        analytics: { view: false, edit: false },
        settings: { view: false, edit: false },
      },
      actions: {
        can_upload_images: true,
        can_delete_products: false,
        can_view_hpp: false,
        can_delete_orders: false,
        can_manage_users: false,
      },
    });
    onShowToast(`Role baru "${newRoleName.trim()}" berhasil dibuat. Silakan centang hak aksesnya.`);
    setIsNewRoleModalOpen(false);
    setNewRoleName('');
    setNewRoleDesc('');
  };

  const isSuperAdmin = activeRole === 'Super Admin' || currentUser.role === 'Admin Utama';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span>Pengaturan Sistem</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Konfigurasi identitas toko pusat, rekening pembayaran, serta manajemen hak akses pengguna.
          </p>
        </div>

        {/* Tab Navigation buttons */}
        <div className="flex items-center p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'store'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-3.5 h-3.5 text-blue-600" />
            <span>Toko Pusat</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payment')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'payment'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            <span>Metode Pembayaran ({paymentAccounts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'users'
                ? 'bg-white text-purple-700 shadow-2xs'
                : isSuperAdmin
                ? 'text-slate-600 hover:text-slate-900'
                : 'text-slate-400 opacity-60'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Kelola User &amp; Role</span>
            {!isSuperAdmin && (
              <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.2 rounded font-normal flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Khusus Super Admin
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: PROFIL TOKO */}
      {activeTab === 'store' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden p-6">
          <form onSubmit={handleSaveStore} className="space-y-5 text-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  Identitas &amp; Alamat Toko Pusat
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Informasi ini akan tercetak otomatis pada Invoice Nota Penjualan dan Surat Jalan.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Toko / Perusahaan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={storeForm.store_name}
                  onChange={(e) => setStoreForm({ ...storeForm, store_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tagline Toko</label>
                <input
                  type="text"
                  value={storeForm.tagline}
                  onChange={(e) => setStoreForm({ ...storeForm, tagline: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={storeForm.phone}
                  onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={storeForm.email}
                  onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Alamat Gudang / Toko</label>
                <input
                  type="text"
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kota &amp; Provinsi</label>
                <input
                  type="text"
                  value={storeForm.city}
                  onChange={(e) => setStoreForm({ ...storeForm, city: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kode Pos</label>
                <input
                  type="text"
                  value={storeForm.postal_code}
                  onChange={(e) => setStoreForm({ ...storeForm, postal_code: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Kebijakan Pengiriman Gudang</label>
                <textarea
                  rows={2}
                  value={storeForm.shipping_policy}
                  onChange={(e) => setStoreForm({ ...storeForm, shipping_policy: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: METODE PEMBAYARAN */}
      {activeTab === 'payment' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Rekening Bank &amp; QRIS</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar rekening tujuan transfer yang muncul pada opsi pembayaran order pelanggan.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddPayment}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Rekening</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentAccounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 flex flex-col justify-between gap-3 relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-sm line-clamp-1">{acc.provider_name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        acc.is_active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {acc.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  <p className="font-mono text-base font-bold text-blue-700 tracking-wider mt-2">
                    {acc.account_number}
                  </p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">a.n {acc.account_holder}</p>
                  {acc.branch && <p className="text-[11px] text-slate-400 mt-0.5">{acc.branch}</p>}
                  {acc.notes && <p className="text-[10px] text-slate-500 italic mt-1.5 line-clamp-2">{acc.notes}</p>}
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openEditPayment(acc)}
                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    title="Edit Rekening"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePayment(acc)}
                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Hapus Rekening"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: KELOLA USER & ROLE (Hanya Khusus Super Admin) */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {!isSuperAdmin ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center">
              <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto mb-2" />
              <h3 className="font-bold text-slate-900 text-base">Akses Khusus Super Admin</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto mt-1">
                Menu Kelola User &amp; Pengaturan Hak Akses Role hanya dapat diakses oleh akun dengan role{' '}
                <strong>Admin Utama (Super Admin)</strong>. Akun Anda saat ini adalah{' '}
                <strong>{currentUser.name} ({currentUser.role})</strong>.
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    const superAdminUser = users.find((u) => u.role === 'Admin Utama') || users[0];
                    setCurrentUser(superAdminUser);
                    onShowToast(`Beralih ke Super Admin: ${superAdminUser.name}`);
                  }}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
                >
                  Beralih ke Akun Super Admin
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Bagian 1: Daftar Pengguna Sistem */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-600" />
                      Daftar Pengguna Sistem (Admin &amp; Staff)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Kelola akun staff yang berhak mengakses sistem internal Grosir Batik Abdurrahman.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openAddUser}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Tambah User Baru</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-3.5">User</th>
                          <th className="p-3.5">Email / Akun</th>
                          <th className="p-3.5">Hak Akses / Role</th>
                          <th className="p-3.5">Password Role</th>
                          <th className="p-3.5 text-center">Status</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.map((u) => {
                          const isCurrent = u.id === currentUser.id;
                          return (
                            <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="p-3.5">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full overflow-hidden bg-purple-100 text-purple-700 font-bold flex items-center justify-center shrink-0 border border-slate-200">
                                    {u.avatar ? (
                                      <SafeImage src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                                    ) : (
                                      u.name.charAt(0)
                                    )}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold text-slate-900">{u.name}</span>
                                      {isCurrent && (
                                        <span className="px-1.5 py-0.2 bg-blue-100 text-blue-700 text-[10px] font-bold rounded">
                                          Anda
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] font-mono text-slate-400">@{u.username || u.email.split('@')[0]}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3.5 text-slate-600 font-mono text-[11px]">{u.email}</td>
                              <td className="p-3.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  <ShieldCheck className="w-3 h-3 text-purple-600" />
                                  <span>{u.role}</span>
                                </span>
                              </td>
                              <td className="p-3.5">
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-700">
                                  <KeyRound className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{revealedPasswords[u.id] ? (u.password || 'batik123') : '••••••••'}</span>
                                  <button
                                    type="button"
                                    onClick={() => setRevealedPasswords((prev) => ({ ...prev, [u.id]: !prev[u.id] }))}
                                    className="text-slate-400 hover:text-purple-600 cursor-pointer ml-1 transition-colors"
                                    title={revealedPasswords[u.id] ? "Sembunyikan password" : "Lihat password"}
                                  >
                                    {revealedPasswords[u.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                  </button>
                                </div>
                              </td>
                              <td className="p-3.5 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    u.status === 'Aktif'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-400'
                                  }`}
                                >
                                  {u.status}
                                </span>
                              </td>
                              <td className="p-3.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditUser(u)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Edit User"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    id={`btn-delete-user-${u.id}`}
                                    type="button"
                                    onClick={() => handleDeleteUser(u)}
                                    className="p-1.5 rounded-lg text-rose-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                                    title="Hapus User"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Bagian 2: Matriks Hak Akses Per Role (Check & Uncheck Setup) */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-purple-600" />
                      Pengaturan Hak Akses View &amp; Edit per Role (Matriks Hak Akses)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Super Admin cukup mencentang (check / uncheck) akses menu dan kapabilitas khusus, lalu klik tombol Simpan.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      id="btn-save-role-matrix"
                      type="button"
                      onClick={handleSaveRoleMatrix}
                      disabled={!hasUnsavedRoleChanges || isSavingRoles}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-all shrink-0 shadow-xs ${
                        hasUnsavedRoleChanges
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer ring-2 ring-emerald-400/50'
                          : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-70'
                      }`}
                      title={hasUnsavedRoleChanges ? "Simpan konfigurasi hak akses seluruh role ke sistem" : "Belum ada perubahan hak akses"}
                    >
                      {isSavingRoles ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>{isSavingRoles ? 'Menyimpan...' : 'Simpan Hak Akses'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsNewRoleModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Buat Role Baru</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse min-w-[900px]">
                      <thead>
                        <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                          <th className="p-3 w-48 border-r border-slate-200">Role Pengguna</th>
                          {MODULE_DEFINITIONS.map((m) => (
                            <th key={m.id} className="p-2.5 text-center border-r border-slate-200">
                              <div>{m.label}</div>
                              <div className="flex items-center justify-center gap-4 text-[9px] text-slate-400 font-semibold mt-0.5">
                                <span>Lihat</span>
                                <span>Edit</span>
                              </div>
                            </th>
                          ))}
                          <th className="p-2.5 text-center border-r border-slate-200 bg-amber-50/50">
                            <div>Upload Gambar</div>
                            <span className="text-[9px] text-amber-700 font-normal">Katalog</span>
                          </th>
                          <th className="p-2.5 text-center border-r border-slate-200 bg-rose-50/50">
                            <div>Hapus Produk</div>
                            <span className="text-[9px] text-rose-700 font-normal">Model/Motif</span>
                          </th>
                          <th className="p-2.5 text-center border-r border-slate-200 bg-emerald-50/50">
                            <div>Lihat HPP</div>
                            <span className="text-[9px] text-emerald-700 font-normal">Harga Modal</span>
                          </th>
                          <th className="p-2.5 text-center w-16">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {matrixRoles.map((r) => {
                          const isSuperAdminRole = r.role_name === 'Admin Utama';
                          return (
                            <tr key={r.role_name} className="hover:bg-slate-50/70 transition-colors">
                              {/* Role Name */}
                              <td className="p-3 border-r border-slate-200 font-medium">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-slate-900 text-xs">{r.role_name}</span>
                                  {isSuperAdminRole && (
                                    <span className="px-1.5 py-0.2 bg-purple-100 text-purple-700 text-[9px] font-bold rounded">
                                      Penuh
                                    </span>
                                  )}
                                  {r.role_name === 'User Biasa' && (
                                    <span className="px-1.5 py-0.2 bg-slate-200 text-slate-700 text-[9px] font-semibold rounded">
                                      Default Baru
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{r.description}</p>
                              </td>

                              {/* Module Checkboxes */}
                              {MODULE_DEFINITIONS.map((m) => {
                                const modPerm = r.modules[m.id] || { view: false, edit: false };
                                return (
                                  <td key={m.id} className="p-2 text-center border-r border-slate-200 align-middle">
                                    <div className="flex items-center justify-center gap-4">
                                      {/* View Checkbox */}
                                      <input
                                        type="checkbox"
                                        disabled={isSuperAdminRole}
                                        checked={isSuperAdminRole ? true : modPerm.view}
                                        onChange={(e) =>
                                          handleMatrixPermissionChange(r.role_name, m.id, 'view', e.target.checked)
                                        }
                                        title={`Lihat menu ${m.label}`}
                                        className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer disabled:opacity-60"
                                      />
                                      {/* Edit Checkbox */}
                                      <input
                                        type="checkbox"
                                        disabled={isSuperAdminRole || !modPerm.view}
                                        checked={isSuperAdminRole ? true : modPerm.edit}
                                        onChange={(e) =>
                                          handleMatrixPermissionChange(r.role_name, m.id, 'edit', e.target.checked)
                                        }
                                        title={`Edit menu ${m.label}`}
                                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer disabled:opacity-40"
                                      />
                                    </div>
                                  </td>
                                );
                              })}

                              {/* Granular Action: Upload Gambar */}
                              <td className="p-2 text-center border-r border-slate-200 bg-amber-50/20 align-middle">
                                <input
                                  type="checkbox"
                                  disabled={isSuperAdminRole}
                                  checked={isSuperAdminRole ? true : !!r.actions?.can_upload_images}
                                  onChange={(e) =>
                                    handleMatrixActionChange(r.role_name, 'can_upload_images', e.target.checked)
                                  }
                                  title="Dapat upload gambar desain motif di katalog"
                                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer disabled:opacity-60"
                                />
                              </td>

                              {/* Granular Action: Hapus Produk */}
                              <td className="p-2 text-center border-r border-slate-200 bg-rose-50/20 align-middle">
                                <input
                                  type="checkbox"
                                  disabled={isSuperAdminRole}
                                  checked={isSuperAdminRole ? true : !!r.actions?.can_delete_products}
                                  onChange={(e) =>
                                    handleMatrixActionChange(r.role_name, 'can_delete_products', e.target.checked)
                                  }
                                  title="Dapat menghapus model dan motif batik"
                                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer disabled:opacity-60"
                                />
                              </td>

                              {/* Granular Action: Lihat HPP (Super admin always true, others false/custom) */}
                              <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/20 align-middle">
                                <input
                                  type="checkbox"
                                  disabled={isSuperAdminRole}
                                  checked={isSuperAdminRole ? true : !!r.actions?.can_view_hpp}
                                  onChange={(e) =>
                                    handleMatrixActionChange(r.role_name, 'can_view_hpp', e.target.checked)
                                  }
                                  title="Dapat melihat harga pokok modal (HPP)"
                                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer disabled:opacity-60"
                                />
                              </td>

                              {/* Role Actions: Active Delete Button for any role except protected Admin Utama */}
                              <td className="p-2 text-center align-middle">
                                {!isSuperAdminRole ? (
                                  <button
                                    id={`btn-delete-role-${r.role_name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                                    type="button"
                                    onClick={() => handleDeleteRoleFromMatrix(r.role_name)}
                                    className="p-1.5 text-rose-500 hover:text-white hover:bg-rose-600 rounded-lg transition-colors cursor-pointer"
                                    title={`Hapus Role "${r.role_name}"`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center justify-center p-1.5 text-slate-300" title="Role Admin Utama dilindungi sistem">
                                    <Lock className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* MODAL 1: TAMBAH / EDIT USER */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                {userToEdit ? 'Edit Akun User' : 'Tambah User Sistem Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4 text-xs">
              {userError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {userError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Lengkap User <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="e.g. Dimas Kreatif"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Username Login <span className="text-slate-400 text-xs">(Opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={userUsername}
                    onChange={(e) => setUserUsername(e.target.value)}
                    placeholder="e.g. dimas_kreatif"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Foto Avatar <span className="text-slate-400 text-xs">(Opsional)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full border border-slate-200 overflow-hidden bg-purple-50 shrink-0 flex items-center justify-center">
                      {isUploadingAvatar ? (
                        <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />
                      ) : userAvatar ? (
                        <SafeImage src={userAvatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <Users className="w-4 h-4 text-purple-400" />
                      )}
                    </div>
                    <div className="flex-1 flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition-colors border border-slate-200 shrink-0">
                        <Upload className="w-3.5 h-3.5 text-purple-600" />
                        <span>{userAvatar ? 'Ganti' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarFileChange}
                          disabled={isUploadingAvatar}
                          className="hidden"
                        />
                      </label>
                      {userAvatar && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-rose-200 shrink-0"
                          title="Hapus avatar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <input
                        type="text"
                        value={userAvatar}
                        onChange={(e) => setUserAvatar(e.target.value)}
                        placeholder="Path Storage / URL..."
                        className="flex-1 min-w-0 text-[11px] px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Akun Login <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="creator@batikabdurrahman.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. WhatsApp / HP</label>
                  <input
                    type="text"
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Password Akun / Role <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    placeholder="Masukkan password akun"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(!showModalPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showModalPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Password ini digunakan pengguna saat login pada aplikasi.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Pilihan Hak Akses / Role</label>
                  <button
                    type="button"
                    onClick={() => setIsCustomRoleMode(!isCustomRoleMode)}
                    className="text-purple-600 hover:text-purple-800 font-bold text-[11px] underline cursor-pointer"
                  >
                    {isCustomRoleMode ? 'Pilih dari Role yang Ada' : '+ Buat Role Custom Baru'}
                  </button>
                </div>

                {!isCustomRoleMode ? (
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 font-semibold"
                  >
                    {roles.map((r) => (
                      <option key={r.role_name} value={r.role_name}>
                        {r.role_name} - {r.description}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 bg-purple-50/50 border border-purple-200 rounded-xl space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-purple-900 mb-1">
                        Nama Role Custom (e.g. Content Creator, Kasir Solo)
                      </label>
                      <input
                        type="text"
                        required
                        value={customRoleName}
                        onChange={(e) => setCustomRoleName(e.target.value)}
                        placeholder="e.g. Content Creator"
                        className="w-full px-3 py-1.5 bg-white border border-purple-300 rounded-lg text-slate-800 outline-none focus:ring-1 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-purple-900 mb-1">
                        Deskripsi Singkat
                      </label>
                      <input
                        type="text"
                        value={customRoleDesc}
                        onChange={(e) => setCustomRoleDesc(e.target.value)}
                        placeholder="e.g. Akses melihat produk dan upload gambar desain tanpa izin hapus/HPP"
                        className="w-full px-3 py-1.5 bg-white border border-purple-300 rounded-lg text-slate-800 outline-none"
                      />
                    </div>

                    <div className="pt-2 border-t border-purple-200/80">
                      <p className="font-bold text-purple-900 text-[11px] mb-1.5">Centang Akses Menu:</p>
                      <div className="space-y-1">
                        {MODULE_DEFINITIONS.map((m) => (
                          <div key={m.id} className="flex items-center justify-between text-[11px] bg-white p-1.5 rounded border border-purple-100">
                            <span className="font-medium text-slate-700">{m.label}</span>
                            <div className="flex items-center gap-3">
                              <label className="flex items-center gap-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={customRoleModules[m.id]?.view}
                                  onChange={(e) =>
                                    setCustomRoleModules((prev) => ({
                                      ...prev,
                                      [m.id]: { ...prev[m.id], view: e.target.checked },
                                    }))
                                  }
                                  className="w-3.5 h-3.5 rounded text-purple-600"
                                />
                                <span className="text-[10px]">Lihat</span>
                              </label>
                              <label className="flex items-center gap-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={customRoleModules[m.id]?.edit}
                                  onChange={(e) =>
                                    setCustomRoleModules((prev) => ({
                                      ...prev,
                                      [m.id]: { ...prev[m.id], edit: e.target.checked },
                                    }))
                                  }
                                  className="w-3.5 h-3.5 rounded text-blue-600"
                                />
                                <span className="text-[10px]">Edit</span>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-purple-200/80">
                      <p className="font-bold text-purple-900 text-[11px] mb-1.5">Izin Khusus:</p>
                      <div className="space-y-1.5 text-[11px]">
                        <label className="flex items-center gap-2 cursor-pointer bg-white p-1.5 rounded border border-purple-100">
                          <input
                            type="checkbox"
                            checked={customRoleActions.can_upload_images}
                            onChange={(e) =>
                              setCustomRoleActions((prev) => ({
                                ...prev,
                                can_upload_images: e.target.checked,
                              }))
                            }
                            className="w-3.5 h-3.5 rounded text-purple-600"
                          />
                          <span>Bisa Upload Gambar di Menu Daftar Produk</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer bg-white p-1.5 rounded border border-purple-100">
                          <input
                            type="checkbox"
                            checked={customRoleActions.can_delete_products}
                            onChange={(e) =>
                              setCustomRoleActions((prev) => ({
                                ...prev,
                                can_delete_products: e.target.checked,
                              }))
                            }
                            className="w-3.5 h-3.5 rounded text-rose-600"
                          />
                          <span>Bisa Hapus Produk (Model &amp; Motif)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer bg-white p-1.5 rounded border border-purple-100">
                          <input
                            type="checkbox"
                            checked={customRoleActions.can_view_hpp}
                            onChange={(e) =>
                              setCustomRoleActions((prev) => ({
                                ...prev,
                                can_view_hpp: e.target.checked,
                              }))
                            }
                            className="w-3.5 h-3.5 rounded text-emerald-600"
                          />
                          <span>Bisa Melihat HPP (Harga Modal)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Akun</label>
                <select
                  value={userStatus}
                  onChange={(e) => setUserStatus(e.target.value as 'Aktif' | 'Nonaktif')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 font-semibold"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Simpan Akun User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: BUAT ROLE BARU */}
      {isNewRoleModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <h3 className="text-base font-bold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-400" />
                Buat Role Pengguna Baru
              </h3>
              <button
                type="button"
                onClick={() => setIsNewRoleModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateNewRole} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Role Baru <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Content Creator / Staff Desain"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Deskripsi Hak Akses</label>
                <textarea
                  rows={2}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="e.g. Hanya bisa melihat daftar produk dan upload foto desain, tanpa akses HPP."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-[11px] leading-relaxed">
                Setelah role dibuat, nama role akan langsung muncul di Matriks Hak Akses di mana Anda dapat mencentang (check/uncheck) hak lihat, edit, upload gambar, maupun akses HPP.
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewRoleModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Buat Role Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PAYMENT */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-bold text-slate-900">
                {paymentToEdit ? 'Edit Rekening Pembayaran' : 'Tambah Rekening Pembayaran'}
              </h3>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePayment} className="p-6 space-y-4 text-xs">
              {paymentError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {paymentError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Bank / Provider <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                  placeholder="e.g. BCA (Bank Central Asia)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nomor Rekening / ID Merchant <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. 7820-192-831"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-emerald-500 focus:bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Atas Nama Pemilik <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="GROSIR BATIK ABDURRAHMAN"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kategori Metode</label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as PaymentAccount['account_type'])}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-emerald-500"
                >
                  <option value="BANK_TRANSFER">Transfer Bank</option>
                  <option value="QRIS">QRIS / E-Wallet</option>
                  <option value="TEMPO">Tempo Khusus VIP</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Keaktifan</label>
                <select
                  value={isActive ? 'true' : 'false'}
                  onChange={(e) => setIsActive(e.target.value === 'true')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-emerald-500"
                >
                  <option value="true">Aktif</option>
                  <option value="false">Nonaktif</option>
                </select>
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Simpan Rekening
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Confirmation Modal: Delete User */}
      <DeleteConfirmModal
        isOpen={!!userToDelete}
        onClose={() => setUserToDelete(null)}
        onConfirm={confirmDeleteUser}
        title="Konfirmasi Hapus Pengguna"
        itemName={userToDelete ? `${userToDelete.name} (${userToDelete.role})` : undefined}
        itemDetail={userToDelete?.email}
        description="Akun pengguna ini akan dihapus dari daftar pengguna sistem dan tidak akan dapat login lagi. Pengguna yang sudah dihapus tidak akan dimunculkan kembali."
        confirmLabel="Ya, Hapus Pengguna"
        confirmButtonId="btn-confirm-delete-user"
      />

      {/* Confirmation Modal: Delete Role */}
      <DeleteConfirmModal
        isOpen={!!roleNameToDelete}
        onClose={() => setRoleNameToDelete(null)}
        onConfirm={confirmDeleteRole}
        title="Konfirmasi Hapus Role Akses"
        itemName={roleNameToDelete ? `Role: ${roleNameToDelete}` : undefined}
        description="Role ini akan dihapus permanen dari matrix hak akses. Seluruh pengguna aktif yang memegang role ini akan otomatis dialihkan ke hak akses 'User Biasa'."
        confirmLabel="Ya, Hapus Role"
        confirmButtonId="btn-confirm-delete-role"
      />
    </div>
  );
};
