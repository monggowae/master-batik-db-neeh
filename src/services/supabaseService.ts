// Supabase Data Service
// Provides real CRUD operations connected to Supabase with automatic fallback
import { supabase } from '../supabaseClient';
import {
  ProductModel,
  ProductVariant,
  Customer,
  MasterOrder,
  MasterOrderItem,
  IncomingGoods,
  RolePermissions,
  PaymentAccount,
  StoreSettings,
  SystemUser,
} from '../types';

/**
 * Helper to get currently authenticated Supabase user ID.
 * Returns null if unauthenticated or session not available.
 */
export async function getSupabaseUserId(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.id) return session.user.id;
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || null;
  } catch (err) {
    console.warn('[Supabase] Auth check failed:', err);
    return null;
  }
}

// ============================================================================
// 1. CATEGORIES CRUD
// ============================================================================

export async function fetchSupabaseCategories(): Promise<string[] | null> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('name')
      .order('name', { ascending: true });

    if (error) {
      console.warn('[Supabase] fetchCategories warning:', error.message);
      return null;
    }
    return data ? data.map((c: any) => c.name) : [];
  } catch (err) {
    console.warn('[Supabase] fetchCategories exception:', err);
    return null;
  }
}

export async function createSupabaseCategory(name: string): Promise<boolean> {
  try {
    const trimmed = name.trim();
    if (!trimmed) return false;
    const userId = await getSupabaseUserId();

    // Check if category already exists in Supabase
    const { data: existing } = await supabase
      .from('categories')
      .select('id, name')
      .ilike('name', trimmed)
      .limit(1);

    if (existing && existing.length > 0) {
      return true; // Already recorded
    }

    const payload: any = { name: trimmed };
    if (userId) payload.user_id = userId;

    const { error } = await supabase.from('categories').insert([payload]);
    if (error) {
      console.warn('[Supabase] createCategory insert warning, trying upsert:', error.message);
      const { error: upsertErr } = await supabase.from('categories').upsert([payload]);
      if (upsertErr) throw upsertErr;
    }
    return true;
  } catch (err) {
    console.warn('[Supabase] createCategory error:', err);
    return false;
  }
}

export async function updateSupabaseCategory(oldName: string, newName: string): Promise<boolean> {
  try {
    const trimmedOld = oldName.trim();
    const trimmedNew = newName.trim();
    if (!trimmedNew) return false;

    const { error } = await supabase
      .from('categories')
      .update({ name: trimmedNew, updated_at: new Date().toISOString() })
      .ilike('name', trimmedOld);

    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateCategory error:', err);
    return false;
  }
}

export async function deleteSupabaseCategory(name: string): Promise<boolean> {
  try {
    const trimmed = name.trim();
    const { error } = await supabase
      .from('categories')
      .delete()
      .ilike('name', trimmed);

    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteCategory error:', err);
    return false;
  }
}

// ============================================================================
// 2. PRODUCT MODELS & VARIANTS CRUD
// ============================================================================

export async function fetchSupabaseProducts(): Promise<{ models: ProductModel[]; variants: ProductVariant[] } | null> {
  try {
    const [modelsRes, variantsRes] = await Promise.all([
      supabase.from('product_models').select('*').order('id', { ascending: true }),
      supabase.from('product_variants').select('*').order('id', { ascending: true }),
    ]);

    if (modelsRes.error || variantsRes.error) {
      console.warn('[Supabase] Products fetch warning:', modelsRes.error || variantsRes.error);
      return null;
    }

    const models: ProductModel[] = (modelsRes.data || []).map((m: any) => ({
      id: Number(m.id),
      model_code: m.model_code,
      model_name: m.model_name,
      category_id: m.category_id,
      description: m.description || '',
      main_image: m.main_image || '',
      status: m.status || 'Aktif',
      base_price: m.base_price ? Number(m.base_price) : undefined,
      base_hpp: m.base_hpp ? Number(m.base_hpp) : undefined,
      created_at: m.created_at || new Date().toISOString(),
      updated_at: m.updated_at || new Date().toISOString(),
    }));

    const variants: ProductVariant[] = (variantsRes.data || []).map((v: any) => ({
      id: Number(v.id),
      model_id: Number(v.model_id),
      sub_code: v.sub_code,
      motif_name: v.motif_name,
      image: v.image || '',
      stock_qty: Number(v.stock_qty || 0),
      selling_price: Number(v.selling_price || 0),
      hpp: v.hpp ? Number(v.hpp) : undefined,
      status: v.status || 'Aktif',
      created_at: v.created_at || new Date().toISOString(),
      updated_at: v.updated_at || new Date().toISOString(),
    }));

    return { models, variants };
  } catch (err) {
    console.warn('[Supabase] fetchSupabaseProducts error:', err);
    return null;
  }
}

export async function createSupabaseModel(modelData: Partial<ProductModel>): Promise<number | null> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      model_code: modelData.model_code?.trim().toUpperCase(),
      model_name: modelData.model_name?.trim(),
      category_id: modelData.category_id,
      description: modelData.description || '',
      main_image: modelData.main_image || '',
      status: modelData.status || 'Aktif',
      base_price: modelData.base_price || 0,
      base_hpp: modelData.base_hpp || 0,
    };
    if (modelData.id) {
      payload.id = Number(modelData.id);
    }
    if (userId) payload.user_id = userId;

    // Try upserting with id so local ID and Supabase table editor ID are identical
    const { data, error } = await supabase
      .from('product_models')
      .upsert([payload], { onConflict: 'id' })
      .select('id')
      .single();

    if (error) {
      console.warn('[Supabase] createModel upsert notice, trying insert without id:', error.message);
      delete payload.id;
      const { data: insertData, error: insertError } = await supabase
        .from('product_models')
        .insert([payload])
        .select('id')
        .single();

      if (insertError) throw insertError;
      return insertData?.id ? Number(insertData.id) : null;
    }

    return data?.id ? Number(data.id) : (modelData.id ? Number(modelData.id) : null);
  } catch (err) {
    console.warn('[Supabase] createModel error:', err);
    return null;
  }
}

export async function updateSupabaseModel(id: number, modelData: Partial<ProductModel>): Promise<boolean> {
  try {
    const payload: any = { ...modelData, updated_at: new Date().toISOString() };
    delete payload.id;
    delete payload.user_id;

    const { error } = await supabase.from('product_models').update(payload).eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateModel error:', err);
    return false;
  }
}

export async function deleteSupabaseModel(id: number): Promise<boolean> {
  try {
    const { error } = await supabase.from('product_models').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteModel error:', err);
    return false;
  }
}

export async function createSupabaseVariant(variantData: Partial<ProductVariant>): Promise<number | null> {
  try {
    const userId = await getSupabaseUserId();
    let targetModelId = Number(variantData.model_id);

    // Verify parent model exists in Supabase so foreign key constraint is satisfied
    const { data: modelCheck } = await supabase
      .from('product_models')
      .select('id, model_code')
      .eq('id', targetModelId)
      .limit(1);

    if (!modelCheck || modelCheck.length === 0) {
      const codePrefix = variantData.sub_code?.split('-')[0]?.toUpperCase();
      if (codePrefix) {
        const { data: foundByCode } = await supabase
          .from('product_models')
          .select('id')
          .eq('model_code', codePrefix)
          .limit(1);

        if (foundByCode && foundByCode.length > 0) {
          targetModelId = Number(foundByCode[0].id);
        }
      }
    }

    const payload: any = {
      model_id: targetModelId,
      sub_code: variantData.sub_code,
      motif_name: variantData.motif_name?.trim(),
      image: variantData.image || '',
      stock_qty: variantData.stock_qty || 0,
      selling_price: variantData.selling_price || 0,
      hpp: variantData.hpp || 0,
      status: variantData.status || 'Aktif',
    };
    if (variantData.id) {
      payload.id = Number(variantData.id);
    }
    if (userId) payload.user_id = userId;

    const { data, error } = await supabase
      .from('product_variants')
      .upsert([payload], { onConflict: 'id' })
      .select('id')
      .single();

    if (error) {
      console.warn('[Supabase] createVariant upsert notice, trying insert without id:', error.message);
      delete payload.id;
      const { data: insertData, error: insertError } = await supabase
        .from('product_variants')
        .insert([payload])
        .select('id')
        .single();

      if (insertError) throw insertError;
      return insertData?.id ? Number(insertData.id) : null;
    }

    return data?.id ? Number(data.id) : (variantData.id ? Number(variantData.id) : null);
  } catch (err) {
    console.warn('[Supabase] createVariant error:', err);
    return null;
  }
}

export async function updateSupabaseVariant(id: number, variantData: Partial<ProductVariant>): Promise<boolean> {
  try {
    const payload: any = { ...variantData, updated_at: new Date().toISOString() };
    delete payload.id;
    delete payload.user_id;

    const { error } = await supabase.from('product_variants').update(payload).eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateVariant error:', err);
    return false;
  }
}

export async function deleteSupabaseVariant(id: number): Promise<boolean> {
  try {
    const { error } = await supabase.from('product_variants').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteVariant error:', err);
    return false;
  }
}

// ============================================================================
// 3. CUSTOMERS CRUD
// ============================================================================

export async function fetchSupabaseCustomers(): Promise<Customer[] | null> {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('id', { ascending: false });

    if (error) {
      console.warn('[Supabase] fetchCustomers warning:', error.message);
      return null;
    }

    return (data || []).map((c: any) => ({
      id: Number(c.id),
      name: c.name,
      phone: c.phone || '',
      email: c.email || '',
      city: c.city || '',
      address: c.address || '',
      postal_code: c.postal_code || '',
      tier: c.tier || 'Regular',
      store_name: c.store_name || '',
      joined_date: c.joined_date || c.join_date || c.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      notes: c.notes || '',
      status: c.status || 'Aktif',
    }));
  } catch (err) {
    console.warn('[Supabase] fetchCustomers exception:', err);
    return null;
  }
}

export async function createSupabaseCustomer(customer: Omit<Customer, 'id'> & { id?: number }): Promise<Customer | null> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      city: customer.city,
      address: customer.address || '',
      postal_code: customer.postal_code || '',
      tier: customer.tier || 'Regular',
      store_name: customer.store_name || '',
      join_date: customer.joined_date || new Date().toISOString().slice(0, 10),
      notes: customer.notes || '',
      status: customer.status || 'Aktif',
    };
    if (customer.id) payload.id = Number(customer.id);
    if (userId) payload.user_id = userId;

    const { data, error } = await supabase.from('customers').insert([payload]).select().single();
    if (error) throw error;

    return {
      id: Number(data.id),
      name: data.name,
      phone: data.phone || '',
      email: data.email || '',
      city: data.city || '',
      address: data.address || '',
      postal_code: data.postal_code || '',
      tier: data.tier || 'Regular',
      store_name: data.store_name || '',
      joined_date: data.joined_date || data.join_date || data.created_at?.slice(0, 10),
      notes: data.notes || '',
      status: data.status || 'Aktif',
    };
  } catch (err) {
    console.warn('[Supabase] createCustomer error:', err);
    return null;
  }
}

export async function updateSupabaseCustomer(id: number, customer: Partial<Customer>): Promise<boolean> {
  try {
    const payload: any = { ...customer, updated_at: new Date().toISOString() };
    delete payload.id;
    if (customer.joined_date) {
      payload.join_date = customer.joined_date;
      delete payload.joined_date;
    }

    const { error } = await supabase.from('customers').update(payload).eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateCustomer error:', err);
    return false;
  }
}

export async function deleteSupabaseCustomer(id: number): Promise<boolean> {
  try {
    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteCustomer error:', err);
    return false;
  }
}

// ============================================================================
// 4. ORDERS & ORDER ITEMS CRUD
// ============================================================================

export async function fetchSupabaseOrders(): Promise<MasterOrder[] | null> {
  try {
    const [ordersRes, itemsRes] = await Promise.all([
      supabase.from('master_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('order_items').select('*'),
    ]);

    if (ordersRes.error) {
      console.warn('[Supabase] Orders fetch warning:', ordersRes.error.message);
      return null;
    }

    const rawOrders = ordersRes.data || [];
    const rawItems = itemsRes.data || [];

    const itemsByOrderId: Record<string, MasterOrderItem[]> = {};
    rawItems.forEach((item: any, idx: number) => {
      const ordId = item.order_id;
      if (!itemsByOrderId[ordId]) itemsByOrderId[ordId] = [];
      const qty = Number(item.quantity || item.qty || 1);
      const unitPrice = Number(item.price || item.unit_price || 0);
      itemsByOrderId[ordId].push({
        id: item.id?.toString() || `ITEM-${ordId}-${idx + 1}`,
        variant_id: Number(item.variant_id || 0),
        sub_code: item.sub_code || '',
        motif_name: item.motif_name || '',
        model_name: item.model_name || '',
        image: item.image || '',
        unit_price: unitPrice,
        qty: qty,
        subtotal: Number(item.subtotal || qty * unitPrice),
        added_at: item.added_at || new Date().toISOString(),
        added_by: item.added_by || 'Sales Executive',
        batch_no: Number(item.batch_no || 1),
      });
    });

    const orders: MasterOrder[] = rawOrders.map((o: any) => {
      const items = itemsByOrderId[o.id] || [];
      const totalQty = items.reduce((sum, it) => sum + it.qty, 0);
      const subtotal = items.reduce((sum, it) => sum + it.subtotal, 0);

      return {
        id: o.id,
        customer_id: Number(o.customer_id),
        customer_snapshot: o.customer_snapshot || {
          id: Number(o.customer_id),
          name: o.shipping?.recipient_name || 'Pelanggan',
          phone: o.shipping?.recipient_phone || '',
          email: '',
          tier: 'Regular',
          city: o.shipping?.city || '',
          address: o.shipping?.shipping_address || o.shipping?.address || '',
          postal_code: o.shipping?.postal_code || '',
        },
        items,
        total_qty: totalQty,
        subtotal_amount: subtotal || Number(o.total_amount || 0),
        discount_amount: Number(o.discount_amount || 0),
        shipping_cost: Number(o.shipping_cost || 0),
        grand_total: Number(o.grand_total || 0),
        status: o.status,
        created_at: o.created_at,
        updated_at: o.updated_at,
        created_by: o.created_by || 'Sales Executive',
        notes: o.notes || '',
        shipping: o.shipping || {
          recipient_name: '',
          recipient_phone: '',
          shipping_address: '',
          city: '',
          postal_code: '',
          courier_name: 'JNE Reguler',
          estimated_weight_grams: totalQty * 250,
          shipping_cost: Number(o.shipping_cost || 0),
          shipping_status: 'MENUNGGU_PACKING',
        },
        payment: o.payment || {
          payment_method: 'Transfer BCA',
          payment_status: 'UNPAID',
          amount: Number(o.grand_total || 0),
          payment_deadline: new Date(Date.now() + 86400000).toISOString(),
        },
        history: o.status_history || o.history || [],
      };
    });

    return orders;
  } catch (err) {
    console.warn('[Supabase] fetchSupabaseOrders error:', err);
    return null;
  }
}

export async function createSupabaseOrder(order: MasterOrder): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const orderPayload: any = {
      id: order.id,
      customer_id: order.customer_id,
      status: order.status,
      shipping_cost: order.shipping_cost,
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

    const { error: orderError } = await supabase.from('master_orders').insert([orderPayload]);
    if (orderError) throw orderError;

    if (order.items && order.items.length > 0) {
      await syncSupabaseOrderItems(order.id, order.items);
    }

    return true;
  } catch (err) {
    console.warn('[Supabase] createOrder error:', err);
    return false;
  }
}

/**
 * Synchronize order items in Supabase order_items table
 */
export async function syncSupabaseOrderItems(orderId: string, items: MasterOrderItem[]): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    // Delete existing items for this order
    await supabase.from('order_items').delete().eq('order_id', orderId);

    if (items && items.length > 0) {
      const itemsPayload = items.map((item) => {
        const itemObj: any = {
          order_id: orderId,
          variant_id: item.variant_id,
          model_name: item.model_name,
          motif_name: item.motif_name,
          sub_code: item.sub_code,
          quantity: item.qty,
          price: item.unit_price,
          subtotal: item.subtotal,
          image: item.image,
        };
        if (userId) itemObj.user_id = userId;
        return itemObj;
      });

      const { error: itemsError } = await supabase.from('order_items').insert(itemsPayload);
      if (itemsError) {
        console.warn('[Supabase] syncSupabaseOrderItems warning:', itemsError.message);
        return false;
      }
    }
    return true;
  } catch (err) {
    console.warn('[Supabase] syncSupabaseOrderItems error:', err);
    return false;
  }
}

export async function updateSupabaseOrder(id: string, updates: any): Promise<boolean> {
  try {
    const payload: any = { ...updates, updated_at: new Date().toISOString() };
    delete payload.id;
    delete payload.items;

    const { error } = await supabase.from('master_orders').update(payload).eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateOrder error:', err);
    return false;
  }
}

export async function deleteSupabaseOrder(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('master_orders').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteOrder error:', err);
    return false;
  }
}

// ============================================================================
// 5. INCOMING GOODS (BARANG DATANG) CRUD
// ============================================================================

export async function fetchSupabaseIncomingGoods(): Promise<IncomingGoods[] | null> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('incoming_goods').select('*').order('created_at', { ascending: false });
    if (userId) query = query.eq('user_id', userId);

    const { data, error } = await query;
    if (error) {
      console.warn('[Supabase] fetchIncomingGoods warning:', error.message);
      return null;
    }

    return (data || []).map((g: any) => ({
      id: g.id,
      date: g.arrival_date || g.date || g.created_at?.slice(0, 10),
      batch_code: g.batch_code || `BATCH-${g.id}`,
      workshop_name: g.supplier_name || g.workshop_name || 'Mitra Workshop',
      received_by: g.received_by || 'Admin Gudang',
      status: g.status,
      accepted_option: g.accepted_option,
      items: g.items || [],
      total_qty: Number(g.total_qty || (g.items || []).reduce((sum: number, it: any) => sum + (it.qty_received || 0), 0)),
      notes: g.notes || '',
      created_at: g.created_at,
    }));
  } catch (err) {
    console.warn('[Supabase] fetchIncomingGoods error:', err);
    return null;
  }
}

export async function createSupabaseIncomingGood(shipment: IncomingGoods): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      id: shipment.id,
      supplier_name: shipment.workshop_name,
      arrival_date: shipment.date,
      status: shipment.status,
      accepted_option: shipment.accepted_option,
      items: shipment.items,
      notes: shipment.notes || '',
    };
    if (userId) payload.user_id = userId;

    const { error } = await supabase.from('incoming_goods').insert([payload]);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] createIncomingGood error:', err);
    return false;
  }
}

export async function updateSupabaseIncomingGood(id: string, updates: Partial<IncomingGoods>): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = { ...updates, updated_at: new Date().toISOString() };
    delete payload.id;

    let query = supabase.from('incoming_goods').update(payload).eq('id', id);
    if (userId) query = query.eq('user_id', userId);

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateIncomingGood error:', err);
    return false;
  }
}

export async function deleteSupabaseIncomingGood(id: string): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('incoming_goods').delete().eq('id', id);
    if (userId) query = query.eq('user_id', userId);

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteIncomingGood error:', err);
    return false;
  }
}

export const createSupabaseIncomingGoods = createSupabaseIncomingGood;
export const updateSupabaseIncomingGoods = updateSupabaseIncomingGood;
export const deleteSupabaseIncomingGoods = deleteSupabaseIncomingGood;

// ============================================================================
// 6. ROLE PERMISSIONS CRUD
// ============================================================================

export async function fetchSupabaseRoles(): Promise<RolePermissions[] | null> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('role_permissions').select('*').order('id', { ascending: true });
    if (userId) {
      query = query.eq('user_id', userId);
    }
    const { data, error } = await query;
    if (error) {
      console.warn('[Supabase] fetchRoles warning:', error.message);
      return null;
    }
    if (!data || data.length === 0) return null;

    return data.map((r: any) => ({
      role_name: r.role_name,
      is_system_role: !!r.is_system_role,
      description: r.description || '',
      modules: r.modules || {},
      actions: r.actions || {},
    }));
  } catch (err) {
    console.warn('[Supabase] fetchRoles error:', err);
    return null;
  }
}

export async function saveAllSupabaseRoles(roles: RolePermissions[]): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    if (!userId) return false;

    const payloads = roles.map((r) => ({
      user_id: userId,
      role_name: r.role_name,
      is_system_role: !!r.is_system_role,
      description: r.description || '',
      modules: r.modules,
      actions: r.actions,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase.from('role_permissions').upsert(payloads, {
      onConflict: 'user_id,role_name',
    });
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] saveAllRoles error:', err);
    return false;
  }
}

export async function createSupabaseRole(role: RolePermissions): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      role_name: role.role_name,
      is_system_role: !!role.is_system_role,
      description: role.description || '',
      modules: role.modules,
      actions: role.actions,
    };
    if (userId) payload.user_id = userId;

    const { error } = await supabase.from('role_permissions').insert([payload]);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] createRole error:', err);
    return false;
  }
}

export async function updateSupabaseRole(roleName: string, role: Partial<RolePermissions>): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      ...role,
      updated_at: new Date().toISOString(),
    };

    let query = supabase.from('role_permissions').update(payload).eq('role_name', roleName);
    if (userId) query = query.eq('user_id', userId);

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateRole error:', err);
    return false;
  }
}

export async function deleteSupabaseRole(roleName: string): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('role_permissions').delete().eq('role_name', roleName);
    if (userId) query = query.eq('user_id', userId);

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deleteRole error:', err);
    return false;
  }
}

// ============================================================================
// 7. PAYMENT ACCOUNTS CRUD
// ============================================================================

export async function fetchSupabasePaymentAccounts(): Promise<PaymentAccount[] | null> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('payment_accounts').select('*').order('created_at', { ascending: true });
    if (userId) {
      query = query.eq('user_id', userId);
    }
    const { data, error } = await query;
    if (error) {
      console.warn('[Supabase] fetchPaymentAccounts warning:', error.message);
      return null;
    }
    if (!data || data.length === 0) return null;

    return data.map((p: any) => ({
      id: p.id,
      provider_name: p.provider_name,
      account_type: p.account_type || 'BANK_TRANSFER',
      account_number: p.account_number,
      account_holder: p.account_holder,
      branch: p.branch || '',
      is_active: p.is_active ?? true,
      notes: p.notes || '',
    }));
  } catch (err) {
    console.warn('[Supabase] fetchPaymentAccounts error:', err);
    return null;
  }
}

export async function createSupabasePaymentAccount(acc: PaymentAccount): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      id: acc.id,
      provider_name: acc.provider_name,
      account_type: acc.account_type,
      account_number: acc.account_number,
      account_holder: acc.account_holder,
      branch: acc.branch || '',
      is_active: acc.is_active,
      notes: acc.notes || '',
    };
    if (userId) payload.user_id = userId;

    const { error } = await supabase.from('payment_accounts').insert([payload]);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] createPaymentAccount error:', err);
    return false;
  }
}

export async function updateSupabasePaymentAccount(id: string, updates: Partial<PaymentAccount>): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      ...updates,
      updated_at: new Date().toISOString(),
    };
    delete payload.id;

    let query = supabase.from('payment_accounts').update(payload).eq('id', id);
    if (userId) query = query.eq('user_id', userId);

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updatePaymentAccount error:', err);
    return false;
  }
}

export async function deleteSupabasePaymentAccount(id: string): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('payment_accounts').delete().eq('id', id);
    if (userId) query = query.eq('user_id', userId);

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] deletePaymentAccount error:', err);
    return false;
  }
}

// ============================================================================
// 8. STORE SETTINGS CRUD
// ============================================================================

export async function fetchSupabaseStoreSettings(): Promise<StoreSettings | null> {
  try {
    const userId = await getSupabaseUserId();
    let query = supabase.from('store_settings').select('*').limit(1);
    if (userId) {
      query = query.eq('user_id', userId);
    }
    const { data, error } = await query;
    if (error) {
      console.warn('[Supabase] fetchStoreSettings warning:', error.message);
      return null;
    }
    if (!data || data.length === 0) return null;

    const s = data[0];
    return {
      store_name: s.store_name,
      tagline: s.tagline || '',
      phone: s.phone || '',
      email: s.email || '',
      address: s.address || '',
      city: s.city || '',
      postal_code: s.postal_code || '',
      shipping_policy: s.shipping_policy || '',
      tax_rate_percent: Number(s.tax_rate_percent || 0),
    };
  } catch (err) {
    console.warn('[Supabase] fetchStoreSettings error:', err);
    return null;
  }
}

export async function saveSupabaseStoreSettings(settings: StoreSettings): Promise<boolean> {
  try {
    const userId = await getSupabaseUserId();
    const payload: any = {
      id: 'default',
      store_name: settings.store_name,
      tagline: settings.tagline,
      phone: settings.phone,
      email: settings.email,
      address: settings.address,
      city: settings.city,
      postal_code: settings.postal_code,
      shipping_policy: settings.shipping_policy,
      tax_rate_percent: settings.tax_rate_percent,
      updated_at: new Date().toISOString(),
    };
    if (userId) {
      payload.user_id = userId;
    }

    const { error } = await supabase.from('store_settings').upsert([payload], {
      onConflict: 'user_id,id',
    });
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] saveStoreSettings error:', err);
    return false;
  }
}

// ============================================================================
// 9. PROFILES CRUD
// ============================================================================

export async function fetchSupabaseProfiles(): Promise<SystemUser[] | null> {
  try {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: true });
    if (error) {
      console.warn('[Supabase] fetchProfiles warning:', error.message);
      return null;
    }
    if (!data || data.length === 0) return null;

    return data.map((p: any) => ({
      id: p.id,
      name: p.name || p.email.split('@')[0],
      username: p.username || p.email.split('@')[0],
      email: p.email,
      phone: p.phone || '',
      role: p.role || 'User Biasa',
      status: p.status || 'Aktif',
      created_at: p.created_at || new Date().toISOString(),
    }));
  } catch (err) {
    console.warn('[Supabase] fetchProfiles error:', err);
    return null;
  }
}

export async function updateSupabaseProfile(id: string, updates: Partial<SystemUser>): Promise<boolean> {
  try {
    const payload: any = {
      updated_at: new Date().toISOString(),
    };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.username !== undefined) payload.username = updates.username;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.status !== undefined) payload.status = updates.status;

    const { error } = await supabase.from('profiles').update(payload).eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('[Supabase] updateProfile error:', err);
    return false;
  }
}


