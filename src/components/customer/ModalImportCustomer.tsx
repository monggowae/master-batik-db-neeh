import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Users,
  Check,
  FileText,
} from 'lucide-react';
import { useOrderStore } from '../../context/OrderContext';
import {
  readSpreadsheetFile,
  downloadCustomerTemplate,
  parseCustomerRows,
  ParsedCustomerResult,
} from '../../utils/excelHelper';

interface ModalImportCustomerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (importedCount: number) => void;
}

export const ModalImportCustomer: React.FC<ModalImportCustomerProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { addCustomer } = useOrderStore();

  const [dragActive, setDragActive] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [parsedData, setParsedData] = useState<{
    results: ParsedCustomerResult[];
    validCount: number;
    invalidCount: number;
  } | null>(null);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    setSelectedFileName(file.name);
    setIsReading(true);
    setErrorMessage(null);
    setParsedData(null);

    try {
      const rawRows = await readSpreadsheetFile(file);
      if (rawRows.length === 0) {
        setErrorMessage('File tidak memiliki data baris atau kosong.');
        setIsReading(false);
        return;
      }

      const parsed = parseCustomerRows(rawRows);
      setParsedData(parsed);
    } catch (err: any) {
      console.error('Error reading spreadsheet:', err);
      setErrorMessage(
        err.message || 'Gagal membaca file spreadsheet. Pastikan format file .xlsx, .xls, atau .csv valid.'
      );
    } finally {
      setIsReading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedData || parsedData.validCount === 0) return;

    setIsCommitting(true);
    try {
      let count = 0;
      parsedData.results.forEach((item) => {
        if (item.isValid) {
          addCustomer({
            ...item.customer,
            joined_date: new Date().toISOString(),
          });
          count++;
        }
      });

      onSuccess(count);
      onClose();
    } catch (err: any) {
      console.error('Error importing customers:', err);
      setErrorMessage('Terjadi kesalahan saat menyimpan data customer ke sistem.');
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-2xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Import Data Customer dari Excel / CSV
              </h3>
              <p className="text-xs text-slate-500">
                Upload data massal customer dengan pemetaan kolom otomatis
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
          {/* Step 1: Download Template */}
          <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>1. Unduh Template Baku Terlebih Dahulu</span>
              </p>
              <p className="text-[11px] text-blue-800/80 mt-0.5 max-w-md">
                Gunakan template ini agar nama kolom sesuai dengan tabel customer:
                Nama, Toko, Tier (VIP/Priority/Regular), Status, Telepon, Email, Kota, Alamat.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => downloadCustomerTemplate('xlsx')}
                className="px-3 py-1.5 bg-white hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Template Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => downloadCustomerTemplate('csv')}
                className="px-2.5 py-1.5 bg-white hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 shadow-2xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>.CSV</span>
              </button>
            </div>
          </div>

          {/* Step 2: Upload Area */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1.5 block">
              2. Unggah File Excel atau CSV yang Telah Diisi
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-50/40'
                  : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Upload className="w-8 h-8 mx-auto text-slate-400 mb-2" />
              <p className="text-xs font-semibold text-slate-800">
                {selectedFileName
                  ? `File Terpilih: ${selectedFileName}`
                  : 'Tarik & lepas file Excel (.xlsx / .xls) atau CSV di sini'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Aplikasi otomatis mendeteksi kolom yang cocok dengan tabel
              </p>
              <label className="mt-3.5 inline-block">
                <span className="px-4 py-2 bg-white text-slate-700 text-xs font-bold rounded-xl border border-slate-300 hover:bg-slate-100 cursor-pointer shadow-2xs transition-colors">
                  Pilih File dari Komputer
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Reading State */}
          {isReading && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center text-xs text-slate-600 font-medium animate-pulse">
              Sedang membaca dan memverifikasi kolom data spreadsheet...
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Preview Results Table */}
          {parsedData && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    Hasil Pratinjau Kolom ({parsedData.results.length} baris)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {parsedData.validCount} Valid
                  </span>
                  {parsedData.invalidCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      {parsedData.invalidCount} Tidak Valid
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  Hanya baris valid yang akan disimpan
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                    <tr>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Nama Customer</th>
                      <th className="py-2 px-3">Tier</th>
                      <th className="py-2 px-3">No. Telepon / WA</th>
                      <th className="py-2 px-3">Kota</th>
                      <th className="py-2 px-3">Alamat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedData.results.map((r, idx) => (
                      <tr
                        key={idx}
                        className={r.isValid ? 'hover:bg-slate-50/70' : 'bg-rose-50/30'}
                      >
                        <td className="py-2 px-3 whitespace-nowrap">
                          {r.isValid ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                              <Check className="w-3 h-3 text-emerald-600" />
                              Siap
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600"
                              title={r.errors.join(', ')}
                            >
                              <AlertCircle className="w-3 h-3 text-rose-500" />
                              Error
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {r.customer.name || <span className="text-rose-500 italic">Kosong</span>}
                          {r.customer.store_name && (
                            <span className="block text-[10px] text-slate-400 font-normal">
                              {r.customer.store_name}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              r.customer.tier === 'VIP'
                                ? 'bg-amber-100 text-amber-800'
                                : r.customer.tier === 'Priority'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {r.customer.tier}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-700">
                          {r.customer.phone || <span className="text-rose-500 italic">Kosong</span>}
                        </td>
                        <td className="py-2 px-3 text-slate-700">{r.customer.city || '-'}</td>
                        <td className="py-2 px-3 text-slate-500 truncate max-w-[160px]">
                          {r.customer.address || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 border border-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            id="btn-confirm-import-customers"
            disabled={!parsedData || parsedData.validCount === 0 || isCommitting}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isCommitting
                ? 'Mengimpor...'
                : parsedData
                ? `Impor ${parsedData.validCount} Data Customer`
                : 'Pilih File untuk Diimpor'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
