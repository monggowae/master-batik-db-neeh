import React, { createContext, useContext, useState, useEffect } from 'react';
import { IncomingGoods, IncomingGoodsItem, IncomingGoodsStatus } from '../types';
import { INITIAL_INCOMING_GOODS } from '../data/initialData';
import { supabase } from '../supabaseClient';
import { useProductStore } from './ProductContext';
import {
  fetchSupabaseIncomingGoods,
  createSupabaseIncomingGoods,
  updateSupabaseIncomingGoods,
  deleteSupabaseIncomingGoods,
} from '../services/supabaseService';
import { deleteFileFromStorage } from '../services/storageService';

const STORAGE_KEY = 'nusantara_incoming_goods_v2';

interface IncomingGoodsContextType {
  shipments: IncomingGoods[];
  addShipment: (
    data: Omit<IncomingGoods, 'id' | 'created_at'>
  ) => { success: boolean; newShipment?: IncomingGoods; error?: string };
  updateShipment: (
    shipmentId: string,
    updatedData: Partial<IncomingGoods>
  ) => { success: boolean; message?: string };
  acceptShipment: (
    shipmentId: string,
    addToStock: boolean,
    acceptedBy?: string
  ) => { success: boolean; message: string; updatedStockCount: number };
  allocateShipmentToStock: (
    shipmentId: string,
    allocatedBy?: string
  ) => { success: boolean; message: string; updatedStockCount: number };
  rejectShipment: (shipmentId: string, reason?: string) => { success: boolean };
  deleteShipment: (shipmentId: string) => { success: boolean };
}

const IncomingGoodsContext = createContext<IncomingGoodsContextType | undefined>(undefined);

export const IncomingGoodsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addStockToVariant, addModel, addVariant, models } = useProductStore();

  const [shipments, setShipments] = useState<IncomingGoods[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to parse incoming goods from localStorage', e);
    }
    return INITIAL_INCOMING_GOODS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shipments));
    } catch (e) {
      console.error('Failed to save incoming goods to localStorage', e);
    }
  }, [shipments]);

  // Load real incoming goods from Supabase & Subscribe to Realtime Changes (2-Way Sync)
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const goods = await fetchSupabaseIncomingGoods();
        if (!isMounted) return;
        if (goods && goods.length > 0) {
          setShipments(goods);
        }
      } catch (e) {
        console.warn('Initial Supabase incoming goods fetch fallback:', e);
      }
    }
    loadData();

    // 2-Way Realtime Subscription: Update UI immediately if admin updates incoming goods in Supabase
    const channel = supabase
      .channel('realtime_incoming_goods_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'incoming_goods' },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const addShipment = (
    data: Omit<IncomingGoods, 'id' | 'created_at'>
  ): { success: boolean; newShipment?: IncomingGoods; error?: string } => {
    if (!data.items || data.items.length === 0) {
      return { success: false, error: 'Minimal harus ada 1 motif barang datang.' };
    }

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSeq = String(Math.floor(Math.random() * 900) + 100);
    const newId = `INB-${todayStr}-${randomSeq}`;

    const totalQty = data.items.reduce((sum, it) => sum + (it.qty_received || 0), 0);

    const newShipment: IncomingGoods = {
      ...data,
      id: newId,
      total_qty: totalQty,
      created_at: new Date().toISOString(),
    };

    setShipments((prev) => [newShipment, ...prev]);
    createSupabaseIncomingGoods(newShipment);
    return { success: true, newShipment };
  };

  const updateShipment = (
    shipmentId: string,
    updatedData: Partial<IncomingGoods>
  ): { success: boolean; message?: string } => {
    const target = shipments.find((s) => s.id === shipmentId);
    if (!target) {
      return { success: false, message: 'Data barang datang tidak ditemukan.' };
    }
    if (target.status !== 'MENUNGGU_VERIFIKASI') {
      return { success: false, message: 'Hanya barang datang dengan status Verifikasi yang dapat diedit.' };
    }

    const totalQty = updatedData.items
      ? updatedData.items.reduce((sum, it) => sum + (it.qty_received || 0), 0)
      : target.total_qty;

    setShipments((prev) =>
      prev.map((s) => (s.id === shipmentId ? { ...s, ...updatedData, total_qty: totalQty } : s))
    );
    updateSupabaseIncomingGoods(shipmentId, { ...updatedData, total_qty: totalQty });
    return { success: true, message: 'Data barang datang berhasil diperbarui.' };
  };

  const acceptShipment = (
    shipmentId: string,
    addToStock: boolean,
    acceptedBy: string = 'Admin Gudang'
  ): { success: boolean; message: string; updatedStockCount: number } => {
    const target = shipments.find((s) => s.id === shipmentId);
    if (!target) {
      return { success: false, message: 'Data barang datang tidak ditemukan.', updatedStockCount: 0 };
    }

    if (target.status === 'DITERIMA') {
      return { success: false, message: 'Barang datang ini sudah pernah diterima.', updatedStockCount: 0 };
    }

    let itemsUpdated = 0;
    let totalPcsAdded = 0;
    const newlyCreatedModels = new Map<string, any>();

    // Process items: create model & variant if pending, and add stock
    const updatedItems = target.items.map((item) => {
      let targetModelId = item.model_id;
      let targetVariantId = item.variant_id;
      let targetModelCode = item.model_code;
      let targetModelName = item.model_name;
      let targetModelObj: any = undefined;

      if (addToStock) {
        // If pending new model
        if (item.is_new_model || !targetModelId) {
          const codeToCheck = (item.new_model_code || item.model_code || '').toUpperCase();
          const nameToCheck = (item.new_model_name || item.model_name || '').toLowerCase();
          targetModelObj =
            newlyCreatedModels.get(codeToCheck) ||
            models.find(
              (m) =>
                m.model_code.toUpperCase() === codeToCheck ||
                m.model_name.toLowerCase() === nameToCheck
            );

          if (targetModelObj) {
            targetModelId = targetModelObj.id;
            targetModelCode = targetModelObj.model_code;
            targetModelName = targetModelObj.model_name;
          } else {
            const res = addModel({
              model_code: codeToCheck || 'KMBR',
              model_name: item.new_model_name || item.model_name || 'Model Baru',
              category: item.new_category || 'Kemeja',
              base_hpp: item.hpp_cost || 0,
              default_selling_price: item.new_selling_price || 160000,
              description: `Model baru dicatat dari penerimaan gudang (${target.workshop_name})`,
              status: 'Aktif',
            });
            if (res.success && res.newModel) {
              targetModelObj = res.newModel;
              targetModelId = res.newModel.id;
              targetModelCode = res.newModel.model_code;
              targetModelName = res.newModel.model_name;
              if (codeToCheck) newlyCreatedModels.set(codeToCheck, res.newModel);
              if (res.newModel.model_code) newlyCreatedModels.set(res.newModel.model_code.toUpperCase(), res.newModel);
            }
          }
        } else if (targetModelId) {
          targetModelObj = models.find((m) => m.id === targetModelId);
        }

        // If pending new motif / variant
        if (item.is_new_motif || !targetVariantId) {
          const resVar = addVariant({
            model_id: targetModelId || (targetModelObj ? targetModelObj.id : 1),
            parentModel: targetModelObj,
            motif_name: item.motif_name,
            image: item.image,
            stock_qty: item.qty_received,
            selling_price: item.new_selling_price || (targetModelObj ? targetModelObj.default_selling_price : 160000) || 160000,
            hpp: item.hpp_cost !== undefined ? item.hpp_cost : (targetModelObj?.base_hpp || 0),
            status: 'Aktif',
          });
          if (resVar.success && resVar.newVariant) {
            targetVariantId = resVar.newVariant.id;
            itemsUpdated++;
            totalPcsAdded += item.qty_received;
            return {
              ...item,
              model_id: targetModelId || resVar.newVariant.model_id,
              model_code: targetModelCode || targetModelObj?.model_code || 'PROD',
              model_name: targetModelName || targetModelObj?.model_name || 'Batik',
              variant_id: targetVariantId,
              sub_code: resVar.newVariant.sub_code,
              is_new_model: false,
              is_new_motif: false,
            };
          } else {
            console.error('[IncomingGoods] Failed to create new variant:', resVar.error);
          }
        } else if (targetVariantId) {
          addStockToVariant(targetVariantId, item.qty_received);
          itemsUpdated++;
          totalPcsAdded += item.qty_received;
        }
      }

      return {
        ...item,
        model_id: targetModelId,
        variant_id: targetVariantId,
      };
    });

    const now = new Date().toISOString();
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === shipmentId) {
          return {
            ...s,
            items: updatedItems,
            status: 'DITERIMA' as IncomingGoodsStatus,
            accepted_at: now,
            accepted_by: acceptedBy,
            accepted_option: addToStock ? 'MASUK_STOK_JUAL' : 'HANYA_CATAT',
          };
        }
        return s;
      })
    );

    updateSupabaseIncomingGoods(shipmentId, {
      items: updatedItems,
      status: 'DITERIMA',
      accepted_at: now,
      accepted_by: acceptedBy,
      accepted_option: addToStock ? 'MASUK_STOK_JUAL' : 'HANYA_CATAT',
    });

    const msg = addToStock
      ? `Berhasil diverifikasi! ${totalPcsAdded} pcs (${itemsUpdated} motif) telah otomatis ditambahkan ke Stok Siap Jual di Manajemen Produk.`
      : `Berhasil diverifikasi dan dicatat tanpa penambahan ke Stok Jual.`;

    return { success: true, message: msg, updatedStockCount: totalPcsAdded };
  };

  const allocateShipmentToStock = (
    shipmentId: string,
    allocatedBy = 'Admin Gudang'
  ): { success: boolean; message: string; updatedStockCount: number } => {
    const target = shipments.find((s) => s.id === shipmentId);
    if (!target) {
      return { success: false, message: 'Data barang datang tidak ditemukan.', updatedStockCount: 0 };
    }
    if (target.accepted_option === 'MASUK_STOK_JUAL') {
      return {
        success: false,
        message: 'Barang datang ini sudah pernah dialokasikan ke stok jual.',
        updatedStockCount: 0,
      };
    }

    let itemsUpdated = 0;
    let totalPcsAdded = 0;
    const newlyCreatedModels = new Map<string, any>();

    const updatedItems = target.items.map((item) => {
      let targetModelId = item.model_id;
      let targetVariantId = item.variant_id;
      let targetModelCode = item.model_code;
      let targetModelName = item.model_name;
      let targetModelObj: any = undefined;

      // If pending new model
      if (item.is_new_model || !targetModelId) {
        const codeToCheck = (item.new_model_code || item.model_code || '').toUpperCase();
        const nameToCheck = (item.new_model_name || item.model_name || '').toLowerCase();
        targetModelObj =
          newlyCreatedModels.get(codeToCheck) ||
          models.find(
            (m) =>
              m.model_code.toUpperCase() === codeToCheck ||
              m.model_name.toLowerCase() === nameToCheck
          );

        if (targetModelObj) {
          targetModelId = targetModelObj.id;
          targetModelCode = targetModelObj.model_code;
          targetModelName = targetModelObj.model_name;
        } else {
          const res = addModel({
            model_code: codeToCheck || 'KMBR',
            model_name: item.new_model_name || item.model_name || 'Model Baru',
            category: item.new_category || 'Kemeja',
            base_hpp: item.hpp_cost || 0,
            default_selling_price: item.new_selling_price || 160000,
            description: `Model baru dicatat dari penerimaan gudang (${target.workshop_name})`,
            status: 'Aktif',
          });
          if (res.success && res.newModel) {
            targetModelObj = res.newModel;
            targetModelId = res.newModel.id;
            targetModelCode = res.newModel.model_code;
            targetModelName = res.newModel.model_name;
            if (codeToCheck) newlyCreatedModels.set(codeToCheck, res.newModel);
            if (res.newModel.model_code) newlyCreatedModels.set(res.newModel.model_code.toUpperCase(), res.newModel);
          }
        }
      } else if (targetModelId) {
        targetModelObj = models.find((m) => m.id === targetModelId);
      }

      // If pending new motif / variant
      if (item.is_new_motif || !targetVariantId) {
        const resVar = addVariant({
          model_id: targetModelId || (targetModelObj ? targetModelObj.id : 1),
          parentModel: targetModelObj,
          motif_name: item.motif_name,
          image: item.image,
          stock_qty: item.qty_received,
          selling_price: item.new_selling_price || (targetModelObj ? targetModelObj.default_selling_price : 160000) || 160000,
          hpp: item.hpp_cost !== undefined ? item.hpp_cost : (targetModelObj?.base_hpp || 0),
          status: 'Aktif',
        });
        if (resVar.success && resVar.newVariant) {
          targetVariantId = resVar.newVariant.id;
          itemsUpdated++;
          totalPcsAdded += item.qty_received;
          return {
            ...item,
            model_id: targetModelId || resVar.newVariant.model_id,
            model_code: targetModelCode || targetModelObj?.model_code || 'PROD',
            model_name: targetModelName || targetModelObj?.model_name || 'Batik',
            variant_id: targetVariantId,
            sub_code: resVar.newVariant.sub_code,
            is_new_model: false,
            is_new_motif: false,
          };
        } else {
          console.error('[IncomingGoods] Failed to create new variant:', resVar.error);
        }
      } else if (targetVariantId) {
        addStockToVariant(targetVariantId, item.qty_received);
        itemsUpdated++;
        totalPcsAdded += item.qty_received;
      }

      return {
        ...item,
        model_id: targetModelId,
        variant_id: targetVariantId,
      };
    });

    const now = new Date().toISOString();
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === shipmentId) {
          return {
            ...s,
            items: updatedItems,
            status: 'DITERIMA' as IncomingGoodsStatus,
            accepted_option: 'MASUK_STOK_JUAL',
            accepted_at: s.accepted_at || now,
            accepted_by: s.accepted_by || allocatedBy,
            notes: s.notes
              ? `${s.notes} | Dialokasikan ke stok jual oleh ${allocatedBy}`
              : `Dialokasikan ke stok jual oleh ${allocatedBy}`,
          };
        }
        return s;
      })
    );

    updateSupabaseIncomingGoods(shipmentId, {
      items: updatedItems,
      accepted_option: 'MASUK_STOK_JUAL',
      accepted_at: now,
      accepted_by: allocatedBy,
    });

    return {
      success: true,
      message: `Berhasil! ${totalPcsAdded} pcs (${itemsUpdated} motif) dari ${target.batch_code} telah berhasil dimasukkan ke Stok Siap Jual di Manajemen Produk.`,
      updatedStockCount: totalPcsAdded,
    };
  };

  const rejectShipment = (shipmentId: string, reason?: string): { success: boolean } => {
    const formattedNotes = reason ? `Alasan Tolak: ${reason}` : '';
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === shipmentId) {
          return {
            ...s,
            status: 'DITOLAK' as IncomingGoodsStatus,
            notes: reason ? `${s.notes ? s.notes + ' | ' : ''}${formattedNotes}` : s.notes,
          };
        }
        return s;
      })
    );
    updateSupabaseIncomingGoods(shipmentId, {
      status: 'DITOLAK',
      notes: formattedNotes,
    });
    return { success: true };
  };

  const deleteShipment = (shipmentId: string): { success: boolean } => {
    const target = shipments.find((s) => s.id === shipmentId);
    if (target?.receipt_image) {
      deleteFileFromStorage(target.receipt_image);
    }
    setShipments((prev) => prev.filter((s) => s.id !== shipmentId));
    deleteSupabaseIncomingGoods(shipmentId);
    return { success: true };
  };

  return (
    <IncomingGoodsContext.Provider
      value={{
        shipments,
        addShipment,
        updateShipment,
        acceptShipment,
        allocateShipmentToStock,
        rejectShipment,
        deleteShipment,
      }}
    >
      {children}
    </IncomingGoodsContext.Provider>
  );
};

export const useIncomingGoodsStore = () => {
  const context = useContext(IncomingGoodsContext);
  if (!context) {
    throw new Error('useIncomingGoodsStore must be used within an IncomingGoodsProvider');
  }
  return context;
};
