import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { seedDummyUsersToSupabase } from '../utils/supabaseSeeder';
import {
  fetchSupabaseRoles,
  saveAllSupabaseRoles,
  createSupabaseRole,
  updateSupabaseRole,
  deleteSupabaseRole,
  fetchSupabasePaymentAccounts,
  createSupabasePaymentAccount,
  updateSupabasePaymentAccount,
  deleteSupabasePaymentAccount,
  fetchSupabaseStoreSettings,
  saveSupabaseStoreSettings,
  fetchSupabaseProfiles,
} from '../services/supabaseService';
import {
  StoreSettings,
  SystemUser,
  PaymentAccount,
  AppModuleId,
  RolePermissions,
  GranularPermissions,
} from '../types';

export type NormalizedRole = 'Super Admin' | 'Sales' | 'Admin Gudang' | 'Finance' | 'User Biasa' | string;

export interface SettingsContextType {
  storeSettings: StoreSettings;
  updateStoreSettings: (newSettings: Partial<StoreSettings>) => void;
  users: SystemUser[];
  currentUser: SystemUser;
  setCurrentUser: (user: SystemUser) => void;
  isAuthenticated: boolean;
  login: (credential: { identifier?: string; email?: string; username?: string; password?: string }) => { success: boolean; message?: string };
  loginWithSupabaseSession: (session: any, user: any) => void;
  autoLoginUser: (user: SystemUser) => void;
  logout: () => void;
  activeRole: NormalizedRole;
  addUser: (userData: Omit<SystemUser, 'id' | 'created_at'>) => SystemUser;
  updateUser: (id: string, userData: Partial<SystemUser>) => void;
  toggleUserStatus: (id: string) => void;
  deleteUser: (id: string) => void;
  paymentAccounts: PaymentAccount[];
  addPaymentAccount: (accountData: Omit<PaymentAccount, 'id'>) => PaymentAccount;
  updatePaymentAccount: (id: string, accountData: Partial<PaymentAccount>) => void;
  togglePaymentStatus: (id: string) => void;
  deletePaymentAccount: (id: string) => void;
  resetSettingsToDefault: () => void;
  // Role & Permissions setup
  roles: RolePermissions[];
  addCustomRole: (newRole: RolePermissions) => void;
  updateRolePermission: (
    roleName: string,
    moduleId: AppModuleId,
    field: 'view' | 'edit',
    value: boolean
  ) => void;
  updateRoleAction: (
    roleName: string,
    actionKey: keyof GranularPermissions,
    value: boolean
  ) => void;
  deleteCustomRole: (roleName: string) => void;
  deleteRole: (roleName: string) => { success: boolean; message?: string };
  saveAllRoles: (newRoles: RolePermissions[]) => void;
  // Permission checks for active user
  hasModuleAccess: (moduleId: AppModuleId, action: 'view' | 'edit') => boolean;
  canUploadImages: boolean;
  canDeleteProducts: boolean;
  canViewHpp: boolean;
  canDeleteOrders: boolean;
  canManageUsers: boolean;
}

export const INITIAL_STORE_SETTINGS: StoreSettings = {
  store_name: 'Grosir Batik Abdurrahman',
  tagline: 'Produsen & Pusat Grosir Batik Solo Berkualitas',
  phone: '+62 812-3456-7890',
  email: 'official@batikabdurrahman.com',
  address: 'Jl. Slamet Riyadi No. 248, Kauman, Pasar Kliwon',
  city: 'Surakarta (Solo), Jawa Tengah',
  postal_code: '57112',
  shipping_policy: 'Pengiriman dilakukan setiap hari Senin-Sabtu. Batas order siap packing pukul 15.00 WIB untuk dikirim hari yang sama.',
  tax_rate_percent: 0,
};

export const INITIAL_ROLES: RolePermissions[] = [
  {
    role_name: 'Admin Utama',
    is_system_role: true,
    description: 'Super Admin - Hak akses penuh ke seluruh menu sistem, pengaturan toko, dan kelola user',
    modules: {
      products: { view: true, edit: true },
      orders: { view: true, edit: true },
      shipping: { view: true, edit: true },
      inbound: { view: true, edit: true },
      customers: { view: true, edit: true },
      analytics: { view: true, edit: true },
      settings: { view: true, edit: true },
    },
    actions: {
      can_upload_images: true,
      can_delete_products: true,
      can_view_hpp: true,
      can_delete_orders: true,
      can_manage_users: true,
    },
  },
  {
    role_name: 'Sales Executive',
    is_system_role: true,
    description: 'Manajemen pesanan customer, pembuatan invoice pesanan, dan follow-up buyer',
    modules: {
      products: { view: true, edit: false },
      orders: { view: true, edit: true },
      shipping: { view: true, edit: false },
      inbound: { view: false, edit: false },
      customers: { view: true, edit: true },
      analytics: { view: false, edit: false },
      settings: { view: false, edit: false },
    },
    actions: {
      can_upload_images: false,
      can_delete_products: false,
      can_view_hpp: false,
      can_delete_orders: false,
      can_manage_users: false,
    },
  },
  {
    role_name: 'Gudang & Logistik',
    is_system_role: true,
    description: 'Penerimaan barang datang, verifikasi masuk stok jual, packing, dan input resi ekspedisi',
    modules: {
      products: { view: true, edit: false },
      orders: { view: true, edit: true },
      shipping: { view: true, edit: true },
      inbound: { view: true, edit: true },
      customers: { view: false, edit: false },
      analytics: { view: false, edit: false },
      settings: { view: false, edit: false },
    },
    actions: {
      can_upload_images: false,
      can_delete_products: false,
      can_view_hpp: false,
      can_delete_orders: false,
      can_manage_users: false,
    },
  },
  {
    role_name: 'Finance',
    is_system_role: true,
    description: 'Verifikasi mutasi pembayaran rekening dan laporan analitik keuangan',
    modules: {
      products: { view: true, edit: false },
      orders: { view: true, edit: true },
      shipping: { view: false, edit: false },
      inbound: { view: false, edit: false },
      customers: { view: true, edit: false },
      analytics: { view: true, edit: true },
      settings: { view: false, edit: false },
    },
    actions: {
      can_upload_images: false,
      can_delete_products: false,
      can_view_hpp: false,
      can_delete_orders: false,
      can_manage_users: false,
    },
  },
  {
    role_name: 'Content Creator',
    is_system_role: false,
    description: 'Melihat katalog produk & upload foto desain batik, tanpa izin hapus dan tanpa akses HPP',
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
      can_upload_images: true, // Bisa upload gambar di menu daftar produk
      can_delete_products: false, // Tidak bisa delete model / motif apapun
      can_view_hpp: false, // Tidak bisa melihat HPP
      can_delete_orders: false,
      can_manage_users: false,
    },
  },
  {
    role_name: 'User Biasa',
    is_system_role: false,
    description: 'User umum terdaftar - hanya memiliki hak akses melihat menu Dashboard',
    modules: {
      products: { view: false, edit: false },
      orders: { view: false, edit: false },
      shipping: { view: false, edit: false },
      inbound: { view: false, edit: false },
      customers: { view: false, edit: false },
      analytics: { view: true, edit: false },
      settings: { view: false, edit: false },
    },
    actions: {
      can_upload_images: false,
      can_delete_products: false,
      can_view_hpp: false,
      can_delete_orders: false,
      can_manage_users: false,
    },
  },
];

const INITIAL_USERS: SystemUser[] = [
  {
    id: 'USR-01',
    name: 'Budi Santoso',
    username: 'budi_admin',
    email: 'budi.santoso@batikabdurrahman.com',
    phone: '0812-8877-6655',
    role: 'Admin Utama',
    password: 'admin123',
    status: 'Aktif',
    created_at: '2026-01-10T08:00:00Z',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
  },
  {
    id: 'USR-02',
    name: 'Rian Pratama',
    username: 'rian_sales',
    email: 'rian.sales@batikabdurrahman.com',
    phone: '0813-9988-7711',
    role: 'Sales Executive',
    password: 'sales123',
    status: 'Aktif',
    created_at: '2026-02-01T09:00:00Z',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
  },
  {
    id: 'USR-03',
    name: 'Gudang Solo (Fajar)',
    username: 'fajar_gudang',
    email: 'gudang.solo@batikabdurrahman.com',
    phone: '0857-1122-3344',
    role: 'Gudang & Logistik',
    password: 'gudang123',
    status: 'Aktif',
    created_at: '2026-02-15T10:30:00Z',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
  },
  {
    id: 'USR-04',
    name: 'Siti Rahmawati',
    username: 'siti_finance',
    email: 'finance@batikabdurrahman.com',
    phone: '0812-4455-6677',
    role: 'Finance',
    password: 'finance123',
    status: 'Aktif',
    created_at: '2026-03-01T08:30:00Z',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
  },
  {
    id: 'USR-05',
    name: 'Dimas Kreatif',
    username: 'dimas_creator',
    email: 'creator@batikabdurrahman.com',
    phone: '0812-9900-1122',
    role: 'Content Creator',
    password: 'creator123',
    status: 'Aktif',
    created_at: '2026-03-10T11:00:00Z',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80',
  },
];

export const INITIAL_PAYMENTS: PaymentAccount[] = [
  {
    id: 'PAY-BCA',
    provider_name: 'BCA (Bank Central Asia)',
    account_type: 'BANK_TRANSFER',
    account_number: '7820-192-831',
    account_holder: 'GROSIR BATIK ABDURRAHMAN',
    branch: 'KCU Slamet Riyadi Solo',
    is_active: true,
    notes: 'Transfer otomatis dicek oleh Finance setiap 15 menit',
  },
  {
    id: 'PAY-MANDIRI',
    provider_name: 'Bank Mandiri',
    account_type: 'BANK_TRANSFER',
    account_number: '138-00-9876543-2',
    account_holder: 'GROSIR BATIK ABDURRAHMAN',
    branch: 'KC Solo Gladag',
    is_active: true,
    notes: 'Prioritas transaksi instan antar bank',
  },
  {
    id: 'PAY-BRI',
    provider_name: 'Bank BRI',
    account_type: 'BANK_TRANSFER',
    account_number: '0098-01-002345-53-8',
    account_holder: 'GROSIR BATIK ABDURRAHMAN',
    branch: 'KC Surakarta Sudirman',
    is_active: true,
    notes: 'Menerima setoran tunai unit BRI pelosok daerah',
  },
  {
    id: 'PAY-QRIS',
    provider_name: 'QRIS Statis & Dinamis',
    account_type: 'QRIS',
    account_number: 'NMID: ID1020304050607',
    account_holder: 'GROSIR BATIK ABDURRAHMAN',
    is_active: true,
    notes: 'Dapat discan via BCA Mobile, GoPay, OVO, Dana, ShopeePay',
  },
  {
    id: 'PAY-TEMPO',
    provider_name: 'Tempo Khusus VIP (Term 14 Hari)',
    account_type: 'TEMPO',
    account_number: 'LIMIT-VIP-ACTIVE',
    account_holder: 'Verifikasi Sales & Finance',
    is_active: true,
    notes: 'Hanya berlaku untuk pelanggan VIP berreputasi baik',
  },
];

const STORAGE_KEYS = {
  SETTINGS: 'nusantara_batik_settings_v1',
  USERS: 'nusantara_batik_users_v1',
  PAYMENTS: 'nusantara_batik_payments_v1',
  ROLES: 'nusantara_batik_roles_v1',
  DELETED_EMAILS: 'nusantara_batik_deleted_user_emails_v1',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_STORE_SETTINGS;
  });

  const [roles, setRoles] = useState<RolePermissions[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ROLES);
      if (saved) {
        const parsed: RolePermissions[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((r) => {
            // Ensure Gudang default syncs products.edit to false
            if (r.role_name === 'Gudang & Logistik' && r.modules?.products?.edit === true) {
              return {
                ...r,
                modules: {
                  ...r.modules,
                  products: { ...r.modules.products, edit: false },
                },
              };
            }
            return r;
          });
          const hasUserBiasa = normalized.some((r) => r.role_name === 'User Biasa');
          if (!hasUserBiasa) {
            const defUserBiasa = INITIAL_ROLES.find((r) => r.role_name === 'User Biasa');
            if (defUserBiasa) return [...normalized, defUserBiasa];
          }
          return normalized;
        }
      }
    } catch {}
    return INITIAL_ROLES;
  });

  const [users, setUsers] = useState<SystemUser[]>(() => {
    try {
      const deletedEmailsRaw = localStorage.getItem(STORAGE_KEYS.DELETED_EMAILS);
      const deletedEmails: string[] = deletedEmailsRaw ? JSON.parse(deletedEmailsRaw) : [];

      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      if (saved) {
        const parsed: SystemUser[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
            .filter((u) => !deletedEmails.includes(u.email.toLowerCase()))
            .map((u) => {
              const initMatch = INITIAL_USERS.find((init) => init.id === u.id || init.email === u.email);
              return {
                ...u,
                password: u.password || initMatch?.password || 'batik123',
              };
            });
        }
      }
      return INITIAL_USERS.filter((u) => !deletedEmails.includes(u.email.toLowerCase()));
    } catch {}
    return INITIAL_USERS;
  });

  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_PAYMENTS;
  });

  const [currentUser, setCurrentUser] = useState<SystemUser>(() => {
    try {
      const savedId = localStorage.getItem('nusantara_batik_current_user_id');
      if (savedId && users.length > 0) {
        const found = users.find((u) => u.id === savedId);
        if (found) return found;
      }
    } catch {}
    return users[0] || INITIAL_USERS[0];
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const auth = localStorage.getItem('nusantara_batik_is_authenticated');
      // Default to false so home page is login screen
      return auth === 'true';
    } catch {}
    return false;
  });

  // Background trigger to seed dummy users to Supabase Auth on initial launch
  useEffect(() => {
    seedDummyUsersToSupabase().catch((err) => {
      console.warn('Initial dummy users seeding notice:', err);
    });
  }, []);

  // Load real user roles, payments, and store settings from Supabase & Subscribe to Realtime Changes
  useEffect(() => {
    let isMounted = true;
    async function loadSettingsFromSupabase() {
      try {
        const [supabaseRoles, supabasePayments, supabaseStore, supabaseProfiles] = await Promise.all([
          fetchSupabaseRoles(),
          fetchSupabasePaymentAccounts(),
          fetchSupabaseStoreSettings(),
          fetchSupabaseProfiles(),
        ]);
        if (!isMounted) return;
        if (supabaseRoles && supabaseRoles.length > 0) {
          setRoles(supabaseRoles);
        }
        if (supabasePayments && supabasePayments.length > 0) {
          setPaymentAccounts(supabasePayments);
        }
        if (supabaseStore && supabaseStore.store_name) {
          setStoreSettings(supabaseStore);
        }
        if (supabaseProfiles && supabaseProfiles.length > 0) {
          setUsers(supabaseProfiles);
        }
      } catch (err) {
        console.warn('Initial Supabase settings fetch fallback:', err);
      }
    }
    loadSettingsFromSupabase();

    // 2-Way Realtime Subscription: Update UI immediately if admin updates settings or profiles in Supabase
    const channel = supabase
      .channel('realtime_settings_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'role_permissions' },
        () => {
          loadSettingsFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payment_accounts' },
        () => {
          loadSettingsFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'store_settings' },
        () => {
          loadSettingsFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          loadSettingsFromSupabase();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  // Protect private pages with supabase.auth.getSession()
  useEffect(() => {
    const isEmailDeleted = (email: string) => {
      try {
        const deletedRaw = localStorage.getItem(STORAGE_KEYS.DELETED_EMAILS);
        const deletedList: string[] = deletedRaw ? JSON.parse(deletedRaw) : [];
        return deletedList.includes(email.toLowerCase());
      } catch {
        return false;
      }
    };

    const verifySession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
          const email = session.user.email || '';
          if (email && isEmailDeleted(email)) {
            // User was deleted by admin or removed from system
            await supabase.auth.signOut();
            setIsAuthenticated(false);
            return;
          }

          const name = session.user.user_metadata?.name || session.user.user_metadata?.full_name || email.split('@')[0];
          const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
          if (matched) {
            setCurrentUser(matched);
          } else {
            const dynamicUser: SystemUser = {
              id: session.user.id || `USR-SB-${Date.now()}`,
              name: name || 'User Biasa',
              email: email,
              username: email.split('@')[0],
              phone: '-',
              role: 'User Biasa', // Default status: User Biasa
              password: 'User123!',
              status: 'Aktif',
              created_at: new Date().toISOString(),
            };
            setUsers((prev) => [...prev, dynamicUser]);
            setCurrentUser(dynamicUser);
          }
          setIsAuthenticated(true);
        } else {
          // If no Supabase session and user was not explicitly demo-authenticated
          const wasDemoAuth = localStorage.getItem('nusantara_batik_is_authenticated');
          if (wasDemoAuth !== 'true') {
            setIsAuthenticated(false);
          }
        }
      } catch (err) {
        console.warn('Session verification notice:', err);
      }
    };

    verifySession();

    // Listen to Supabase auth events
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && session.user) {
        const email = session.user.email || '';
        if (email && isEmailDeleted(email)) {
          supabase.auth.signOut();
          setIsAuthenticated(false);
          return;
        }

        const name = session.user.user_metadata?.name || session.user.user_metadata?.full_name || email.split('@')[0];
        const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (matched) {
          setCurrentUser(matched);
        } else {
          const dynamicUser: SystemUser = {
            id: session.user.id || `USR-SB-${Date.now()}`,
            name: name || 'User Biasa',
            email: email,
            username: email.split('@')[0],
            phone: '-',
            role: 'User Biasa', // Default status: User Biasa
            password: 'User123!',
            status: 'Aktif',
            created_at: new Date().toISOString(),
          };
          setUsers((prev) => [...prev, dynamicUser]);
          setCurrentUser(dynamicUser);
        }
        setIsAuthenticated(true);
      }
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [users]);

  const loginWithSupabaseSession = (session: any, sbUser: any) => {
    if (!session || !sbUser) return;
    const email = sbUser.email || '';
    const name = sbUser.user_metadata?.name || sbUser.user_metadata?.full_name || email.split('@')[0];
    const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (matched) {
      setCurrentUser(matched);
      try {
        localStorage.setItem('nusantara_batik_current_user_id', matched.id);
      } catch {}
    } else {
      const newUser: SystemUser = {
        id: sbUser.id || `USR-SB-${Date.now()}`,
        name: name || 'User Biasa',
        email: email,
        username: email.split('@')[0],
        phone: '-',
        role: 'User Biasa', // Default status: User Biasa
        password: 'User123!',
        status: 'Aktif',
        created_at: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUser(newUser);
      try {
        localStorage.setItem('nusantara_batik_current_user_id', newUser.id);
      } catch {}
    }
    setIsAuthenticated(true);
    try {
      localStorage.setItem('nusantara_batik_is_authenticated', 'true');
    } catch {}
  };

  const login = (credential: { identifier?: string; email?: string; username?: string; password?: string }): { success: boolean; message?: string } => {
    const term = (credential.identifier || credential.email || credential.username || '').trim().toLowerCase();
    if (!term) {
      return { success: false, message: 'Email atau username tidak boleh kosong.' };
    }

    const matchedUser = users.find((u) => {
      const matchEmail = (u.email || '').toLowerCase() === term;
      const matchUsername = (u.username || '').toLowerCase() === term;
      const matchName = (u.name || '').toLowerCase() === term;
      return matchEmail || matchUsername || matchName;
    });

    if (!matchedUser) {
      return {
        success: false,
        message: 'Pengguna tidak ditemukan. Periksa email atau username Anda, atau pilih salah satu akun dari daftar di bawah.',
      };
    }

    if (matchedUser.status === 'Nonaktif') {
      return {
        success: false,
        message: 'Akun ini berstatus Nonaktif. Hubungi Admin Utama untuk aktivasi kembali.',
      };
    }

    // If password was provided and user has a password set, verify match
    if (credential.password && matchedUser.password && credential.password !== matchedUser.password) {
      return {
        success: false,
        message: 'Password salah. Periksa kembali password atau gunakan akun demo terdaftar.',
      };
    }

    setCurrentUser(matchedUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('nusantara_batik_current_user_id', matchedUser.id);
      localStorage.setItem('nusantara_batik_is_authenticated', 'true');
    } catch {}

    return { success: true };
  };

  const autoLoginUser = (user: SystemUser) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('nusantara_batik_current_user_id', user.id);
      localStorage.setItem('nusantara_batik_is_authenticated', 'true');
    } catch {}
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    setIsAuthenticated(false);
    try {
      localStorage.setItem('nusantara_batik_is_authenticated', 'false');
    } catch {}
  };

  const activeRole: NormalizedRole = (() => {
    if (!currentUser) return 'Super Admin';
    if (currentUser.role === 'Admin Utama' || currentUser.role === 'Super Admin') return 'Super Admin';
    if (currentUser.role === 'Sales Executive' || currentUser.role === 'Sales') return 'Sales';
    if (currentUser.role === 'Gudang & Logistik' || currentUser.role === 'Admin Gudang') return 'Admin Gudang';
    if (currentUser.role === 'Finance') return 'Finance';
    return currentUser.role;
  })();

  const isSuperAdmin = activeRole === 'Super Admin' || currentUser?.role === 'Admin Utama';

  const currentRoleConfig = roles.find((r) => r.role_name === currentUser?.role) ||
    (isSuperAdmin ? roles.find((r) => r.role_name === 'Admin Utama') : undefined);

  // Specific Permission Resolvers
  const hasModuleAccess = (moduleId: AppModuleId, action: 'view' | 'edit'): boolean => {
    if (isSuperAdmin) return true;
    if (!currentRoleConfig?.modules?.[moduleId]) return false;
    return !!currentRoleConfig.modules[moduleId][action];
  };

  const canUploadImages = isSuperAdmin || (hasModuleAccess('products', 'view') && !!currentRoleConfig?.actions?.can_upload_images);
  const canDeleteProducts = isSuperAdmin ? true : (hasModuleAccess('products', 'edit') && !!currentRoleConfig?.actions?.can_delete_products);
  const canViewHpp = isSuperAdmin ? true : !!currentRoleConfig?.actions?.can_view_hpp;
  const canDeleteOrders = isSuperAdmin ? true : (hasModuleAccess('orders', 'edit') && !!currentRoleConfig?.actions?.can_delete_orders);
  const canManageUsers = isSuperAdmin || (hasModuleAccess('settings', 'edit') && !!currentRoleConfig?.actions?.can_manage_users);

  const handleSetCurrentUser = (user: SystemUser) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('nusantara_batik_current_user_id', user.id);
    } catch {}
  };

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(storeSettings));
      localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(roles));
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(paymentAccounts));
    } catch {}
  }, [storeSettings, roles, users, paymentAccounts]);

  const updateStoreSettings = (newSettings: Partial<StoreSettings>) => {
    const updated = { ...storeSettings, ...newSettings };
    setStoreSettings(updated);
    saveSupabaseStoreSettings(updated);
  };

  const addUser = (userData: Omit<SystemUser, 'id' | 'created_at'>) => {
    const nextNum = users.length + 1;
    const newUser: SystemUser = {
      ...userData,
      id: `USR-${String(nextNum).padStart(2, '0')}`,
      created_at: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    return newUser;
  };

  const updateUser = (id: string, userData: Partial<SystemUser>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...userData } : u)));
    if (currentUser.id === id) {
      setCurrentUser((prev) => ({ ...prev, ...userData }));
    }
  };

  const toggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' } : u
      )
    );
  };

  const deleteUser = (id: string) => {
    const userToDelete = users.find((u) => u.id === id);
    if (userToDelete && userToDelete.email) {
      try {
        const deletedEmailsRaw = localStorage.getItem(STORAGE_KEYS.DELETED_EMAILS);
        const deletedEmails: string[] = deletedEmailsRaw ? JSON.parse(deletedEmailsRaw) : [];
        const lowerEmail = userToDelete.email.toLowerCase();
        if (!deletedEmails.includes(lowerEmail)) {
          deletedEmails.push(lowerEmail);
          localStorage.setItem(STORAGE_KEYS.DELETED_EMAILS, JSON.stringify(deletedEmails));
        }
      } catch {}
    }
    const updatedUsers = users.filter((u) => u.id !== id);
    setUsers(updatedUsers);
    try {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
    } catch {}

    // If currently logged in user is deleted, assign to fallback or logout
    if (currentUser.id === id) {
      const fallback = updatedUsers[0] || INITIAL_USERS[0];
      setCurrentUser(fallback);
      try {
        localStorage.setItem('nusantara_batik_current_user_id', fallback.id);
      } catch {}
    }
  };

  const addCustomRole = (newRole: RolePermissions) => {
    setRoles((prev) => {
      const exists = prev.some((r) => r.role_name.toLowerCase() === newRole.role_name.toLowerCase());
      if (exists) {
        return prev.map((r) =>
          r.role_name.toLowerCase() === newRole.role_name.toLowerCase() ? newRole : r
        );
      }
      return [...prev, newRole];
    });
    createSupabaseRole(newRole);
  };

  const updateRolePermission = (
    roleName: string,
    moduleId: AppModuleId,
    field: 'view' | 'edit',
    value: boolean
  ) => {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.role_name === roleName) {
          const mod = r.modules[moduleId] || { view: false, edit: false };
          const updatedMod = { ...mod, [field]: value };
          // If view is unchecked, edit must be false too
          if (field === 'view' && !value) {
            updatedMod.edit = false;
          }
          // If edit is checked, view must be true too
          if (field === 'edit' && value) {
            updatedMod.view = true;
          }
          return {
            ...r,
            modules: {
              ...r.modules,
              [moduleId]: updatedMod,
            },
          };
        }
        return r;
      })
    );
  };

  const updateRoleAction = (
    roleName: string,
    actionKey: keyof GranularPermissions,
    value: boolean
  ) => {
    setRoles((prev) =>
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
  };

  const deleteRole = (roleName: string): { success: boolean; message?: string } => {
    if (roleName === 'Admin Utama') {
      return { success: false, message: 'Role Admin Utama dilindungi sistem dan tidak dapat dihapus.' };
    }
    const updated = roles.filter((r) => r.role_name !== roleName);
    setRoles(updated);
    try {
      localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(updated));
    } catch {}
    deleteSupabaseRole(roleName);

    // Reassign any users who had this deleted role to 'User Biasa'
    setUsers((prev) =>
      prev.map((u) => (u.role === roleName ? { ...u, role: 'User Biasa' } : u))
    );
    if (currentUser?.role === roleName) {
      setCurrentUser((prev) => ({ ...prev, role: 'User Biasa' }));
    }
    return { success: true };
  };

  const deleteCustomRole = (roleName: string) => {
    deleteRole(roleName);
  };

  const saveAllRoles = (newRoles: RolePermissions[]) => {
    setRoles(newRoles);
    try {
      localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(newRoles));
    } catch (err) {
      console.error('Gagal menyimpan role ke localStorage:', err);
    }
    saveAllSupabaseRoles(newRoles);
  };

  const addPaymentAccount = (accountData: Omit<PaymentAccount, 'id'>) => {
    const newAccount: PaymentAccount = {
      ...accountData,
      id: `PAY-${Date.now()}`,
    };
    setPaymentAccounts((prev) => [...prev, newAccount]);
    createSupabasePaymentAccount(newAccount);
    return newAccount;
  };

  const updatePaymentAccount = (id: string, accountData: Partial<PaymentAccount>) => {
    setPaymentAccounts((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, ...accountData } : acc))
    );
    updateSupabasePaymentAccount(id, accountData);
  };

  const togglePaymentStatus = (id: string) => {
    const target = paymentAccounts.find((a) => a.id === id);
    const nextActive = target ? !target.is_active : false;
    setPaymentAccounts((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, is_active: nextActive } : acc))
    );
    updateSupabasePaymentAccount(id, { is_active: nextActive });
  };

  const deletePaymentAccount = (id: string) => {
    setPaymentAccounts((prev) => prev.filter((acc) => acc.id !== id));
    deleteSupabasePaymentAccount(id);
  };

  const resetSettingsToDefault = () => {
    setStoreSettings(INITIAL_STORE_SETTINGS);
    setRoles(INITIAL_ROLES);
    setUsers(INITIAL_USERS);
    setPaymentAccounts(INITIAL_PAYMENTS);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    localStorage.removeItem(STORAGE_KEYS.ROLES);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.PAYMENTS);
  };

  return (
    <SettingsContext.Provider
      value={{
        storeSettings,
        updateStoreSettings,
        users,
        currentUser,
        setCurrentUser: handleSetCurrentUser,
        isAuthenticated,
        login,
        loginWithSupabaseSession,
        autoLoginUser,
        logout,
        activeRole,
        addUser,
        updateUser,
        toggleUserStatus,
        deleteUser,
        paymentAccounts,
        addPaymentAccount,
        updatePaymentAccount,
        togglePaymentStatus,
        deletePaymentAccount,
        resetSettingsToDefault,
        roles,
        addCustomRole,
        updateRolePermission,
        updateRoleAction,
        deleteCustomRole,
        deleteRole,
        saveAllRoles,
        hasModuleAccess,
        canUploadImages,
        canDeleteProducts,
        canViewHpp,
        canDeleteOrders,
        canManageUsers,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettingsStore = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettingsStore must be used within SettingsProvider');
  }
  return context;
};

export const useSettings = useSettingsStore;
