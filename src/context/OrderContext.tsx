import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  MasterOrder,
  MasterOrderItem,
  Customer,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingStatus,
  PickingStatus,
  PackingStatus,
  OrderHistoryEntry,
  CustomerTier,
  normalizeOrderStatus,
} from '../types';
import { INITIAL_CUSTOMERS, INITIAL_ORDERS } from '../data/orderData';
import { supabase } from '../supabaseClient';
import { useProductStore } from './ProductContext';
import {
  fetchSupabaseOrders,
  fetchSupabaseCustomers,
  createSupabaseOrder,
  updateSupabaseOrder,
  deleteSupabaseOrder,
  syncSupabaseOrderItems,
  createSupabaseCustomer,
  updateSupabaseCustomer,
  deleteSupabaseCustomer,
} from '../services/supabaseService';
import { deleteFileFromStorage } from '../services/storageService';

interface CreateOrderItemInput {
  variant_id: number;
  qty: number;
}

interface OrderContextType {
  orders: MasterOrder[];
  customers: Customer[];
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  // Query Helpers
  getOrderById: (id: string) => MasterOrder | undefined;
  getCustomerById: (id: number) => Customer | undefined;
  getActiveOrderByCustomerId: (customerId: number) => MasterOrder | undefined;
  // Order Operations
  createMasterOrder: (params: {
    customer_id: number;
    items: CreateOrderItemInput[];
    notes?: string;
    discount_amount?: number;
    shipping_cost?: number;
    courier_name?: string;
    custom_recipient_name?: string;
    custom_recipient_phone?: string;
    custom_shipping_address?: string;
    custom_city?: string;
    custom_postal_code?: string;
    payment_method?: PaymentMethod;
    is_dropship?: boolean;
    dropship_sender_name?: string;
    dropship_sender_phone?: string;
  }) => { success: boolean; error?: string; newOrder?: MasterOrder; activeOrderId?: string };

  addItemToOrder: (
    orderId: string,
    itemsToAdd: CreateOrderItemInput[],
    addedBy?: string
  ) => { success: boolean; error?: string };

  updateOrderItemQty: (
    orderId: string,
    itemId: string,
    newQty: number,
    userName?: string
  ) => { success: boolean; error?: string };

  removeOrderItem: (
    orderId: string,
    itemId: string,
    userName?: string
  ) => { success: boolean; error?: string };

  updateWarehouseFulfillment: (
    orderId: string,
    fulfillment: {
      picking_status?: PickingStatus;
      packing_status?: PackingStatus;
    },
    userName?: string,
    userRole?: string
  ) => { success: boolean; error?: string };

  updateOrderStatus: (
    orderId: string,
    newStatus: OrderStatus,
    notes?: string,
    userName?: string,
    userRole?: string
  ) => { success: boolean; error?: string };

  updateShippingDetails: (
    orderId: string,
    shippingData: {
      courier_name?: string;
      tracking_number?: string;
      shipping_cost?: number;
      shipping_status?: ShippingStatus;
      shipping_notes?: string;
      receipt_image?: string;
      shipping_notes_receipt?: string;
      recipient_name?: string;
      recipient_phone?: string;
      shipping_address?: string;
      city?: string;
      postal_code?: string;
      is_dropship?: boolean;
      dropship_sender_name?: string;
      dropship_sender_phone?: string;
    },
    userName?: string,
    userRole?: string
  ) => { success: boolean; error?: string };

  resetShippingResi: (
    orderId: string,
    userName?: string
  ) => { success: boolean; error?: string };

  recordPayment: (
    orderId: string,
    paymentData: {
      payment_method: PaymentMethod;
      payment_reference?: string;
      payment_proof_image?: string;
      amount: number;
      isVerified?: boolean;
    },
    userName?: string,
    userRole?: string
  ) => { success: boolean; error?: string };

  cancelOrder: (
    orderId: string,
    reason: string,
    userName?: string,
    userRole?: string
  ) => { success: boolean; error?: string };

  deleteOrder: (
    orderId: string,
    restoreStock?: boolean,
    userRole?: string
  ) => { success: boolean; error?: string };

  addCustomer: (customerData: Omit<Customer, 'id'>) => Customer;
  updateCustomer: (id: number, data: Partial<Customer>) => void;
  deleteCustomer: (id: number) => void;
  resetToDefaultOrders: () => void;
}

const STORAGE_KEYS = {
  ORDERS: 'nusantara_batik_orders_v1',
  CUSTOMERS: 'nusantara_batik_customers_v1',
};

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { variants, models, updateStockQty } = useProductStore();

  const [orders, setOrders] = useState<MasterOrder[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((o: any) => ({
            ...o,
            shipping: {
              ...(o.shipping || {}),
              courier_name: o.shipping?.courier_name || 'JNE Reguler',
            },
          }));
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_ORDERS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_CUSTOMERS;
  });

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
      localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
    } catch {
      // ignore
    }
  }, [orders, customers]);

  // Load orders and customers from Supabase & Subscribe to Realtime Changes (2-Way Sync)
  useEffect(() => {
    let isMounted = true;
    async function loadDataFromSupabase() {
      try {
        const [ordersData, custData] = await Promise.all([
          fetchSupabaseOrders(),
          fetchSupabaseCustomers(),
        ]);
        if (!isMounted) return;
        if (ordersData && ordersData.length > 0) {
          setOrders(ordersData);
        }
        if (custData && custData.length > 0) {
          setCustomers(custData);
        }
      } catch (err) {
        console.warn('Initial Supabase order/customer fetch fallback:', err);
      }
    }
    loadDataFromSupabase();

    // 2-Way Realtime Subscription: Update UI immediately if admin adds/edits orders or customers in Supabase
    const channel = supabase
      .channel('realtime_orders_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'master_orders' },
        () => {
          loadDataFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'order_items' },
        () => {
          loadDataFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customers' },
        () => {
          loadDataFromSupabase();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const getOrderById = (id: string) => orders.find((o) => o.id === id);
  const getCustomerById = (id: number) => customers.find((c) => c.id === id);

  // Check if customer has an active order (DRAFT, SIAP_PROSES, MENUNGGU_PAYMENT)
  const getActiveOrderByCustomerId = (customerId: number) => {
    const activeStatuses: OrderStatus[] = ['DRAFT', 'SIAP_PROSES', 'MENUNGGU_PAYMENT'];
    return orders.find(
      (o) => o.customer_id === customerId && activeStatuses.includes(o.status)
    );
  };

  // Generate Next Order ID e.g. MO-2026-0046
  const getNextOrderId = () => {
    const numbers = orders.map((o) => {
      const parts = o.id.split('-');
      const num = parseInt(parts[2], 10);
      return isNaN(num) ? 0 : num;
    });
    const max = numbers.length > 0 ? Math.max(...numbers) : 45;
    const next = max + 1;
    return `MO-2026-${String(next).padStart(4, '0')}`;
  };

  // CREATE MASTER ORDER
  const createMasterOrder = ({
    customer_id,
    items,
    notes = '',
    discount_amount = 0,
    shipping_cost = 0,
    courier_name = 'JNE Reguler',
    custom_recipient_name,
    custom_recipient_phone,
    custom_shipping_address,
    custom_city,
    custom_postal_code,
    payment_method = 'Transfer BCA',
    is_dropship = false,
    dropship_sender_name,
    dropship_sender_phone,
  }: {
    customer_id: number;
    items: CreateOrderItemInput[];
    notes?: string;
    discount_amount?: number;
    shipping_cost?: number;
    courier_name?: string;
    custom_recipient_name?: string;
    custom_recipient_phone?: string;
    custom_shipping_address?: string;
    custom_city?: string;
    custom_postal_code?: string;
    payment_method?: PaymentMethod;
    is_dropship?: boolean;
    dropship_sender_name?: string;
    dropship_sender_phone?: string;
  }) => {
    const customer = getCustomerById(customer_id);
    if (!customer) {
      return { success: false, error: 'Customer tidak valid atau tidak ditemukan.' };
    }

    // BUSINESS RULE: Satu Customer PRIORITY / VIP hanya boleh memiliki SATU Master Order aktif
    if (customer.tier === 'VIP' || customer.tier === 'Priority') {
      const activeOrder = getActiveOrderByCustomerId(customer_id);
      if (activeOrder) {
        return {
          success: false,
          error: `Customer ${customer.tier} "${customer.name}" sudah memiliki 1 Master Order aktif (${activeOrder.id}) berstatus ${activeOrder.status}. Silakan tambahkan item ke order yang sedang aktif tersebut.`,
          activeOrderId: activeOrder.id,
        };
      }
    }

    if (!items || items.length === 0) {
      return { success: false, error: 'Wajib memilih minimal 1 motif batik untuk membuat order.' };
    }

    // Validate stock and prepare items
    const preparedItems: MasterOrderItem[] = [];
    const stockImpactLogs: string[] = [];
    const now = new Date().toISOString();
    const orderId = getNextOrderId();

    for (let i = 0; i < items.length; i++) {
      const input = items[i];
      if (input.qty <= 0) continue;

      const variant = variants.find((v) => v.id === input.variant_id);
      if (!variant) {
        return { success: false, error: `Motif dengan ID ${input.variant_id} tidak ditemukan.` };
      }

      // Check available stock
      if (variant.stock_qty < input.qty) {
        return {
          success: false,
          error: `Stok motif ${variant.sub_code} (${variant.motif_name}) tidak mencukupi! Tersedia: ${variant.stock_qty} pcs, Diminta: ${input.qty} pcs.`,
        };
      }

      const parentModel = models.find((m) => m.id === variant.model_id);
      const modelName = parentModel ? parentModel.model_name : 'Batik Nusantara';

      preparedItems.push({
        id: `ITEM-${orderId.replace('MO-2026-', '')}-${String(i + 1).padStart(2, '0')}`,
        variant_id: variant.id,
        sub_code: variant.sub_code,
        motif_name: variant.motif_name,
        model_name: modelName,
        image: variant.image,
        unit_price: variant.selling_price,
        qty: input.qty,
        subtotal: variant.selling_price * input.qty,
        added_at: now,
        added_by: 'Sales Executive',
        batch_no: 1,
      });

      // BUSINESS RULE: STOK LANGSUNG BERKURANG SAAT DRAFT DIBUAT
      const newStock = Math.max(0, variant.stock_qty - input.qty);
      updateStockQty(variant.id, newStock);
      stockImpactLogs.push(`${variant.sub_code} (-${input.qty} pcs, sisa: ${newStock})`);
    }

    if (preparedItems.length === 0) {
      return { success: false, error: 'Jumlah item valid tidak boleh 0.' };
    }

    const totalQty = preparedItems.reduce((sum, item) => sum + item.qty, 0);
    const subtotalAmount = preparedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const grandTotal = Math.max(0, subtotalAmount - discount_amount + shipping_cost);

    // Set 24h deadline by default, or 48h for VIP
    const deadlineDate = new Date();
    deadlineDate.setHours(deadlineDate.getHours() + (customer.tier === 'VIP' ? 48 : 24));

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-01`,
      timestamp: now,
      user_name: 'Sales Executive',
      user_role: 'Sales',
      action_type: 'DRAFT_CREATED',
      description: `Master Order DRAFT baru dibuat untuk customer ${customer.tier}: ${customer.name}.`,
      stock_impact: `Stok siap jual langsung terpotong: ${stockImpactLogs.join(', ')}`,
    };

    const newOrder: MasterOrder = {
      id: orderId,
      customer_id,
      customer_snapshot: customer,
      items: preparedItems,
      total_qty: totalQty,
      subtotal_amount: subtotalAmount,
      discount_amount,
      shipping_cost,
      grand_total: grandTotal,
      status: 'DRAFT',
      created_at: now,
      updated_at: now,
      created_by: 'Sales Executive',
      notes,
      shipping: {
        recipient_name: custom_recipient_name || customer.name,
        recipient_phone: custom_recipient_phone || customer.phone,
        shipping_address: custom_shipping_address || customer.address,
        city: custom_city || customer.city,
        postal_code: custom_postal_code || customer.postal_code,
        shipping_notes: '',
        courier_name: courier_name || 'JNE Reguler',
        estimated_weight_grams: totalQty * 250,
        shipping_cost,
        shipping_status: 'MENUNGGU_PACKING',
        is_dropship: is_dropship || false,
        dropship_sender_name: is_dropship ? dropship_sender_name : undefined,
        dropship_sender_phone: is_dropship ? dropship_sender_phone : undefined,
      },
      payment: {
        payment_method,
        payment_status: 'UNPAID',
        amount: grandTotal,
        payment_deadline: deadlineDate.toISOString(),
      },
      history: [historyEntry],
    };

    setOrders((prev) => [newOrder, ...prev]);

    // Persist to Supabase
    createSupabaseOrder(newOrder);

    return { success: true, newOrder };
  };

  // ADD ITEMS TO EXISTING ACTIVE MASTER ORDER (Especially for VIP/Priority)
  const addItemToOrder = (
    orderId: string,
    itemsToAdd: CreateOrderItemInput[],
    addedBy = 'Sales Executive'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Master Order tidak ditemukan.' };

    if (order.status !== 'DRAFT' && order.status !== 'SIAP_PROSES') {
      return {
        success: false,
        error: `Item tidak dapat ditambahkan ke order dengan status "${order.status}". Hanya order DRAFT atau SIAP PROSES yang dapat ditambah item.`,
      };
    }

    const now = new Date().toISOString();
    const stockImpactLogs: string[] = [];
    const newItems: MasterOrderItem[] = [];

    // Determine current max batch number
    const maxBatch = order.items.length > 0 ? Math.max(...order.items.map((i) => i.batch_no || 1)) : 1;
    const nextBatchNo = maxBatch + 1;

    for (let i = 0; i < itemsToAdd.length; i++) {
      const input = itemsToAdd[i];
      if (input.qty <= 0) continue;

      const variant = variants.find((v) => v.id === input.variant_id);
      if (!variant) {
        return { success: false, error: `Motif dengan ID ${input.variant_id} tidak ditemukan.` };
      }

      if (variant.stock_qty < input.qty) {
        return {
          success: false,
          error: `Stok motif ${variant.sub_code} (${variant.motif_name}) tidak mencukupi! Tersedia: ${variant.stock_qty} pcs, Diminta: ${input.qty} pcs.`,
        };
      }

      const parentModel = models.find((m) => m.id === variant.model_id);
      const modelName = parentModel ? parentModel.model_name : 'Batik Nusantara';

      newItems.push({
        id: `ITEM-${orderId.replace('MO-2026-', '')}-B${nextBatchNo}-${String(i + 1).padStart(2, '0')}`,
        variant_id: variant.id,
        sub_code: variant.sub_code,
        motif_name: variant.motif_name,
        model_name: modelName,
        image: variant.image,
        unit_price: variant.selling_price,
        qty: input.qty,
        subtotal: variant.selling_price * input.qty,
        added_at: now,
        added_by: addedBy,
        batch_no: nextBatchNo,
      });

      // DEDUCT STOCK IMMEDIATELY
      const newStock = Math.max(0, variant.stock_qty - input.qty);
      updateStockQty(variant.id, newStock);
      stockImpactLogs.push(`${variant.sub_code} (-${input.qty} pcs, sisa: ${newStock})`);
    }

    if (newItems.length === 0) {
      return { success: false, error: 'Tidak ada item yang ditambahkan.' };
    }

    const updatedItems = [...order.items, ...newItems];
    const totalQty = updatedItems.reduce((sum, item) => sum + item.qty, 0);
    const subtotalAmount = updatedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const grandTotal = Math.max(0, subtotalAmount - order.discount_amount + order.shipping_cost);

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: addedBy,
      user_role: 'Sales',
      action_type: 'ITEM_ADDED',
      description: `Penambahan item Batch ${nextBatchNo} (${newItems.length} jenis motif, total ${newItems.reduce((s, it) => s + it.qty, 0)} pcs).`,
      stock_impact: `Stok siap jual langsung terpotong: ${stockImpactLogs.join(', ')}`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            items: updatedItems,
            total_qty: totalQty,
            subtotal_amount: subtotalAmount,
            grand_total: grandTotal,
            updated_at: now,
            shipping: {
              ...o.shipping,
              estimated_weight_grams: totalQty * 250,
            },
            payment: {
              ...o.payment,
              amount: grandTotal,
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, {
      total_amount: subtotalAmount,
      grand_total: grandTotal,
      status_history: [historyEntry, ...order.history],
    });
    syncSupabaseOrderItems(orderId, updatedItems);

    return { success: true };
  };

  // EDIT ITEM QUANTITY IN ORDER (DRAFT ONLY)
  const updateOrderItemQty = (
    orderId: string,
    itemId: string,
    newQty: number,
    userName = 'Sales'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const normStatus = normalizeOrderStatus(order.status);
    if (normStatus !== 'DRAFT') {
      return { success: false, error: 'Produk hanya dapat diedit saat status pesanan masih DRAFT.' };
    }

    if (newQty <= 0) {
      return { success: false, error: 'Kuantitas minimal adalah 1 pcs. Gunakan tombol hapus jika ingin membatalkan item.' };
    }

    const item = order.items.find((it) => it.id === itemId);
    if (!item) return { success: false, error: 'Item tidak ditemukan di dalam order.' };

    const variant = variants.find((v) => v.id === item.variant_id);
    const diff = newQty - item.qty; // diff > 0 means need more stock; diff < 0 means return stock

    if (diff > 0) {
      if (!variant || variant.stock_qty < diff) {
        return {
          success: false,
          error: `Stok siap jual motif ${item.motif_name} (${item.sub_code}) tidak mencukupi. Sisa stok tersedia: ${variant?.stock_qty || 0} pcs.`,
        };
      }
      // Deduct more stock
      updateStockQty(item.variant_id, variant.stock_qty - diff);
    } else if (diff < 0) {
      // Restore stock
      if (variant) {
        updateStockQty(item.variant_id, variant.stock_qty + Math.abs(diff));
      }
    }

    const now = new Date().toISOString();
    const updatedItems = order.items.map((it) => {
      if (it.id === itemId) {
        return {
          ...it,
          qty: newQty,
          subtotal: it.unit_price * newQty,
        };
      }
      return it;
    });

    const newTotalQty = updatedItems.reduce((acc, it) => acc + it.qty, 0);
    const newSubtotal = updatedItems.reduce((acc, it) => acc + it.subtotal, 0);
    const newGrandTotal = Math.max(0, newSubtotal - order.discount_amount + order.shipping_cost);

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: 'Sales',
      action_type: 'ITEM_UPDATED',
      description: `Kuantitas ${item.motif_name} (${item.sub_code}) diubah dari ${item.qty} pcs menjadi ${newQty} pcs.`,
      stock_impact:
        diff > 0
          ? `${item.sub_code}: -${diff} pcs (stok siap jual dialokasikan)`
          : `${item.sub_code}: +${Math.abs(diff)} pcs (stok siap jual dipulihkan)`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            items: updatedItems,
            total_qty: newTotalQty,
            subtotal_amount: newSubtotal,
            grand_total: newGrandTotal,
            updated_at: now,
            shipping: {
              ...o.shipping,
              estimated_weight_grams: newTotalQty * 250,
            },
            payment: {
              ...o.payment,
              amount: newGrandTotal,
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, {
      total_amount: newSubtotal,
      grand_total: newGrandTotal,
      status_history: [historyEntry, ...order.history],
    });
    syncSupabaseOrderItems(orderId, updatedItems);

    return { success: true };
  };

  // REMOVE ITEM FROM ORDER (DRAFT ONLY - RESTORES STOCK)
  const removeOrderItem = (
    orderId: string,
    itemId: string,
    userName = 'Sales'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const normStatus = normalizeOrderStatus(order.status);
    if (normStatus !== 'DRAFT') {
      return { success: false, error: 'Produk hanya dapat dihapus saat status pesanan masih DRAFT.' };
    }

    const item = order.items.find((it) => it.id === itemId);
    if (!item) return { success: false, error: 'Item tidak ditemukan di dalam order.' };

    // Restore stock to variant
    const variant = variants.find((v) => v.id === item.variant_id);
    if (variant) {
      updateStockQty(item.variant_id, variant.stock_qty + item.qty);
    }

    const now = new Date().toISOString();
    const updatedItems = order.items.filter((it) => it.id !== itemId);
    const newTotalQty = updatedItems.reduce((acc, it) => acc + it.qty, 0);
    const newSubtotal = updatedItems.reduce((acc, it) => acc + it.subtotal, 0);
    const newGrandTotal = Math.max(0, newSubtotal - order.discount_amount + (newTotalQty > 0 ? order.shipping_cost : 0));

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: 'Sales',
      action_type: 'ITEM_REMOVED',
      description: `Item ${item.motif_name} (${item.sub_code}, ${item.qty} pcs) dihapus dari order.`,
      stock_impact: `${item.sub_code}: +${item.qty} pcs (stok siap jual dikembalikan penuh)`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            items: updatedItems,
            total_qty: newTotalQty,
            subtotal_amount: newSubtotal,
            grand_total: newGrandTotal,
            updated_at: now,
            shipping: {
              ...o.shipping,
              estimated_weight_grams: newTotalQty * 250,
            },
            payment: {
              ...o.payment,
              amount: newGrandTotal,
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, {
      total_amount: newSubtotal,
      grand_total: newGrandTotal,
      status_history: [historyEntry, ...order.history],
    });
    syncSupabaseOrderItems(orderId, updatedItems);

    return { success: true };
  };

  // UPDATE WAREHOUSE FULFILLMENT (Picking & Packing)
  const updateWarehouseFulfillment = (
    orderId: string,
    fulfillment: {
      picking_status?: PickingStatus;
      packing_status?: PackingStatus;
    },
    userName = 'Tim Gudang',
    userRole = 'Admin Gudang'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const isSuperAdmin =
      userRole === 'Super Admin' || userRole === 'Admin Utama' || userRole === 'Admin';
    let targetPicking =
      fulfillment.picking_status !== undefined
        ? fulfillment.picking_status
        : order.shipping.picking_status || 'Menunggu';
    let targetPacking =
      fulfillment.packing_status !== undefined
        ? fulfillment.packing_status
        : order.shipping.packing_status || 'Menunggu';

    // Rule C: Status packing HANYA akan berubah otomatis sesuai status picking, kecuali di set manual oleh Super Admin
    if (fulfillment.packing_status !== undefined && !isSuperAdmin) {
      if (targetPicking !== 'Selesai Picking' && fulfillment.packing_status !== 'Menunggu') {
        return {
          success: false,
          error:
            'Status packing hanya dapat dimulai (Siap / Selesai Packing) jika status picking telah "Selesai Picking", kecuali diubah manual oleh Super Admin.',
        };
      }
    }

    // Rule C Auto-transition: Jika picking - selesai picking, maka di status packing - siap packing
    if (
      fulfillment.picking_status === 'Selesai Picking' &&
      fulfillment.packing_status === undefined &&
      (order.shipping.packing_status === 'Menunggu' || !order.shipping.packing_status)
    ) {
      targetPacking = 'Siap Packing';
    }

    // Rule D: Jika status packing di set ke - selesai packing, maka status pesanan berubah menjadi Siap Kirim
    let newOrderStatus = order.status;
    let newShippingStatus = order.shipping.shipping_status;
    if (targetPacking === 'Selesai Packing') {
      newOrderStatus = 'SIAP KIRIM';
      newShippingStatus = 'SIAP_KIRIM';
    }

    const now = new Date().toISOString();
    const logs: string[] = [];
    if (fulfillment.picking_status) logs.push(`Picking: ${targetPicking}`);
    if (fulfillment.packing_status || targetPacking !== order.shipping.packing_status)
      logs.push(`Packing: ${targetPacking}`);
    if (newOrderStatus !== order.status)
      logs.push(`Status Pesanan otomatis beralih ke: ${newOrderStatus}`);

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: userRole,
      action_type: 'FULFILLMENT_UPDATED',
      description: `Status Gudang & Logistik diperbarui: ${logs.join(', ')}`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status: newOrderStatus,
            updated_at: now,
            shipping: {
              ...o.shipping,
              picking_status: targetPicking,
              packing_status: targetPacking,
              shipping_status: newShippingStatus,
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, {
      status: newOrderStatus,
      shipping: {
        ...order.shipping,
        picking_status: targetPicking,
        packing_status: targetPacking,
        shipping_status: newShippingStatus,
      } as any,
      status_history: [historyEntry, ...order.history],
    });

    return { success: true };
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = (
    orderId: string,
    newStatus: OrderStatus,
    notes = '',
    userName = 'Super Admin',
    userRole = 'Admin'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const now = new Date().toISOString();
    const prevNorm = normalizeOrderStatus(order.status);
    const nextNorm = normalizeOrderStatus(newStatus);

    // If changing to CANCELLED and was not already cancelled, restore stock!
    if (nextNorm === 'DIBATALKAN (CANCELED)' && prevNorm !== 'DIBATALKAN (CANCELED)') {
      order.items.forEach((item) => {
        const variant = variants.find((v) => v.id === item.variant_id);
        if (variant) {
          updateStockQty(variant.id, variant.stock_qty + item.qty);
        }
      });
    }

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: userRole,
      action_type: 'STATUS_CHANGED',
      description: `Status pesanan diubah dari ${order.status} menjadi ${newStatus}. ${notes}`.trim(),
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated: MasterOrder = {
            ...o,
            status: newStatus,
            updated_at: now,
            history: [historyEntry, ...o.history],
          };

          // FLOW A: Draft, Kunci & Siap Bayar, Menunggu Pembayaran, Dibayar -> picking & packing menunggu
          if (
            nextNorm === 'DRAFT' ||
            nextNorm === 'KUNCI & SIAP BAYAR' ||
            nextNorm === 'MENUNGGU PEMBAYARAN' ||
            nextNorm === 'DIBAYAR (PAID)'
          ) {
            updated.shipping = {
              ...updated.shipping,
              picking_status: 'Menunggu',
              packing_status: 'Menunggu',
              shipping_status: 'MENUNGGU_PACKING',
            };
          }

          // If transitioning to PAID
          if (nextNorm === 'DIBAYAR (PAID)') {
            updated.payment = {
              ...updated.payment,
              payment_status: 'PAID',
              paid_at: now,
              verified_by: userName,
            };
          }

          // FLOW B: Diproses Gudang -> picking: Siap Picking, packing: Menunggu
          if (nextNorm === 'DIPROSES GUDANG') {
            updated.shipping = {
              ...updated.shipping,
              shipping_status: 'MENUNGGU_PACKING',
              picking_status: 'Siap Picking',
              packing_status: 'Menunggu',
            };
          }

          // FLOW D: Siap Kirim -> picking: Selesai Picking, packing: Selesai Packing
          if (nextNorm === 'SIAP KIRIM') {
            updated.shipping = {
              ...updated.shipping,
              shipping_status: 'SIAP_KIRIM',
              picking_status: 'Selesai Picking',
              packing_status: 'Selesai Packing',
            };
          }

          // FLOW E: Dikirim -> shipping_status: Dalam Pengiriman
          if (nextNorm === 'DIKIRIM (SHIPPED)') {
            updated.shipping = {
              ...updated.shipping,
              shipping_status: 'DALAM_PENGIRIMAN',
              shipped_at: updated.shipping.shipped_at || now,
              picking_status: 'Selesai Picking',
              packing_status: 'Selesai Packing',
            };
          }

          // FLOW F: Selesai -> shipping_status: Diterima
          if (nextNorm === 'SELESAI (FINISH)') {
            updated.shipping = {
              ...updated.shipping,
              shipping_status: 'DITERIMA',
              delivered_at: updated.shipping.delivered_at || now,
            };
          }

          // If transitioning to CANCELLED
          if (nextNorm === 'DIBATALKAN (CANCELED)') {
            updated.payment = {
              ...updated.payment,
              payment_status: 'EXPIRED',
            };
          }

          return updated;
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, { status: newStatus });

    return { success: true };
  };

  // UPDATE SHIPPING DETAILS (Ongkir, Kurir, Penerima, Resi, Gambar Bukti Resi)
  const updateShippingDetails = (
    orderId: string,
    shippingData: {
      courier_name?: string;
      tracking_number?: string;
      shipping_cost?: number;
      shipping_status?: ShippingStatus;
      shipping_notes?: string;
      receipt_image?: string;
      shipping_notes_receipt?: string;
      recipient_name?: string;
      recipient_phone?: string;
      shipping_address?: string;
      city?: string;
      postal_code?: string;
      is_dropship?: boolean;
      dropship_sender_name?: string;
      dropship_sender_phone?: string;
    },
    userName = 'Tim Logistik',
    userRole = 'Gudang & Logistik'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const now = new Date().toISOString();
    const newCost =
      shippingData.shipping_cost !== undefined ? shippingData.shipping_cost : order.shipping_cost;
    const newGrandTotal = Math.max(0, order.subtotal_amount - order.discount_amount + newCost);

    const logDesc = [
      shippingData.courier_name && `Kurir: ${shippingData.courier_name}`,
      shippingData.tracking_number && `No Resi: ${shippingData.tracking_number}`,
      shippingData.receipt_image && `Foto struk resi dilampirkan`,
      shippingData.shipping_notes_receipt && `Catatan Resi: ${shippingData.shipping_notes_receipt}`,
      shippingData.shipping_cost !== undefined && `Ongkir: Rp ${shippingData.shipping_cost.toLocaleString('id-ID')}`,
      shippingData.recipient_name && `Penerima: ${shippingData.recipient_name}`,
      shippingData.recipient_phone && `No HP: ${shippingData.recipient_phone}`,
      shippingData.shipping_address && `Alamat Tujuan Diperbarui`,
      shippingData.is_dropship !== undefined && `Dropship: ${shippingData.is_dropship ? 'Ya' : 'Tidak'}`,
      shippingData.shipping_status && `Status Pengiriman: ${shippingData.shipping_status}`,
    ]
      .filter(Boolean)
      .join(', ');

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: userRole,
      action_type: 'SHIPPING_UPDATED',
      description: `Data pengiriman & logistik diperbarui: ${logDesc || 'Pembaruan info pengiriman'}`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          // FLOW E: Jika admin gudang sudah upload resi, status pesanan beralih ke DIKIRIM (SHIPPED)
          const hasNewResi =
            Boolean(shippingData.tracking_number && shippingData.tracking_number.trim().length > 0);
          const nextStatus: OrderStatus = hasNewResi ? 'DIKIRIM (SHIPPED)' : o.status;
          const nextShippingStatus: ShippingStatus = hasNewResi
            ? 'DALAM_PENGIRIMAN'
            : shippingData.shipping_status || o.shipping.shipping_status;

          return {
            ...o,
            shipping_cost: newCost,
            grand_total: newGrandTotal,
            status: nextStatus,
            updated_at: now,
            shipping: {
              ...o.shipping,
              recipient_name:
                shippingData.recipient_name !== undefined
                  ? shippingData.recipient_name
                  : o.shipping.recipient_name,
              recipient_phone:
                shippingData.recipient_phone !== undefined
                  ? shippingData.recipient_phone
                  : o.shipping.recipient_phone,
              shipping_address:
                shippingData.shipping_address !== undefined
                  ? shippingData.shipping_address
                  : o.shipping.shipping_address,
              city: shippingData.city !== undefined ? shippingData.city : o.shipping.city,
              postal_code:
                shippingData.postal_code !== undefined
                  ? shippingData.postal_code
                  : o.shipping.postal_code,
              courier_name: shippingData.courier_name || o.shipping.courier_name,
              tracking_number:
                shippingData.tracking_number !== undefined
                  ? shippingData.tracking_number
                  : o.shipping.tracking_number,
              receipt_image:
                shippingData.receipt_image !== undefined
                  ? shippingData.receipt_image
                  : o.shipping.receipt_image,
              shipping_notes_receipt:
                shippingData.shipping_notes_receipt !== undefined
                  ? shippingData.shipping_notes_receipt
                  : o.shipping.shipping_notes_receipt,
              shipping_cost: newCost,
              shipping_status: nextShippingStatus,
              shipping_notes:
                shippingData.shipping_notes !== undefined
                  ? shippingData.shipping_notes
                  : o.shipping.shipping_notes,
              is_dropship:
                shippingData.is_dropship !== undefined
                  ? shippingData.is_dropship
                  : o.shipping.is_dropship,
              dropship_sender_name:
                shippingData.dropship_sender_name !== undefined
                  ? shippingData.dropship_sender_name
                  : o.shipping.dropship_sender_name,
              dropship_sender_phone:
                shippingData.dropship_sender_phone !== undefined
                  ? shippingData.dropship_sender_phone
                  : o.shipping.dropship_sender_phone,
              shipped_at: hasNewResi ? o.shipping.shipped_at || now : o.shipping.shipped_at,
              picking_status: 'Selesai Picking',
              packing_status: 'Selesai Packing',
            },
            payment: {
              ...o.payment,
              amount: newGrandTotal,
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, {
      shipping_cost: shippingData.shipping_cost,
      shipping: {
        courier_name: shippingData.courier_name,
        tracking_number: shippingData.tracking_number,
        shipping_cost: shippingData.shipping_cost,
      } as any,
    });

    return { success: true };
  };

  // RESET SHIPPING RESI (Mengosongkan resi & kembalikan status ke SIAP KIRIM)
  const resetShippingResi = (orderId: string, userName = 'Admin Gudang') => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const now = new Date().toISOString();
    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: 'Gudang & Logistik',
      action_type: 'SHIPPING_UPDATED',
      description: `Data resi dan foto struk dibersihkan (reset). Status pesanan dikembalikan ke SIAP KIRIM.`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status: 'SIAP KIRIM',
            updated_at: now,
            shipping: {
              ...o.shipping,
              tracking_number: '',
              receipt_image: undefined,
              shipping_notes_receipt: undefined,
              shipping_status: 'SIAP_KIRIM',
              shipped_at: undefined,
              picking_status: 'Selesai Picking',
              packing_status: 'Selesai Packing',
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    return { success: true };
  };

  // RECORD PAYMENT
  const recordPayment = (
    orderId: string,
    paymentData: {
      payment_method: PaymentMethod;
      payment_reference?: string;
      payment_proof_image?: string;
      amount: number;
      isVerified?: boolean;
    },
    userName = 'Siti Finance',
    userRole = 'Finance'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const now = new Date().toISOString();
    const newStatus: OrderStatus = paymentData.isVerified ? 'DIBAYAR (PAID)' : (order.status === 'DRAFT' ? 'MENUNGGU PEMBAYARAN' : order.status);
    const payStatus: PaymentStatus = paymentData.isVerified ? 'PAID' : 'PENDING_VERIFICATION';

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: userRole,
      action_type: 'PAYMENT_CONFIRMED',
      description: paymentData.isVerified
        ? `Pembayaran Rp ${paymentData.amount.toLocaleString('id-ID')} via ${paymentData.payment_method} terverifikasi LUNAS (Ref: ${paymentData.payment_reference || '-'}). Status menjadi PAID.`
        : `Bukti transfer via ${paymentData.payment_method} berhasil diunggah oleh ${userName} (${userRole}). Menunggu konfirmasi finance.`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status: newStatus,
            updated_at: now,
            payment: {
              ...o.payment,
              payment_method: paymentData.payment_method,
              payment_reference: paymentData.payment_reference || o.payment.payment_reference,
              payment_proof_image: paymentData.payment_proof_image || o.payment.payment_proof_image,
              payment_status: payStatus,
              paid_at: paymentData.isVerified ? now : undefined,
              verified_by: paymentData.isVerified ? userName : undefined,
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, {
      status: newStatus,
      payment: {
        payment_method: paymentData.payment_method,
        payment_reference: paymentData.payment_reference,
        payment_status: paymentData.isVerified ? 'PAID' : 'PENDING_VERIFICATION',
        amount: paymentData.amount,
      } as any,
    });

    return { success: true };
  };

  // CANCEL ORDER (RESTORE STOCK TO VARIANTS!)
  const cancelOrder = (
    orderId: string,
    reason: string,
    userName = 'Sales Admin',
    userRole = 'Sales'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Order tidak ditemukan.' };

    const normStatus = normalizeOrderStatus(order.status);
    const isSuperAdmin =
      userRole === 'Super Admin' || userRole === 'Admin Utama' || userRole === 'Admin';

    // Rule A: Jika orderan sudah di kunci & siap bayar, maka tidak bisa dibatalkan oleh sales (hanya super admin yang bisa hapus/batal)
    if (normStatus !== 'DRAFT' && !isSuperAdmin) {
      return {
        success: false,
        error:
          'Orderan yang telah KUNCI & SIAP BAYAR atau lebih lanjut tidak dapat dibatalkan oleh Sales. Hanya Super Admin yang memiliki hak pembatalan.',
      };
    }

    if (normStatus === 'DIBATALKAN (CANCELED)') {
      return { success: false, error: 'Order ini sudah dalam status dibatalkan.' };
    }
    if (normStatus === 'SELESAI (FINISH)') {
      return { success: false, error: 'Order yang sudah Selesai (Completed) tidak dapat dibatalkan.' };
    }

    const now = new Date().toISOString();
    const stockRestoredLogs: string[] = [];

    // RESTORE STOCK TO EVERY MOTIF VARIANT!
    order.items.forEach((item) => {
      const variant = variants.find((v) => v.id === item.variant_id);
      if (variant) {
        const restoredStock = variant.stock_qty + item.qty;
        updateStockQty(variant.id, restoredStock);
        stockRestoredLogs.push(`${variant.sub_code} (+${item.qty} pcs, stok kini: ${restoredStock})`);
      }
    });

    const historyEntry: OrderHistoryEntry = {
      id: `HIST-${orderId.replace('MO-2026-', '')}-${String(order.history.length + 1).padStart(2, '0')}`,
      timestamp: now,
      user_name: userName,
      user_role: userRole,
      action_type: 'CANCELLED',
      description: `Order dibatalkan oleh ${userRole}. Alasan: "${reason}". Seluruh stok item dipulihkan ke Master Produk.`,
      stock_impact: `Stok siap jual dikembalikan: ${stockRestoredLogs.join(', ')}`,
    };

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status: 'DIBATALKAN (CANCELED)',
            updated_at: now,
            payment: {
              ...o.payment,
              payment_status: 'EXPIRED',
            },
            history: [historyEntry, ...o.history],
          };
        }
        return o;
      })
    );

    updateSupabaseOrder(orderId, { status: 'DIBATALKAN (CANCELED)' });

    return { success: true };
  };

  // DELETE ORDER (Hapus order dengan opsi pemulihan stok otomatis)
  const deleteOrder = (
    orderId: string,
    restoreStock = true,
    userRole = 'Super Admin'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, error: 'Pesanan tidak ditemukan.' };

    const normStatus = normalizeOrderStatus(order.status);
    const isSuperAdmin =
      userRole === 'Super Admin' || userRole === 'Admin Utama' || userRole === 'Admin';

    // Rule A: Jika orderan sudah di kunci & siap bayar, maka tidak bisa dihapus oleh sales
    if (normStatus !== 'DRAFT' && !isSuperAdmin) {
      return {
        success: false,
        error:
          'Orderan yang telah KUNCI & SIAP BAYAR atau lebih lanjut tidak dapat dihapus oleh Sales. Hanya Super Admin yang berhak menghapus.',
      };
    }

    // Jika pesanan belum dibatalkan dan belum selesai, pulihkan stok yang sempat dipotong
    if (normStatus !== 'DIBATALKAN (CANCELED)' && normStatus !== 'SELESAI (FINISH)' && restoreStock) {
      order.items.forEach((item) => {
        const variant = variants.find((v) => v.id === item.variant_id);
        if (variant) {
          const restoredStock = variant.stock_qty + item.qty;
          updateStockQty(variant.id, restoredStock);
        }
      });
    }

    // Delete storage files if any
    if (order.payment?.payment_proof_image) {
      deleteFileFromStorage(order.payment.payment_proof_image);
    }
    if (order.shipping?.receipt_image) {
      deleteFileFromStorage(order.shipping.receipt_image);
    }

    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    if (selectedOrderId === orderId) {
      setSelectedOrderId(null);
    }
    deleteSupabaseOrder(orderId);
    return { success: true };
  };

  // Add customer
  const addCustomer = (customerData: Omit<Customer, 'id'>) => {
    const nextId = customers.length > 0 ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
    const newCust: Customer = {
      ...customerData,
      id: nextId,
      status: customerData.status || 'Aktif',
      joined_date: customerData.joined_date || new Date().toISOString(),
    };
    setCustomers((prev) => [...prev, newCust]);

    createSupabaseCustomer(newCust).then((sbCust) => {
      if (sbCust && sbCust.id !== nextId) {
        setCustomers((prev) => prev.map((c) => (c.id === nextId ? { ...c, id: sbCust.id } : c)));
      }
    });

    return newCust;
  };

  const updateCustomer = (id: number, data: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
    updateSupabaseCustomer(id, data);
  };

  const deleteCustomer = (id: number) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    deleteSupabaseCustomer(id);
  };

  const resetToDefaultOrders = () => {
    setOrders(INITIAL_ORDERS);
    setCustomers(INITIAL_CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.ORDERS);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        customers,
        selectedOrderId,
        setSelectedOrderId,
        getOrderById,
        getCustomerById,
        getActiveOrderByCustomerId,
        createMasterOrder,
        addItemToOrder,
        updateOrderItemQty,
        removeOrderItem,
        updateWarehouseFulfillment,
        updateOrderStatus,
        updateShippingDetails,
        resetShippingResi,
        recordPayment,
        cancelOrder,
        deleteOrder,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        resetToDefaultOrders,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const useOrderStore = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrderStore must be used within an OrderProvider');
  }
  return context;
};
