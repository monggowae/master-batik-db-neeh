import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  ProductModel,
  ProductVariant,
  ModelSequenceCounter,
  ProductStatus,
} from '../types';
import {
  INITIAL_MODELS,
  INITIAL_VARIANTS,
  INITIAL_COUNTERS,
} from '../data/initialData';
import { supabase } from '../supabaseClient';
import {
  fetchSupabaseProducts,
  fetchSupabaseCategories,
  createSupabaseModel,
  updateSupabaseModel,
  deleteSupabaseModel,
  createSupabaseVariant,
  updateSupabaseVariant,
  deleteSupabaseVariant,
  createSupabaseCategory,
  updateSupabaseCategory,
  deleteSupabaseCategory,
} from '../services/supabaseService';
import { deleteFileFromStorage } from '../services/storageService';

interface ProductContextType {
  models: ProductModel[];
  variants: ProductVariant[];
  sequenceCounters: ModelSequenceCounter;
  selectedModelId: number | null;
  setSelectedModelId: (id: number | null) => void;
  // Model operations
  addModel: (modelData: Omit<ProductModel, 'id' | 'created_at' | 'updated_at'>) => { success: boolean; error?: string; newModel?: ProductModel };
  updateModel: (id: number, modelData: Partial<ProductModel>) => { success: boolean; error?: string };
  deleteModel: (id: number) => { success: boolean; error?: string };
  toggleModelStatus: (id: number) => void;
  // Category operations
  categories: string[];
  addCategory: (name: string) => { success: boolean; error?: string };
  updateCategory: (oldName: string, newName: string) => { success: boolean; error?: string };
  deleteCategory: (name: string) => { success: boolean; error?: string };
  // Variant operations
  getNextSubcodeForModel: (modelCode: string) => string;
  addVariant: (variantData: {
    model_id: number;
    motif_name: string;
    image: string;
    stock_qty: number;
    selling_price: number;
    hpp?: number;
    status: ProductStatus;
    parentModel?: ProductModel;
  }) => { success: boolean; error?: string; newVariant?: ProductVariant };
  updateVariant: (id: number, variantData: Partial<Omit<ProductVariant, 'id' | 'model_id' | 'sub_code'>>) => { success: boolean; error?: string };
  deleteVariant: (id: number) => { success: boolean; error?: string };
  toggleVariantStatus: (id: number) => void;
  deactivateVariant: (id: number) => void;
  updateStockQty: (variantId: number, newStock: number) => void;
  addStockToVariant: (variantId: number, addedQty: number) => void;
  // Helpers
  getModelVariants: (modelId: number) => ProductVariant[];
  getModelMetrics: (modelId: number) => { totalMotifs: number; totalStock: number; minPrice: number; maxPrice: number };
  resetToDefaultData: () => void;
}

const STORAGE_KEYS = {
  MODELS: 'nusantara_batik_models_v1',
  VARIANTS: 'nusantara_batik_variants_v1',
  COUNTERS: 'nusantara_batik_counters_v1',
};

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [models, setModels] = useState<ProductModel[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MODELS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_MODELS;
  });

  const [variants, setVariants] = useState<ProductVariant[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VARIANTS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_VARIANTS;
  });

  const [sequenceCounters, setSequenceCounters] = useState<ModelSequenceCounter>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COUNTERS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_COUNTERS;
  });

  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);

  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nusantara_batik_categories_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['Kemeja', 'Blouse', 'Hem', 'Outer', 'Tunik', 'Dress', 'Kain Batik', 'Aksesoris'];
  });

  // Keep synchronous refs to prevent race conditions during batch operations (e.g. Incoming Goods)
  const modelsRef = useRef<ProductModel[]>(models);
  const variantsRef = useRef<ProductVariant[]>(variants);
  const sequenceCountersRef = useRef<ModelSequenceCounter>(sequenceCounters);

  useEffect(() => {
    modelsRef.current = models;
  }, [models]);

  useEffect(() => {
    variantsRef.current = variants;
  }, [variants]);

  useEffect(() => {
    sequenceCountersRef.current = sequenceCounters;
  }, [sequenceCounters]);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MODELS, JSON.stringify(models));
      localStorage.setItem(STORAGE_KEYS.VARIANTS, JSON.stringify(variants));
      localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(sequenceCounters));
      localStorage.setItem('nusantara_batik_categories_v1', JSON.stringify(categories));
    } catch {
      // ignore quota errors
    }
  }, [models, variants, sequenceCounters, categories]);

  // Load real user data from Supabase & Subscribe to Realtime Changes (2-Way Sync)
  useEffect(() => {
    let isMounted = true;
    async function loadDataFromSupabase() {
      try {
        const [prodData, catData] = await Promise.all([
          fetchSupabaseProducts(),
          fetchSupabaseCategories(),
        ]);
        if (!isMounted) return;
        if (prodData && (prodData.models.length > 0 || prodData.variants.length > 0)) {
          modelsRef.current = prodData.models;
          variantsRef.current = prodData.variants;
          setModels(prodData.models);
          setVariants(prodData.variants);
        }
        if (catData && catData.length > 0) {
          setCategories(catData);
        }
      } catch (err) {
        console.warn('Initial Supabase product fetch fallback:', err);
      }
    }
    loadDataFromSupabase();

    // 2-Way Realtime Subscription: UI updates automatically if admin edits in Supabase
    const channel = supabase
      .channel('realtime_products_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'product_models' },
        () => {
          loadDataFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'product_variants' },
        () => {
          loadDataFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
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

  // BUSINESS RULE: Auto-generate subcode safely
  const getNextSubcodeForModel = (modelCode: string): string => {
    const code = modelCode.trim().toUpperCase();
    const currentCounter = sequenceCountersRef.current[code] || sequenceCounters[code] || 0;

    const allVariants = variantsRef.current.length > 0 ? variantsRef.current : variants;
    // Check all existing variants with prefix `${code}-`
    const existingNums = allVariants
      .filter((v) => v.sub_code.startsWith(`${code}-`))
      .map((v) => {
        const parts = v.sub_code.split('-');
        const num = parseInt(parts[1], 10);
        return isNaN(num) ? 0 : num;
      });

    const maxExisting = existingNums.length > 0 ? Math.max(...existingNums) : 0;
    const nextSeq = Math.max(currentCounter, maxExisting) + 1;
    const padded = String(nextSeq).padStart(2, '0');
    return `${code}-${padded}`;
  };

  // Add Model
  const addModel = (modelData: Omit<ProductModel, 'id' | 'created_at' | 'updated_at'>) => {
    const code = modelData.model_code.trim().toUpperCase();
    if (!code) {
      return { success: false, error: 'Kode Model wajib diisi.' };
    }
    if (!modelData.model_name.trim()) {
      return { success: false, error: 'Nama Model wajib diisi.' };
    }
    // Check uniqueness of model_code
    const currentModels = modelsRef.current.length > 0 ? modelsRef.current : models;
    const exists = currentModels.some((m) => m.model_code.toUpperCase() === code);
    if (exists) {
      return { success: false, error: `Kode Model "${code}" sudah digunakan. Harap gunakan kode unik lain.` };
    }

    const nextId = currentModels.length > 0 ? Math.max(...currentModels.map((m) => m.id)) + 1 : 1;
    const now = new Date().toISOString();
    const newModel: ProductModel = {
      ...modelData,
      id: nextId,
      model_code: code,
      created_at: now,
      updated_at: now,
    };

    modelsRef.current = [newModel, ...modelsRef.current];
    setModels((prev) => [newModel, ...prev]);
    // Initialize sequence counter if not exists
    if (!sequenceCountersRef.current[code]) {
      sequenceCountersRef.current = { ...sequenceCountersRef.current, [code]: 0 };
      setSequenceCounters((prev) => ({ ...prev, [code]: 0 }));
    }

    // Persist to Supabase
    createSupabaseModel(newModel).then((assignedId) => {
      if (assignedId && assignedId !== nextId) {
        modelsRef.current = modelsRef.current.map((m) => (m.id === nextId ? { ...m, id: assignedId } : m));
        setModels((prev) => prev.map((m) => (m.id === nextId ? { ...m, id: assignedId } : m)));
      }
    });

    return { success: true, newModel };
  };

  // Update Model
  const updateModel = (id: number, modelData: Partial<ProductModel>) => {
    const existing = models.find((m) => m.id === id);
    if (!existing) return { success: false, error: 'Model tidak ditemukan.' };

    if (modelData.model_code && modelData.model_code.toUpperCase() !== existing.model_code.toUpperCase()) {
      const code = modelData.model_code.trim().toUpperCase();
      const duplicate = models.some((m) => m.id !== id && m.model_code.toUpperCase() === code);
      if (duplicate) {
        return { success: false, error: `Kode Model "${code}" sudah digunakan oleh model lain.` };
      }
    }

    const now = new Date().toISOString();
    setModels((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          return {
            ...m,
            ...modelData,
            model_code: modelData.model_code ? modelData.model_code.trim().toUpperCase() : m.model_code,
            updated_at: now,
          };
        }
        return m;
      })
    );

    updateSupabaseModel(id, modelData);

    return { success: true };
  };

  // Toggle Model Status
  const toggleModelStatus = (id: number) => {
    const target = models.find((m) => m.id === id);
    if (!target) return;
    const nextStatus: ProductStatus = target.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    const now = new Date().toISOString();
    setModels((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          return { ...m, status: nextStatus, updated_at: now };
        }
        return m;
      })
    );
    updateSupabaseModel(id, { status: nextStatus });
  };

  // Delete Model (and its variants)
  const deleteModel = (id: number) => {
    const target = modelsRef.current.find((m) => m.id === id) || models.find((m) => m.id === id);
    if (target?.main_image) {
      deleteFileFromStorage(target.main_image);
    }
    const relatedVariants = (variantsRef.current.length > 0 ? variantsRef.current : variants).filter(
      (v) => v.model_id === id
    );
    relatedVariants.forEach((v) => {
      if (v.image) {
        deleteFileFromStorage(v.image);
      }
    });

    setModels((prev) => prev.filter((m) => m.id !== id));
    setVariants((prev) => prev.filter((v) => v.model_id !== id));
    if (selectedModelId === id) {
      setSelectedModelId(null);
    }
    deleteSupabaseModel(id);
    return { success: true };
  };

  // Category management
  const addCategory = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return { success: false, error: 'Nama kategori tidak boleh kosong.' };
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      return { success: false, error: 'Kategori ini sudah ada.' };
    }
    setCategories((prev) => [...prev, trimmed]);
    createSupabaseCategory(trimmed);
    return { success: true };
  };

  const updateCategory = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return { success: false, error: 'Nama kategori tidak boleh kosong.' };
    if (
      categories.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase() && c.toLowerCase() !== oldName.toLowerCase()
      )
    ) {
      return { success: false, error: 'Kategori dengan nama ini sudah ada.' };
    }
    setCategories((prev) => prev.map((c) => (c === oldName ? trimmed : c)));
    setModels((prev) =>
      prev.map((m) => (m.category_id === oldName ? { ...m, category_id: trimmed } : m))
    );
    updateSupabaseCategory(oldName, trimmed);
    return { success: true };
  };

  const deleteCategory = (name: string) => {
    setCategories((prev) => prev.filter((c) => c !== name));
    deleteSupabaseCategory(name);
    return { success: true };
  };

  // Add Variant (Motif)
  const addVariant = (variantData: {
    model_id: number;
    motif_name: string;
    image: string;
    stock_qty: number;
    selling_price: number;
    hpp?: number;
    status: ProductStatus;
    parentModel?: ProductModel;
  }) => {
    const parentModel =
      variantData.parentModel ||
      modelsRef.current.find((m) => m.id === variantData.model_id) ||
      models.find((m) => m.id === variantData.model_id);

    if (!parentModel) {
      return { success: false, error: 'Model parent tidak ditemukan.' };
    }
    if (!variantData.motif_name.trim()) {
      return { success: false, error: 'Nama Motif wajib diisi.' };
    }

    // Auto-generate Subcode and permanently advance counter
    const code = parentModel.model_code.toUpperCase();
    const subcode = getNextSubcodeForModel(code);
    const parts = subcode.split('-');
    const newSeq = parseInt(parts[1], 10) || 1;

    const allVariants = variantsRef.current.length > 0 ? variantsRef.current : variants;
    const nextId = allVariants.length > 0 ? Math.max(...allVariants.map((v) => v.id)) + 1 : 101;
    const now = new Date().toISOString();

    const newVariant: ProductVariant = {
      id: nextId,
      model_id: parentModel.id,
      sub_code: subcode,
      motif_name: variantData.motif_name.trim(),
      image: variantData.image || parentModel.main_image || '',
      stock_qty: Math.max(0, Number(variantData.stock_qty) || 0),
      selling_price: Math.max(0, Number(variantData.selling_price) || parentModel.default_selling_price || 0),
      hpp: variantData.hpp !== undefined ? Math.max(0, Number(variantData.hpp)) : (parentModel.base_hpp || 95000),
      status: variantData.status || 'Aktif',
      created_at: now,
      updated_at: now,
    };

    variantsRef.current = [newVariant, ...variantsRef.current];
    setVariants((prev) => [newVariant, ...prev]);

    // Permanently advance counter for this model to guarantee no reuse even if deleted/deactivated!
    sequenceCountersRef.current = {
      ...sequenceCountersRef.current,
      [code]: Math.max(sequenceCountersRef.current[code] || 0, newSeq),
    };
    setSequenceCounters((prev) => ({
      ...prev,
      [code]: Math.max(prev[code] || 0, newSeq),
    }));

    createSupabaseVariant(newVariant).then((assignedId) => {
      if (assignedId && assignedId !== nextId) {
        variantsRef.current = variantsRef.current.map((v) => (v.id === nextId ? { ...v, id: assignedId } : v));
        setVariants((prev) => prev.map((v) => (v.id === nextId ? { ...v, id: assignedId } : v)));
      }
    });

    return { success: true, newVariant };
  };

  // Update Variant
  const updateVariant = (id: number, variantData: Partial<Omit<ProductVariant, 'id' | 'model_id' | 'sub_code'>>) => {
    const existing = variantsRef.current.find((v) => v.id === id) || variants.find((v) => v.id === id);
    if (!existing) return { success: false, error: 'Motif tidak ditemukan.' };

    const now = new Date().toISOString();
    variantsRef.current = variantsRef.current.map((v) => {
      if (v.id === id) {
        return {
          ...v,
          ...variantData,
          stock_qty: variantData.stock_qty !== undefined ? Math.max(0, Number(variantData.stock_qty)) : v.stock_qty,
          selling_price: variantData.selling_price !== undefined ? Math.max(0, Number(variantData.selling_price)) : v.selling_price,
          hpp: variantData.hpp !== undefined ? Math.max(0, Number(variantData.hpp)) : v.hpp,
          updated_at: now,
        };
      }
      return v;
    });

    setVariants((prev) =>
      prev.map((v) => {
        if (v.id === id) {
          return {
            ...v,
            ...variantData,
            stock_qty: variantData.stock_qty !== undefined ? Math.max(0, Number(variantData.stock_qty)) : v.stock_qty,
            selling_price: variantData.selling_price !== undefined ? Math.max(0, Number(variantData.selling_price)) : v.selling_price,
            hpp: variantData.hpp !== undefined ? Math.max(0, Number(variantData.hpp)) : v.hpp,
            updated_at: now,
          };
        }
        return v;
      })
    );

    updateSupabaseVariant(id, variantData);

    return { success: true };
  };

  // Delete Variant (Permanen)
  const deleteVariant = (id: number) => {
    const existing = variantsRef.current.find((v) => v.id === id) || variants.find((v) => v.id === id);
    if (!existing) return { success: false, error: 'Motif tidak ditemukan.' };
    if (existing.image) {
      deleteFileFromStorage(existing.image);
    }
    variantsRef.current = variantsRef.current.filter((v) => v.id !== id);
    setVariants((prev) => prev.filter((v) => v.id !== id));
    deleteSupabaseVariant(id);
    return { success: true };
  };

  // Toggle Variant Status
  const toggleVariantStatus = (id: number) => {
    const target = variantsRef.current.find((v) => v.id === id) || variants.find((v) => v.id === id);
    if (!target) return;
    const nextStatus: ProductStatus = target.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    const now = new Date().toISOString();
    variantsRef.current = variantsRef.current.map((v) => (v.id === id ? { ...v, status: nextStatus, updated_at: now } : v));
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id === id) {
          return { ...v, status: nextStatus, updated_at: now };
        }
        return v;
      })
    );
    updateSupabaseVariant(id, { status: nextStatus });
  };

  // Deactivate Variant (Rule 10 & 14)
  const deactivateVariant = (id: number) => {
    const now = new Date().toISOString();
    variantsRef.current = variantsRef.current.map((v) => (v.id === id ? { ...v, status: 'Nonaktif', updated_at: now } : v));
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id === id) {
          return { ...v, status: 'Nonaktif', updated_at: now };
        }
        return v;
      })
    );
    updateSupabaseVariant(id, { status: 'Nonaktif' });
  };

  // Update ready stock
  const updateStockQty = (variantId: number, newStock: number) => {
    const now = new Date().toISOString();
    const cleanStock = Math.max(0, newStock);
    variantsRef.current = variantsRef.current.map((v) => (v.id === variantId ? { ...v, stock_qty: cleanStock, updated_at: now } : v));
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id === variantId) {
          return { ...v, stock_qty: cleanStock, updated_at: now };
        }
        return v;
      })
    );
    updateSupabaseVariant(variantId, { stock_qty: cleanStock });
  };

  // Add stock to variant (e.g. from Barang Datang)
  const addStockToVariant = (variantId: number, addedQty: number) => {
    const target = variantsRef.current.find((v) => v.id === variantId) || variants.find((v) => v.id === variantId);
    if (!target) return;
    const newQty = Math.max(0, (target.stock_qty || 0) + addedQty);
    const now = new Date().toISOString();
    variantsRef.current = variantsRef.current.map((v) => (v.id === variantId ? { ...v, stock_qty: newQty, updated_at: now } : v));
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id === variantId) {
          return { ...v, stock_qty: newQty, updated_at: now };
        }
        return v;
      })
    );
    updateSupabaseVariant(variantId, { stock_qty: newQty });
  };

  // Get all variants belonging to a model
  const getModelVariants = (modelId: number): ProductVariant[] => {
    return variants.filter((v) => v.model_id === modelId);
  };

  // Helper metrics for a model
  const getModelMetrics = (modelId: number) => {
    const modelVars = getModelVariants(modelId);
    const totalMotifs = modelVars.length;
    const totalStock = modelVars.reduce((sum, v) => sum + (v.stock_qty || 0), 0);
    const prices = modelVars.map((v) => v.selling_price).filter((p) => p > 0);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    return { totalMotifs, totalStock, minPrice, maxPrice };
  };

  const resetToDefaultData = () => {
    setModels(INITIAL_MODELS);
    setVariants(INITIAL_VARIANTS);
    setSequenceCounters(INITIAL_COUNTERS);
    localStorage.removeItem(STORAGE_KEYS.MODELS);
    localStorage.removeItem(STORAGE_KEYS.VARIANTS);
    localStorage.removeItem(STORAGE_KEYS.COUNTERS);
  };

  return (
    <ProductContext.Provider
      value={{
        models,
        variants,
        sequenceCounters,
        selectedModelId,
        setSelectedModelId,
        addModel,
        updateModel,
        deleteModel,
        toggleModelStatus,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        getNextSubcodeForModel,
        addVariant,
        updateVariant,
        deleteVariant,
        toggleVariantStatus,
        deactivateVariant,
        updateStockQty,
        addStockToVariant,
        getModelVariants,
        getModelMetrics,
        resetToDefaultData,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProductStore = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProductStore must be used within a ProductProvider');
  }
  return context;
};
