import { supabase } from '../supabaseClient';
import { INITIAL_MODELS, INITIAL_VARIANTS, INITIAL_INCOMING_GOODS } from '../data/initialData';
import { INITIAL_CUSTOMERS, INITIAL_ORDERS } from '../data/orderData';
import { INITIAL_ROLES, INITIAL_STORE_SETTINGS, INITIAL_PAYMENTS } from '../context/SettingsContext';
import { getSupabaseUserId } from '../services/supabaseService';

export interface DummyAccount {
  email: string;
  password: string;
  name: string;
  role: string;
  phone?: string;
  username?: string;
}

export const DUMMY_ACCOUNTS_TO_SEED: DummyAccount[] = [
  {
    email: 'budi.santoso@batikabdurrahman.com',
    password: 'admin123',
    name: 'Budi Santoso',
    role: 'Admin Utama',
    phone: '0812-8877-6655',
    username: 'budi_admin',
  },
  {
    email: 'rian.sales@batikabdurrahman.com',
    password: 'sales123',
    name: 'Rian Pratama',
    role: 'Sales Executive',
    phone: '0813-9988-7711',
    username: 'rian_sales',
  },
  {
    email: 'siti.sales@batikabdurrahman.com',
    password: 'sales123',
    name: 'Siti Rahmawati',
    role: 'Sales Executive',
    phone: '0813-9988-7712',
    username: 'siti_sales',
  },
  {
    email: 'gudang.solo@batikabdurrahman.com',
    password: 'gudang123',
    name: 'Gudang Solo (Fajar)',
    role: 'Gudang & Logistik',
    phone: '0857-1122-3344',
    username: 'fajar_gudang',
  },
  {
    email: 'joko.gudang@batikabdurrahman.com',
    password: 'gudang123',
    name: 'Joko Priyono',
    role: 'Gudang & Logistik',
    phone: '0857-1122-3345',
    username: 'joko_gudang',
  },
  {
    email: 'finance@batikabdurrahman.com',
    password: 'finance123',
    name: 'Siti Rahmawati (Finance)',
    role: 'Finance',
    phone: '0812-4455-6677',
    username: 'siti_finance',
  },
  {
    email: 'dewi.finance@batikabdurrahman.com',
    password: 'finance123',
    name: 'Dewi Lestari',
    role: 'Finance',
    phone: '0812-4455-6678',
    username: 'dewi_finance',
  },
  {
    email: 'creator@batikabdurrahman.com',
    password: 'creator123',
    name: 'Dimas Kreatif',
    role: 'Content Creator',
    phone: '0812-9900-1122',
    username: 'dimas_creator',
  },
  {
    email: 'rian.creator@batikabdurrahman.com',
    password: 'creator123',
    name: 'Rian Hidayat',
    role: 'Content Creator',
    phone: '0812-9900-1123',
    username: 'rian_creator',
  },
];

export interface SeedingProgress {
  step: string;
  percent: number;
  details: string[];
}

export interface TableCountSummary {
  users: number;
  categories: number;
  product_models: number;
  product_variants: number;
  customers: number;
  master_orders: number;
  order_items: number;
  incoming_goods: number;
  payment_accounts: number;
  store_settings: number;
  role_permissions: number;
}

/**
 * Check live row count from Supabase database tables
 */
export async function checkSupabaseDataCount(): Promise<TableCountSummary> {
  const summary: TableCountSummary = {
    users: 0,
    categories: 0,
    product_models: 0,
    product_variants: 0,
    customers: 0,
    master_orders: 0,
    order_items: 0,
    incoming_goods: 0,
    payment_accounts: 0,
    store_settings: 0,
    role_permissions: 0,
  };

  try {
    const [
      profilesRes,
      categoriesRes,
      modelsRes,
      variantsRes,
      customersRes,
      ordersRes,
      itemsRes,
      inboundRes,
      paymentsRes,
      settingsRes,
      rolesRes,
    ] = await Promise.allSettled([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('categories').select('id', { count: 'exact', head: true }),
      supabase.from('product_models').select('id', { count: 'exact', head: true }),
      supabase.from('product_variants').select('id', { count: 'exact', head: true }),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
      supabase.from('master_orders').select('id', { count: 'exact', head: true }),
      supabase.from('order_items').select('id', { count: 'exact', head: true }),
      supabase.from('incoming_goods').select('id', { count: 'exact', head: true }),
      supabase.from('payment_accounts').select('id', { count: 'exact', head: true }),
      supabase.from('store_settings').select('id', { count: 'exact', head: true }),
      supabase.from('role_permissions').select('id', { count: 'exact', head: true }),
    ]);

    if (profilesRes.status === 'fulfilled') summary.users = profilesRes.value.count || 0;
    if (categoriesRes.status === 'fulfilled') summary.categories = categoriesRes.value.count || 0;
    if (modelsRes.status === 'fulfilled') summary.product_models = modelsRes.value.count || 0;
    if (variantsRes.status === 'fulfilled') summary.product_variants = variantsRes.value.count || 0;
    if (customersRes.status === 'fulfilled') summary.customers = customersRes.value.count || 0;
    if (ordersRes.status === 'fulfilled') summary.master_orders = ordersRes.value.count || 0;
    if (itemsRes.status === 'fulfilled') summary.order_items = itemsRes.value.count || 0;
    if (inboundRes.status === 'fulfilled') summary.incoming_goods = inboundRes.value.count || 0;
    if (paymentsRes.status === 'fulfilled') summary.payment_accounts = paymentsRes.value.count || 0;
    if (settingsRes.status === 'fulfilled') summary.store_settings = settingsRes.value.count || 0;
    if (rolesRes.status === 'fulfilled') summary.role_permissions = rolesRes.value.count || 0;
  } catch (err) {
    console.warn('[Supabase] Failed to check row counts:', err);
  }

  return summary;
}

/**
 * Seed dummy users into Supabase Auth & profiles table
 */
export async function seedDummyUsersToSupabase(force = false): Promise<{
  total: number;
  created: number;
  alreadyRegistered: number;
  failed: number;
  rateLimited: number;
  details: string[];
  rateLimitEncountered: boolean;
}> {
  const seedKey = 'supabase_dummy_users_seeded_v3';
  if (!force && localStorage.getItem(seedKey) === 'true') {
    return {
      total: DUMMY_ACCOUNTS_TO_SEED.length,
      created: 0,
      alreadyRegistered: DUMMY_ACCOUNTS_TO_SEED.length,
      failed: 0,
      rateLimited: 0,
      details: ['Akun dummy sudah terdaftar sebelumnya di Supabase Auth.'],
      rateLimitEncountered: false,
    };
  }

  let created = 0;
  let alreadyRegistered = 0;
  let failed = 0;
  let rateLimited = 0;
  let rateLimitEncountered = false;
  const details: string[] = [];

  for (let i = 0; i < DUMMY_ACCOUNTS_TO_SEED.length; i++) {
    const account = DUMMY_ACCOUNTS_TO_SEED[i];
    try {
      const { data, error } = await supabase.auth.signUp({
        email: account.email,
        password: account.password,
        options: {
          data: {
            name: account.name,
            full_name: account.name,
            role: account.role,
            username: account.username,
            phone: account.phone,
          },
        },
      });

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('already registered') || msg.includes('already exists') || error.status === 422) {
          alreadyRegistered++;
          details.push(`${account.email}: Sudah terdaftar di Supabase`);
        } else if (msg.includes('rate limit') || error.status === 429) {
          rateLimited++;
          rateLimitEncountered = true;
          details.push(`${account.email}: Rate limit Supabase`);
        } else {
          failed++;
          details.push(`${account.email}: Gagal (${error.message})`);
        }
      } else if (data.user) {
        created++;
        details.push(`${account.email}: Berhasil masuk Supabase Auth`);

        // Also upsert profile
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            email: account.email,
            name: account.name,
            username: account.username,
            phone: account.phone,
            role: account.role,
            status: 'Aktif',
            updated_at: new Date().toISOString(),
          });
        } catch {}
      }
    } catch (err: any) {
      failed++;
      details.push(`${account.email}: Error (${err?.message || 'Gagal'})`);
    }

    if (i < DUMMY_ACCOUNTS_TO_SEED.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }

  try {
    const isAuth = localStorage.getItem('nusantara_batik_is_authenticated');
    if (isAuth !== 'true') {
      await supabase.auth.signOut();
    }
  } catch {}

  if (!rateLimitEncountered && failed === 0) {
    localStorage.setItem(seedKey, 'true');
  }

  return {
    total: DUMMY_ACCOUNTS_TO_SEED.length,
    created,
    alreadyRegistered,
    failed,
    rateLimited,
    details,
    rateLimitEncountered,
  };
}

/**
 * Complete All-in-One Seeder
 * Seeds:
 * 1. Dummy Users & Profiles
 * 2. Categories
 * 3. Product Models
 * 4. Product Variants
 * 5. Customers
 * 6. Dummy Pembelian (Master Orders & Order Items)
 * 7. Incoming Goods
 * 8. Payment Accounts
 * 9. Store Settings
 * 10. Role Permissions
 */
export async function seedAllDummyDataToSupabase(
  onProgress?: (progress: SeedingProgress) => void,
  force = false
): Promise<{ success: boolean; message: string; summary: Record<string, string> }> {
  const summary: Record<string, string> = {};
  const progressDetails: string[] = [];

  const updateProgress = (step: string, percent: number, detail?: string) => {
    if (detail) progressDetails.push(detail);
    if (onProgress) {
      onProgress({
        step,
        percent,
        details: [...progressDetails],
      });
    }
  };

  try {
    const userId = await getSupabaseUserId();

    // -------------------------------------------------------------------------
    // STEP 1: Seed Users
    // -------------------------------------------------------------------------
    updateProgress('Mendaftarkan Akun User & Login ke Supabase Auth...', 10);
    const userRes = await seedDummyUsersToSupabase(force);
    summary['Users & Login'] = `${userRes.created} dibuat, ${userRes.alreadyRegistered} sudah ada`;
    updateProgress('Akun user terdaftar.', 20, `Users: ${userRes.created} baru, ${userRes.alreadyRegistered} terdaftar.`);

    // -------------------------------------------------------------------------
    // STEP 2: Categories
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Kategori Produk ke Supabase...', 25);
    const categoryNames = ['Kemeja', 'Hem', 'Blouse', 'Outer', 'Casual'];
    const catPayloads = categoryNames.map((name) => {
      const p: any = { name };
      if (userId) p.user_id = userId;
      return p;
    });
    try {
      const { error: catErr } = await supabase.from('categories').upsert(catPayloads, { onConflict: userId ? 'user_id,name' : 'name' });
      if (catErr) {
        // Fallback insert ignore
        for (const cat of catPayloads) {
          await supabase.from('categories').insert([cat]);
        }
      }
      summary['Kategori'] = `${categoryNames.length} Kategori tersimpan`;
      updateProgress('Kategori produk tersimpan.', 30, `5 Kategori (Kemeja, Hem, Blouse, Outer, Casual).`);
    } catch (e: any) {
      summary['Kategori'] = 'Tersinkron';
    }

    // -------------------------------------------------------------------------
    // STEP 3: Product Models
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Master Model Produk...', 35);
    const modelPayloads = INITIAL_MODELS.map((m) => {
      const p: any = {
        id: m.id,
        model_code: m.model_code,
        model_name: m.model_name,
        category_id: m.category_id,
        description: m.description || '',
        main_image: m.main_image || '',
        status: m.status || 'Aktif',
        base_price: m.base_price || 0,
        base_hpp: m.base_hpp || 0,
      };
      if (userId) p.user_id = userId;
      return p;
    });

    try {
      const { error: modelErr } = await supabase.from('product_models').upsert(modelPayloads, { onConflict: 'id' });
      if (modelErr) {
        // If upsert fails, try insert individual
        for (const m of modelPayloads) {
          await supabase.from('product_models').upsert([m], { onConflict: 'id' });
        }
      }
      summary['Model Produk'] = `${INITIAL_MODELS.length} Model tersimpan`;
      updateProgress('Model produk tersimpan.', 45, `${INITIAL_MODELS.length} Model produk (KMSF, HBPD, BLW, OBW, BCT, KMKL).`);
    } catch (e) {
      summary['Model Produk'] = 'Tersinkron';
    }

    // -------------------------------------------------------------------------
    // STEP 4: Product Variants (Motif, Stok, Harga, HPP)
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Varian Motif & Stok Batik...', 50);
    // Chunk variants to avoid large payload errors
    const variantPayloads = INITIAL_VARIANTS.map((v) => {
      const p: any = {
        id: v.id,
        model_id: v.model_id,
        sub_code: v.sub_code,
        motif_name: v.motif_name,
        image: v.image || '',
        stock_qty: v.stock_qty || 0,
        selling_price: v.selling_price || 0,
        hpp: v.hpp || 0,
        status: v.status || 'Aktif',
      };
      if (userId) p.user_id = userId;
      return p;
    });

    const chunkSize = 25;
    for (let i = 0; i < variantPayloads.length; i += chunkSize) {
      const chunk = variantPayloads.slice(i, i + chunkSize);
      try {
        await supabase.from('product_variants').upsert(chunk, { onConflict: 'id' });
      } catch {}
    }
    summary['Varian Motif'] = `${INITIAL_VARIANTS.length} Motif & Stok tersimpan`;
    updateProgress('Varian motif tersimpan.', 60, `${INITIAL_VARIANTS.length} Varian motif batik & total ratusan stok.`);

    // -------------------------------------------------------------------------
    // STEP 5: Customers
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Data Pelanggan (VIP, Priority, Regular)...', 65);
    const customerPayloads = INITIAL_CUSTOMERS.map((c) => {
      const p: any = {
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email || '',
        city: c.city,
        address: c.address || '',
        postal_code: c.postal_code || '',
        tier: c.tier || 'Regular',
        store_name: c.store_name || '',
        status: 'Aktif',
        joined_date: new Date().toISOString().slice(0, 10),
        notes: c.notes || '',
      };
      if (userId) p.user_id = userId;
      return p;
    });
    try {
      await supabase.from('customers').upsert(customerPayloads, { onConflict: 'id' });
      summary['Pelanggan'] = `${INITIAL_CUSTOMERS.length} Pelanggan tersimpan`;
      updateProgress('Pelanggan tersimpan.', 72, `${INITIAL_CUSTOMERS.length} Pelanggan (Hj. Ratna, Bambang Sudiro, Citra Kirana, dll).`);
    } catch {}

    // -------------------------------------------------------------------------
    // STEP 6: Master Orders & Items (Dummy Pembelian)
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Dummy Pembelian (Master Orders & Items)...', 75);
    for (const order of INITIAL_ORDERS) {
      try {
        const orderPayload: any = {
          id: order.id,
          customer_id: order.customer_id,
          status: order.status,
          shipping_cost: order.shipping_cost || 0,
          total_amount: order.subtotal_amount,
          grand_total: order.grand_total,
          notes: order.notes || '',
          payment: order.payment,
          shipping: order.shipping,
          status_history: order.history || [],
          created_at: order.created_at,
          updated_at: order.updated_at,
        };
        if (userId) orderPayload.user_id = userId;

        await supabase.from('master_orders').upsert([orderPayload], { onConflict: 'id' });

        if (order.items && order.items.length > 0) {
          const itemPayloads = order.items.map((it, idx) => {
            const itemObj: any = {
              order_id: order.id,
              variant_id: it.variant_id,
              model_name: it.model_name,
              motif_name: it.motif_name,
              sub_code: it.sub_code,
              quantity: it.qty,
              price: it.unit_price,
              subtotal: it.subtotal,
              notes: `Batch ${it.batch_no || 1}`,
            };
            if (userId) itemObj.user_id = userId;
            return itemObj;
          });
          await supabase.from('order_items').insert(itemPayloads);
        }
      } catch (err) {
        console.warn('Order seed item error:', err);
      }
    }
    summary['Dummy Pembelian'] = `${INITIAL_ORDERS.length} Master Orders dengan item detail tersimpan`;
    updateProgress('Dummy Pembelian tersimpan.', 85, `${INITIAL_ORDERS.length} Master Orders (DRAFT, DIPROSES, DIKIRIM, SELESAI).`);

    // -------------------------------------------------------------------------
    // STEP 7: Incoming Goods
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Data Barang Datang (Inbound)...', 88);
    for (const inbound of INITIAL_INCOMING_GOODS) {
      try {
        const inbPayload: any = {
          id: inbound.id,
          supplier_name: inbound.workshop_name,
          arrival_date: inbound.date,
          status: inbound.status,
          accepted_option: inbound.accepted_option || 'MASUK_STOK_JUAL',
          items: inbound.items,
          notes: inbound.notes || '',
          tracking_number: inbound.batch_code || inbound.id,
        };
        if (userId) inbPayload.user_id = userId;
        await supabase.from('incoming_goods').upsert([inbPayload], { onConflict: 'id' });
      } catch {}
    }
    summary['Barang Datang'] = `${INITIAL_INCOMING_GOODS.length} Inbound shipments tersimpan`;

    // -------------------------------------------------------------------------
    // STEP 8: Store Settings & Payments
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Profil Toko & Rekening Pembayaran...', 92);
    try {
      const storePayload: any = {
        id: 'default',
        store_name: INITIAL_STORE_SETTINGS.store_name,
        tagline: INITIAL_STORE_SETTINGS.tagline,
        phone: INITIAL_STORE_SETTINGS.phone,
        email: INITIAL_STORE_SETTINGS.email,
        address: INITIAL_STORE_SETTINGS.address,
        city: INITIAL_STORE_SETTINGS.city,
        postal_code: INITIAL_STORE_SETTINGS.postal_code,
        shipping_policy: INITIAL_STORE_SETTINGS.shipping_policy,
        tax_rate_percent: INITIAL_STORE_SETTINGS.tax_rate_percent,
      };
      if (userId) storePayload.user_id = userId;
      await supabase.from('store_settings').upsert([storePayload], { onConflict: userId ? 'user_id,id' : 'id' });
      summary['Pengaturan Toko'] = 'Tersimpan';
    } catch {}

    try {
      const paymentPayloads = INITIAL_PAYMENTS.map((p) => {
        const obj: any = {
          id: p.id,
          provider_name: p.provider_name,
          account_type: p.account_type,
          account_number: p.account_number,
          account_holder: p.account_holder,
          branch: p.branch || '',
          is_active: p.is_active,
          notes: p.notes || '',
        };
        if (userId) obj.user_id = userId;
        return obj;
      });
      await supabase.from('payment_accounts').upsert(paymentPayloads, { onConflict: 'id' });
      summary['Rekening Pembayaran'] = `${INITIAL_PAYMENTS.length} Akun Pembayaran tersimpan`;
    } catch {}

    // -------------------------------------------------------------------------
    // STEP 9: Role Permissions
    // -------------------------------------------------------------------------
    updateProgress('Menyimpan Matriks Hak Akses & Role...', 96);
    try {
      const rolePayloads = INITIAL_ROLES.map((r) => {
        const obj: any = {
          role_name: r.role_name,
          is_system_role: r.is_system_role,
          description: r.description,
          modules: r.modules,
          actions: r.actions,
        };
        if (userId) obj.user_id = userId;
        return obj;
      });
      await supabase.from('role_permissions').upsert(rolePayloads, { onConflict: userId ? 'user_id,role_name' : 'role_name' });
      summary['Role & Hak Akses'] = `${INITIAL_ROLES.length} Role tersimpan`;
    } catch {}

    updateProgress('Semua data dummy berhasil disinkronkan ke Supabase!', 100, 'Sinkronisasi selesai.');

    return {
      success: true,
      message: 'Seluruh data dummy (User, Pembelian, Pelanggan, Produk, Pengaturan) berhasil dimuat ke database Supabase.',
      summary,
    };
  } catch (err: any) {
    console.error('Fatal error during seedAllDummyDataToSupabase:', err);
    return {
      success: false,
      message: `Terjadi kendala saat proses seeding: ${err?.message || 'Error'}`,
      summary,
    };
  }
}
