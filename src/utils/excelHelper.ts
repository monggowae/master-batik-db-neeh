import * as XLSX from 'xlsx';
import { Customer, CustomerTier } from '../types';

/**
 * Universal reader for Excel (.xlsx, .xls) and CSV (.csv) files.
 * Returns an array of row objects where keys are column header names.
 */
export async function readSpreadsheetFile(file: File): Promise<Record<string, any>[]> {
  const buffer = await file.arrayBuffer();
  // SheetJS can read binary array buffer of .xlsx, .xls, and UTF-8/plain CSV!
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File spreadsheet kosong atau tidak memiliki lembar kerja (worksheet).');
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, {
    defval: '',
    raw: false, // Formats values as strings so numbers/dates don't get corrupted
  });

  return rows;
}

/**
 * Exports data to an Excel (.xlsx) file and triggers download in the browser.
 */
export function exportToExcel(
  data: Record<string, any>[],
  fileName: string = 'Export_Data.xlsx',
  sheetName: string = 'Sheet1'
) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Exports data to a CSV file and triggers download in the browser.
 */
export function exportToCSV(
  data: Record<string, any>[],
  fileName: string = 'Export_Data.csv'
) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const csvContent = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' }); // BOM for Indonesian Excel UTF-8 support

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

// ==========================================
// CUSTOMER TEMPLATE & COLUMN MATCHER
// ==========================================

export interface CustomerTemplateRow {
  'Nama Customer *': string;
  'Nama Toko': string;
  'Status Tier': string;
  'Status Akun': string;
  'Nomor WhatsApp / Telepon *': string;
  'Email': string;
  'Kota *': string;
  'Alamat Lengkap *': string;
  'Kode Pos': string;
  'Catatan Tambahan': string;
}

export const SAMPLE_CUSTOMER_IMPORT_DATA: CustomerTemplateRow[] = [
  {
    'Nama Customer *': 'Ibu Hj. Siti Rahayu',
    'Nama Toko': 'Batik Rahayu Grosir',
    'Status Tier': 'VIP',
    'Status Akun': 'Aktif',
    'Nomor WhatsApp / Telepon *': '081234567890',
    'Email': 'siti.rahayu@gmail.com',
    'Kota *': 'Semarang',
    'Alamat Lengkap *': 'Jl. Pandanaran No. 45, Mugassari',
    'Kode Pos': '50249',
    'Catatan Tambahan': 'Pelanggan setia order partai besar seragam dinas',
  },
  {
    'Nama Customer *': 'Bapak Hendra Wijaya',
    'Nama Toko': 'Toko Busana Wijaya',
    'Status Tier': 'Priority',
    'Status Akun': 'Aktif',
    'Nomor WhatsApp / Telepon *': '085712349988',
    'Email': 'hendra.wijaya@yahoo.com',
    'Kota *': 'Yogyakarta',
    'Alamat Lengkap *': 'Jl. Malioboro No. 120, Sosromenduran',
    'Kode Pos': '55271',
    'Catatan Tambahan': 'Rutin ambil kemeja slim fit mingguan',
  },
  {
    'Nama Customer *': 'Ibu Dewi Anggraeni',
    'Nama Toko': 'Boutique Dewi Kartini',
    'Status Tier': 'Regular',
    'Status Akun': 'Aktif',
    'Nomor WhatsApp / Telepon *': '081398765432',
    'Email': '',
    'Kota *': 'Surabaya',
    'Alamat Lengkap *': 'Jl. Tunjungan No. 88, Genteng',
    'Kode Pos': '60275',
    'Catatan Tambahan': 'Drop order busana wanita tunik',
  },
];

/**
 * Downloads standard Customer Import Template in .xlsx or .csv
 */
export function downloadCustomerTemplate(format: 'xlsx' | 'csv' = 'xlsx') {
  const fileName = `Template_Import_Customer_GrosirBatik.${format}`;
  if (format === 'xlsx') {
    exportToExcel(SAMPLE_CUSTOMER_IMPORT_DATA, fileName, 'Template Customer');
  } else {
    exportToCSV(SAMPLE_CUSTOMER_IMPORT_DATA, fileName);
  }
}

/**
 * Intelligent Customer Column Extractor
 * Matches headers flexibly (case-insensitive, trims, variations).
 */
export interface ParsedCustomerResult {
  customer: Omit<Customer, 'id' | 'joined_date'>;
  isValid: boolean;
  errors: string[];
  rawRow: Record<string, any>;
}

export function parseCustomerRows(rawRows: Record<string, any>[]): {
  results: ParsedCustomerResult[];
  validCount: number;
  invalidCount: number;
} {
  const results: ParsedCustomerResult[] = rawRows.map((row) => {
    // Helper to find value by possible column aliases
    const findVal = (...aliases: string[]): string => {
      for (const alias of aliases) {
        const normalizedAlias = (alias || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const [key, val] of Object.entries(row || {})) {
          const normalizedKey = (key || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          if (normalizedKey === normalizedAlias || normalizedKey.includes(normalizedAlias)) {
            if (val !== undefined && val !== null) {
              return String(val).trim();
            }
          }
        }
      }
      return '';
    };

    const name = findVal('Nama Customer', 'Nama', 'Customer Name', 'Customer');
    const store_name = findVal('Nama Toko', 'Toko', 'Store', 'Store Name');
    const rawTier = findVal('Status Tier', 'Tier', 'Kategori', 'Level');
    const rawStatus = findVal('Status Akun', 'Status', 'Account Status');
    const phone = findVal('Nomor WhatsApp', 'No Telepon', 'Telepon', 'No HP', 'Phone', 'WA', 'WhatsApp');
    const email = findVal('Email', 'Surel', 'Mail');
    const city = findVal('Kota', 'City', 'Kabupaten');
    const address = findVal('Alamat Lengkap', 'Alamat', 'Address');
    const postal_code = findVal('Kode Pos', 'Postal Code', 'Zip');
    const notes = findVal('Catatan Tambahan', 'Catatan', 'Notes', 'Keterangan');

    const errors: string[] = [];
    if (!name) errors.push('Nama Customer wajib ada');
    if (!phone) errors.push('No WhatsApp / Telepon wajib ada');
    if (!city) errors.push('Kota wajib ada');
    if (!address) errors.push('Alamat Lengkap wajib ada');

    // Normalize Tier
    let tier: CustomerTier = 'Regular';
    const cleanTier = (rawTier || '').toUpperCase();
    if (cleanTier.includes('VIP')) {
      tier = 'VIP';
    } else if (cleanTier.includes('PRIOR')) {
      tier = 'Priority';
    } else {
      tier = 'Regular';
    }

    // Normalize Status
    let status: 'Aktif' | 'Nonaktif' = 'Aktif';
    const cleanStatus = (rawStatus || '').toLowerCase();
    if (cleanStatus.includes('non') || cleanStatus.includes('pasif') || cleanStatus.includes('inact')) {
      status = 'Nonaktif';
    } else {
      status = 'Aktif';
    }

    const customer: Omit<Customer, 'id' | 'joined_date'> = {
      name,
      store_name: store_name || undefined,
      tier,
      phone,
      email: email || undefined,
      city,
      address,
      postal_code: postal_code || '',
      notes: notes || undefined,
      status,
    };

    return {
      customer,
      isValid: errors.length === 0,
      errors,
      rawRow: row,
    };
  });

  const validCount = results.filter((r) => r.isValid).length;
  const invalidCount = results.length - validCount;

  return { results, validCount, invalidCount };
}

// ==========================================
// INCOMING GOODS (BARANG DATANG) TEMPLATE
// ==========================================

export interface IncomingGoodsTemplateRow {
  'No Surat Jalan / Batch': string;
  'Tanggal (YYYY-MM-DD)': string;
  'Mitra Workshop': string;
  'Penerima Gudang': string;
  'No Nota / Surat Jalan Fisik': string;
  'Kode Model': string;
  'Nama Model': string;
  'Kategori': string;
  'Nama Motif': string;
  'Jumlah Masuk (Pcs)': number;
  'HPP per Pcs (Rp)': number;
  'Harga Jual per Pcs (Rp)': number;
  'Catatan': string;
}

export const SAMPLE_INCOMING_GOODS_IMPORT_DATA: IncomingGoodsTemplateRow[] = [
  {
    'No Surat Jalan / Batch': 'BD-2026-0901',
    'Tanggal (YYYY-MM-DD)': new Date().toISOString().slice(0, 10),
    'Mitra Workshop': 'Workshop Pekalongan Barokah',
    'Penerima Gudang': 'Budi Santoso',
    'No Nota / Surat Jalan Fisik': 'SJ-PKL-8821',
    'Kode Model': 'PSMT',
    'Nama Model': 'Pria Slimfit',
    'Kategori': 'Kemeja',
    'Nama Motif': 'Parang Garuda Hitam',
    'Jumlah Masuk (Pcs)': 30,
    'HPP per Pcs (Rp)': 95000,
    'Harga Jual per Pcs (Rp)': 165000,
    'Catatan': 'Bahan katun prima halus',
  },
  {
    'No Surat Jalan / Batch': 'BD-2026-0901',
    'Tanggal (YYYY-MM-DD)': new Date().toISOString().slice(0, 10),
    'Mitra Workshop': 'Workshop Pekalongan Barokah',
    'Penerima Gudang': 'Budi Santoso',
    'No Nota / Surat Jalan Fisik': 'SJ-PKL-8821',
    'Kode Model': 'PSMT',
    'Nama Model': 'Pria Slimfit',
    'Kategori': 'Kemeja',
    'Nama Motif': 'Mega Mendung Biru',
    'Jumlah Masuk (Pcs)': 20,
    'HPP per Pcs (Rp)': 95000,
    'Harga Jual per Pcs (Rp)': 165000,
    'Catatan': 'Lengan panjang',
  },
  {
    'No Surat Jalan / Batch': 'BD-2026-0902',
    'Tanggal (YYYY-MM-DD)': new Date().toISOString().slice(0, 10),
    'Mitra Workshop': 'Batik Semar Solo Craft',
    'Penerima Gudang': 'Ahmad Fauzi',
    'No Nota / Surat Jalan Fisik': 'SJ-SLO-4412',
    'Kode Model': 'TUNIK',
    'Nama Model': 'Tunik Modern Solo',
    'Kategori': 'Tunik',
    'Nama Motif': 'Kawung Sekar Arum',
    'Jumlah Masuk (Pcs)': 25,
    'HPP per Pcs (Rp)': 110000,
    'Harga Jual per Pcs (Rp)': 185000,
    'Catatan': 'Model baru kloter perdana',
  },
];

export function downloadIncomingGoodsTemplate(format: 'xlsx' | 'csv' = 'xlsx') {
  const fileName = `Template_Import_Barang_Datang_${new Date().toISOString().slice(0, 10)}`;
  if (format === 'xlsx') {
    exportToExcel(SAMPLE_INCOMING_GOODS_IMPORT_DATA, fileName, 'Template Barang Datang');
  } else {
    exportToCSV(SAMPLE_INCOMING_GOODS_IMPORT_DATA, fileName);
  }
}
