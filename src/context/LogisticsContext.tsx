import React, { createContext, useContext, useState, useEffect } from 'react';
import { LogisticService, LogisticServiceType } from '../types';

interface LogisticsContextType {
  logistics: LogisticService[];
  activeLogistics: LogisticService[];
  addLogistic: (data: Omit<LogisticService, 'id' | 'created_at' | 'updated_at'>) => LogisticService;
  updateLogistic: (id: string, data: Partial<LogisticService>) => void;
  deleteLogistic: (id: string) => void;
  toggleLogisticStatus: (id: string) => void;
  resetToDefaultLogistics: () => void;
}

const STORAGE_KEY = 'grosir_batik_logistics_v1';

export const INITIAL_LOGISTICS: LogisticService[] = [
  {
    id: 'LOG-01',
    name: 'JNE Reguler',
    code: 'JNE-REG',
    service_type: 'Reguler',
    default_cost: 18000,
    is_active: true,
    description: 'Layanan pengiriman reguler standar 2-3 hari kerja antarkota se-Indonesia.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-02',
    name: 'JNE Trucking (JTR)',
    code: 'JNE-JTR',
    service_type: 'Kargo / Trucking',
    default_cost: 65000,
    is_active: true,
    description: 'Pengiriman kargo darat ekonomis untuk paket grosir / partai besar minimal 10 kg.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-03',
    name: 'J&T Express',
    code: 'JNT-EZ',
    service_type: 'Reguler',
    default_cost: 19000,
    is_active: true,
    description: 'Layanan ekspres cepat dengan jangkauan drop point luas hingga kecamatan.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-04',
    name: 'Baraka Sarana Tama Cargo',
    code: 'BARAKA',
    service_type: 'Kargo / Trucking',
    default_cost: 50000,
    is_active: true,
    description: 'Kargo langganan produsen batik & tekstil Solo untuk kirim karung/koli Jawa-Bali-Sumatera.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-05',
    name: 'SiCepat BEST',
    code: 'SICEPAT-BEST',
    service_type: 'Express / Next Day',
    default_cost: 26000,
    is_active: true,
    description: 'Layanan kilat 1 hari sampai (Besok Sampai Tujuan) untuk kebutuhan mendesak.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-06',
    name: 'Sentral Cargo',
    code: 'SENTRAL',
    service_type: 'Kargo / Trucking',
    default_cost: 45000,
    is_active: true,
    description: 'Kargo darat dan udara spesialis kiriman volume besar dengan resi real-time.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-07',
    name: 'Indah Logistik Cargo',
    code: 'INDAH',
    service_type: 'Kargo / Trucking',
    default_cost: 40000,
    is_active: true,
    description: 'Tarif bersahabat untuk kiriman bal-balan tekstil grosir keluar pulau.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'LOG-08',
    name: 'Ambil Sendiri di Gudang',
    code: 'PICKUP',
    service_type: 'Ambil Sendiri',
    default_cost: 0,
    is_active: true,
    description: 'Customer atau utusan kurir mengambil barang langsung ke Gudang Pusat Grosir Batik Abdurrahman Solo.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
];

const LogisticsContext = createContext<LogisticsContextType | undefined>(undefined);

export const LogisticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logistics, setLogistics] = useState<LogisticService[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load logistics from localStorage', e);
    }
    return INITIAL_LOGISTICS;
  });

  // Save to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(logistics));
    } catch (e) {
      console.error('Failed to save logistics to localStorage', e);
    }
  }, [logistics]);

  const activeLogistics = logistics.filter((l) => l.is_active);

  const addLogistic = (data: Omit<LogisticService, 'id' | 'created_at' | 'updated_at'>): LogisticService => {
    const now = new Date().toISOString();
    const newId = `LOG-${String(Date.now()).slice(-4)}`;
    const newService: LogisticService = {
      ...data,
      id: newId,
      created_at: now,
      updated_at: now,
    };
    setLogistics((prev) => [newService, ...prev]);
    return newService;
  };

  const updateLogistic = (id: string, data: Partial<LogisticService>) => {
    const now = new Date().toISOString();
    setLogistics((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...data, updated_at: now } : item))
    );
  };

  const deleteLogistic = (id: string) => {
    setLogistics((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleLogisticStatus = (id: string) => {
    const now = new Date().toISOString();
    setLogistics((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_active: !item.is_active, updated_at: now } : item
      )
    );
  };

  const resetToDefaultLogistics = () => {
    setLogistics(INITIAL_LOGISTICS);
  };

  return (
    <LogisticsContext.Provider
      value={{
        logistics,
        activeLogistics,
        addLogistic,
        updateLogistic,
        deleteLogistic,
        toggleLogisticStatus,
        resetToDefaultLogistics,
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
};

export const useLogisticsStore = (): LogisticsContextType => {
  const ctx = useContext(LogisticsContext);
  if (!ctx) {
    throw new Error('useLogisticsStore must be used within a LogisticsProvider');
  }
  return ctx;
};
