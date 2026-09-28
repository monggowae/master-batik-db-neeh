import React, { useState } from 'react';
import { X, FileSpreadsheet, Download, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { useProductStore } from '../context/ProductContext';
import { PRESET_BATIK_PATTERNS } from '../data/batikPatterns';
import { readSpreadsheetFile, exportToExcel, exportToCSV } from '../utils/excelHelper';

interface ModalImportExcelProps {
  isOpen: boolean;
  onClose: () => void;
}

const SAMPLE_PRODUCT_DATA = [
  {
    KODE_MODEL: 'KMSF',
    NAMA_MODEL: 'Kemeja Batik Slim Fit',
    KATEGORI: 'Kemeja',
    NAMA_MOTIF: 'Kawung Modern Silver',
    STOK_SIAP_JUAL: 25,
    HARGA_JUAL: 160000,
    HPP: 95000,
  },
  {
    KODE_MODEL: 'HBPD',
    NAMA_MODEL: 'Hem Batik Pendek',
    KATEGORI: 'Hem',
    NAMA_MOTIF: 'Parang Batik Tembaga',
    STOK_SIAP_JUAL: 30,
    HARGA_JUAL: 130000,
    HPP: 75000,
  },
  {
    KODE_MODEL: 'BLW',
    NAMA_MODEL: 'Blouse Batik Wanita',
    KATEGORI: 'Blouse',
    NAMA_MOTIF: 'Mega Mendung Hijau Sage',
    STOK_SIAP_JUAL: 15,
    HARGA_JUAL: 145000,
    HPP: 85000,
  },
];

export const ModalImportExcel: React.FC<ModalImportExcelProps> = ({ isOpen, onClose }) => {
  const { models, addModel, addVariant } = useProductStore();
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownloadTemplate = (format: 'xlsx' | 'csv') => {
    const filename = `Template_Import_Master_Produk_GrosirBatik.${format}`;
    if (format === 'xlsx') {
      exportToExcel(SAMPLE_PRODUCT_DATA, filename, 'Master Produk');
    } else {
      exportToCSV(SAMPLE_PRODUCT_DATA, filename);
    }
  };

  const handleProcessImport = async () => {
    if (!selectedFile) {
      setErrorMessage('Pilih file Excel (.xlsx / .xls) atau CSV terlebih dahulu.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setImportSuccess(null);

    try {
      const rows = await readSpreadsheetFile(selectedFile);
      if (rows.length === 0) {
        setErrorMessage('File spreadsheet kosong atau tidak ada data baris.');
        setIsProcessing(false);
        return;
      }

      let importedVariants = 0;
      let newModelsCreated = 0;

      for (const row of rows) {
        // Helper to match column
        const getCol = (...aliases: string[]) => {
          for (const alias of aliases) {
            const cleanAlias = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
            for (const [k, v] of Object.entries(row)) {
              const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (cleanKey === cleanAlias || cleanKey.includes(cleanAlias)) {
                if (v !== undefined && v !== null) return String(v).trim();
              }
            }
          }
          return '';
        };

        const modelCode = getCol('KODE_MODEL', 'Kode Model', 'Code', 'Kode').toUpperCase();
        const modelName = getCol('NAMA_MODEL', 'Nama Model', 'Model');
        const category = getCol('KATEGORI', 'Kategori', 'Category') || 'Kemeja';
        const motifName = getCol('NAMA_MOTIF', 'Nama Motif', 'Motif');
        const stockQty = parseInt(getCol('STOK_SIAP_JUAL', 'Stok', 'Stock', 'Qty'), 10) || 10;
        const sellingPrice = parseInt(getCol('HARGA_JUAL', 'Harga Jual', 'Price', 'Harga'), 10) || 150000;
        const hpp = parseInt(getCol('HPP', 'Harga Pokok', 'Modal'), 10) || 90000;

        if (!modelCode && !motifName) continue;

        // Check if model already exists
        let targetModel = models.find((m) => m.model_code.toUpperCase() === modelCode);
        if (!targetModel && modelCode && modelName) {
          const createModelRes = addModel({
            model_code: modelCode,
            model_name: modelName,
            category,
            base_hpp: hpp,
            default_selling_price: sellingPrice,
            description: `Model diimpor via Excel (${modelCode})`,
            status: 'Aktif',
          });
          if (createModelRes.success && createModelRes.newModel) {
            targetModel = createModelRes.newModel;
            newModelsCreated++;
          }
        }

        if (!targetModel) {
          targetModel = models[0]; // fallback to first model if none
        }

        if (targetModel && motifName) {
          // Pick image preset
          const randomPreset =
            PRESET_BATIK_PATTERNS[Math.floor(Math.random() * PRESET_BATIK_PATTERNS.length)];

          addVariant({
            model_id: targetModel.id,
            motif_name: motifName,
            image: randomPreset.image,
            stock_qty: stockQty,
            selling_price: sellingPrice,
            hpp,
            status: 'Aktif',
          });
          importedVariants++;
        }
      }

      setIsProcessing(false);
      setImportSuccess(
        `Berhasil mengimpor ${importedVariants} motif batik! ${
          newModelsCreated > 0 ? `(${newModelsCreated} model baru terdaftar)` : ''
        }`
      );

      setTimeout(() => {
        onClose();
        setImportSuccess(null);
        setSelectedFile(null);
      }, 1600);
    } catch (err: any) {
      console.error('Import product error:', err);
      setIsProcessing(false);
      setErrorMessage(err.message || 'Gagal mengimpor data spreadsheet.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Import Master Produk Excel / CSV</h3>
              <p className="text-xs text-slate-500">Bulk upload model dan motif batik via spreadsheet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm">
          {/* Step 1: Download Template */}
          <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-blue-900">Format Template Spreadsheet</p>
              <p className="text-[11px] text-blue-700/90 mt-0.5">
                Unduh format baku Excel/CSV untuk memastikan kolom sesuai struktur relasi.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDownloadTemplate('xlsx')}
                className="px-3 py-1.5 bg-white hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="px-2.5 py-1.5 bg-white hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 shadow-2xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>.CSV</span>
              </button>
            </div>
          </div>

          {/* Step 2: Upload Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files?.[0]) {
                setSelectedFile(e.dataTransfer.files[0]);
              }
            }}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
              dragActive
                ? 'border-blue-500 bg-blue-50/50'
                : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
            }`}
          >
            <Upload className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="text-xs font-semibold text-slate-700">
              {selectedFile ? `File: ${selectedFile.name}` : 'Tarik & lepas file Excel atau CSV di sini'}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">Mendukung format .xlsx, .xls, atau .csv (Maks. 5MB)</p>
            <label className="mt-3 inline-block">
              <span className="px-3 py-1.5 bg-white text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer shadow-2xs">
                Pilih File dari Komputer
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    setSelectedFile(e.target.files[0]);
                  }
                }}
                className="hidden"
              />
            </label>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {importSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{importSuccess}</span>
            </div>
          )}

          {/* Info note */}
          <div className="text-[11px] text-slate-500 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <p className="font-semibold text-slate-700">Aturan Import Master Produk:</p>
            <p>&bull; Kode Model akan dipetakan ke tabel parent `product_models`.</p>
            <p>&bull; Setiap baris motif akan otomatis mendapatkan Subcode sequence unik.</p>
            <p>&bull; Angka stok langsung tercatat sebagai Stok Siap Jual.</p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleProcessImport}
              disabled={isProcessing || !selectedFile}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg shadow-sm shadow-blue-500/20 transition-colors flex items-center gap-2 cursor-pointer"
            >
              {isProcessing ? 'Memproses Spreadsheet...' : 'Proses Import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
