import { ProductModel, ProductVariant, ModelSequenceCounter, IncomingGoods } from '../types';
import { generateSampleNotaBatik } from '../utils/notaGenerator';
import {
  generateKawungPattern,
  generateParangPattern,
  generateMegaMendungPattern,
  generateSekarJagadPattern,
  generateLerengPattern,
  generateTruntumPattern,
  generateSidomuktiPattern,
  generateTambalPattern,
  generateCeplokPattern,
  generateGurdaPattern,
  generateModelImage,
  DEFAULT_BATIK_IMAGE,
} from './batikPatterns';

export const INITIAL_MODELS: ProductModel[] = [
  {
    id: 1,
    model_code: 'KMSF',
    model_name: 'Kemeja Batik Slim Fit',
    category_id: 'Kemeja',
    description: 'Kemeja batik slim fit dengan bahan katun primisima premium dan motif khas nusantara. Potongan modern rapi untuk acara formal maupun semi-formal.',
    main_image: generateModelImage('Kemeja Batik Slim Fit', 'Kemeja', '#1E3A8A'),
    base_price: 155000,
    base_hpp: 95000,
    status: 'Aktif',
    created_at: '2026-01-10T08:30:00Z',
    updated_at: '2026-09-12T14:20:00Z',
  },
  {
    id: 2,
    model_code: 'HBPD',
    model_name: 'Hem Batik Pendek',
    category_id: 'Hem',
    description: 'Hem batik lengan pendek bahan katun adem berpori mikro, jahitan dobel stik presisi, nyaman digunakan harian di iklim tropis.',
    main_image: generateModelImage('Hem Batik Pendek', 'Hem', '#065F46'),
    base_price: 125000,
    base_hpp: 75000,
    status: 'Aktif',
    created_at: '2026-01-14T09:00:00Z',
    updated_at: '2026-09-11T16:00:00Z',
  },
  {
    id: 3,
    model_code: 'BLW',
    model_name: 'Blouse Batik Wanita',
    category_id: 'Blouse',
    description: 'Blouse batik wanita modern dengan aksen kerah shanghai dan kancing bungkus eksklusif, cocok untuk busana kantor dan resepsi.',
    main_image: generateModelImage('Blouse Batik Wanita', 'Blouse', '#831843'),
    base_price: 140000,
    base_hpp: 85000,
    status: 'Aktif',
    created_at: '2026-02-01T10:00:00Z',
    updated_at: '2026-09-10T11:45:00Z',
  },
  {
    id: 4,
    model_code: 'OBW',
    model_name: 'Outer Batik Wanita',
    category_id: 'Outer',
    description: 'Outerwear batik wanita model loose fit tanpa kancing, aksen drapery jatuh elegan dengan sentuhan motif klasik kontemporer.',
    main_image: generateModelImage('Outer Batik Wanita', 'Outer', '#78350F'),
    base_price: 160000,
    base_hpp: 98000,
    status: 'Aktif',
    created_at: '2026-02-15T13:15:00Z',
    updated_at: '2026-09-08T09:30:00Z',
  },
  {
    id: 5,
    model_code: 'BCT',
    model_name: 'Batik Casual',
    category_id: 'Casual',
    description: 'Koleksi batik casual pria berpotongan santai dengan palet warna modern kekinian untuk hangout dan weekend activity.',
    main_image: generateModelImage('Batik Casual', 'Casual', '#312E81'),
    base_price: 135000,
    base_hpp: 80000,
    status: 'Aktif',
    created_at: '2026-03-01T08:00:00Z',
    updated_at: '2026-09-09T17:00:00Z',
  },
  {
    id: 6,
    model_code: 'KMKL',
    model_name: 'Kemeja Motif Klasik Regular',
    category_id: 'Kemeja',
    description: 'Model kemeja klasik edisi terdahulu dengan siluet regular fit lapis furing sutra sintetis. Saat ini tidak diproduksi batch baru.',
    main_image: generateModelImage('Kemeja Klasik Regular', 'Kemeja', '#475569'),
    base_price: 150000,
    base_hpp: 90000,
    status: 'Nonaktif',
    created_at: '2025-11-20T11:00:00Z',
    updated_at: '2026-08-01T10:00:00Z',
  },
];

// Helper to build realistic variants for KMSF (30 motifs total, 542 pcs stock)
function buildKMSFVariants(): ProductVariant[] {
  const motifs = [
    { name: 'Kawung Coklat', img: generateKawungPattern('#3E2723', '#D7CCC8', '#BCAAA4'), stock: 20, price: 150000, status: 'Aktif' as const },
    { name: 'Parang Biru', img: generateParangPattern('#0F172A', '#38BDF8', '#0284C7'), stock: 35, price: 150000, status: 'Aktif' as const },
    { name: 'Mega Mendung', img: generateMegaMendungPattern('#091E3A', '#2563EB', '#60A5FA', '#BFDBFE'), stock: 18, price: 150000, status: 'Aktif' as const },
    { name: 'Sekar Jagad', img: generateSekarJagadPattern('#451A03', '#F59E0B', '#10B981'), stock: 25, price: 150000, status: 'Aktif' as const },
    { name: 'Lereng Hitam', img: generateLerengPattern('#18181B', '#EAB308', '#A16207'), stock: 31, price: 150000, status: 'Aktif' as const },
    { name: 'Truntum Emas', img: generateTruntumPattern('#1E1B4B', '#F59E0B', '#FEF08A'), stock: 22, price: 160000, status: 'Aktif' as const },
    { name: 'Sidomukti Klasik', img: generateSidomuktiPattern('#4C0519', '#FBBF24', '#881337'), stock: 16, price: 165000, status: 'Aktif' as const },
    { name: 'Tambal Pesisir', img: generateTambalPattern('#14532D', '#FBBF24', '#78350F'), stock: 28, price: 150000, status: 'Aktif' as const },
    { name: 'Gurda Merah', img: generateGurdaPattern('#831843', '#F59E0B', '#FB923C'), stock: 15, price: 160000, status: 'Aktif' as const },
    { name: 'Ceplok Indigo', img: generateCeplokPattern('#064E3B', '#2DD4BF', '#FEF3C7'), stock: 40, price: 150000, status: 'Aktif' as const },
    { name: 'Kawung Picis Emas', img: generateKawungPattern('#271708', '#F59E0B', '#FEF3C7'), stock: 24, price: 155000, status: 'Aktif' as const },
    { name: 'Parang Kusumo Silver', img: generateParangPattern('#1E293B', '#CBD5E1', '#64748B'), stock: 19, price: 150000, status: 'Aktif' as const },
    { name: 'Mega Mendung Crimson', img: generateMegaMendungPattern('#1C0D13', '#DC2626', '#EF4444', '#FCA5A5'), stock: 14, price: 155000, status: 'Aktif' as const },
    { name: 'Sekar Arum Manis', img: generateSekarJagadPattern('#1E3A8A', '#38BDF8', '#93C5FD'), stock: 21, price: 150000, status: 'Aktif' as const },
    { name: 'Lereng Cantel Sogan', img: generateLerengPattern('#3E2723', '#D97706', '#92400E'), stock: 17, price: 150000, status: 'Aktif' as const },
    { name: 'Truntum Garuda Mulia', img: generateTruntumPattern('#312E81', '#E0E7FF', '#C7D2FE'), stock: 12, price: 165000, status: 'Aktif' as const },
    { name: 'Sidoluhur Keraton', img: generateSidomuktiPattern('#14532D', '#4ADE80', '#166534'), stock: 20, price: 160000, status: 'Aktif' as const },
    { name: 'Pring Sedapur Hijau', img: generateTambalPattern('#064E3B', '#A7F3D0', '#047857'), stock: 26, price: 150000, status: 'Aktif' as const },
    { name: 'Ceplok Kasatriyan', img: generateCeplokPattern('#4A044E', '#F472B6', '#FDF2F8'), stock: 18, price: 150000, status: 'Aktif' as const },
    { name: 'Wahyu Tumurun Coklat', img: generateKawungPattern('#451A03', '#FDE68A', '#D97706'), stock: 15, price: 170000, status: 'Aktif' as const },
    { name: 'Parang Klitik Navy', img: generateParangPattern('#0C4A6E', '#7DD3FC', '#0284C7'), stock: 23, price: 150000, status: 'Aktif' as const },
    { name: 'Semen Rante Emas', img: generateSekarJagadPattern('#713F12', '#FDE047', '#EAB308'), stock: 16, price: 155000, status: 'Aktif' as const },
    { name: 'Mega Mendung Tosca', img: generateMegaMendungPattern('#042F2E', '#14B8A6', '#2DD4BF', '#CCFBF1'), stock: 19, price: 150000, status: 'Aktif' as const },
    { name: 'Udan Liris Multi', img: generateLerengPattern('#1C1917', '#A8A29E', '#E7E5E4'), stock: 22, price: 150000, status: 'Aktif' as const },
    { name: 'Ganggeng Segara', img: generateCeplokPattern('#1E3A8A', '#60A5FA', '#DBEAFE'), stock: 11, price: 150000, status: 'Aktif' as const },
    { name: 'Alas-Alasan Hutan', img: generateTambalPattern('#365314', '#BEF264', '#4D7C0F'), stock: 13, price: 150000, status: 'Aktif' as const },
    { name: 'Sawat Penganten', img: generateGurdaPattern('#701A75', '#F472B6', '#FDF4FF'), stock: 17, price: 165000, status: 'Aktif' as const },
    { name: 'Bondhet Klasik Solo', img: generateKawungPattern('#292524', '#D6D3D1', '#78716C'), stock: 14, price: 150000, status: 'Aktif' as const },
    { name: 'Nitik Karawitan', img: generateTruntumPattern('#431407', '#FED7AA', '#FB923C'), stock: 10, price: 160000, status: 'Aktif' as const },
    { name: 'Asih Sekar Kenanga', img: generateSekarJagadPattern('#500724', '#FBCFE8', '#BE185D'), stock: 9, price: 155000, status: 'Nonaktif' as const },
  ];

  return motifs.map((m, idx) => {
    const seq = idx + 1;
    const padded = String(seq).padStart(2, '0');
    return {
      id: 100 + seq,
      model_id: 1,
      sub_code: `KMSF-${padded}`,
      motif_name: m.name,
      image: m.img,
      stock_qty: m.stock,
      selling_price: m.price,
      hpp: 95000,
      status: m.status,
      created_at: `2026-01-10T09:${String(seq).padStart(2, '0')}:00Z`,
      updated_at: `2026-09-12T14:20:00Z`,
    };
  });
}

function buildHBPDVariants(): ProductVariant[] {
  const motifs = [
    { name: 'Parang Rusak Barong', img: generateParangPattern('#1E293B', '#38BDF8', '#0284C7'), stock: 32, price: 125000 },
    { name: 'Kawung Seno Klasik', img: generateKawungPattern('#3E2723', '#D7CCC8', '#BCAAA4'), stock: 24, price: 125000 },
    { name: 'Mega Mendung Cirebon', img: generateMegaMendungPattern('#091E3A', '#2563EB', '#60A5FA', '#BFDBFE'), stock: 28, price: 125000 },
    { name: 'Sekar Melati Manis', img: generateSekarJagadPattern('#451A03', '#F59E0B', '#10B981'), stock: 21, price: 125000 },
    { name: 'Lereng Baron Solo', img: generateLerengPattern('#18181B', '#EAB308', '#A16207'), stock: 19, price: 130000 },
    { name: 'Sidomukti Keraton', img: generateSidomuktiPattern('#4C0519', '#FBBF24', '#881337'), stock: 22, price: 135000 },
    { name: 'Tambal Batik Pesisir', img: generateTambalPattern('#14532D', '#FBBF24', '#78350F'), stock: 25, price: 125000 },
    { name: 'Ceplok Sriwedari', img: generateCeplokPattern('#064E3B', '#2DD4BF', '#FEF3C7'), stock: 30, price: 125000 },
    { name: 'Truntum Kuncoro', img: generateTruntumPattern('#1E1B4B', '#F59E0B', '#FEF08A'), stock: 16, price: 130000 },
    { name: 'Gurda Garuda Nusantara', img: generateGurdaPattern('#831843', '#F59E0B', '#FB923C'), stock: 18, price: 135000 },
    { name: 'Kawung Kembang Putih', img: generateKawungPattern('#1E293B', '#F8FAFC', '#94A3B8'), stock: 20, price: 125000 },
    { name: 'Parang Kusumo Navy', img: generateParangPattern('#0F172A', '#60A5FA', '#1D4ED8'), stock: 15, price: 125000 },
    { name: 'Mega Mendung Orange Sunset', img: generateMegaMendungPattern('#292524', '#F97316', '#FB923C', '#FED7AA'), stock: 14, price: 125000 },
    { name: 'Sekar Arum Sari', img: generateSekarJagadPattern('#312E81', '#818CF8', '#C7D2FE'), stock: 23, price: 125000 },
    { name: 'Lereng Parang Seling', img: generateLerengPattern('#262626', '#F59E0B', '#D97706'), stock: 17, price: 125000 },
    { name: 'Wahyu Tumurun Agung', img: generateSidomuktiPattern('#3B0764', '#E9D5FF', '#C084FC'), stock: 21, price: 130000 },
    { name: 'Tambal Madura Eksotis', img: generateTambalPattern('#7F1D1D', '#FCA5A5', '#EF4444'), stock: 19, price: 125000 },
    { name: 'Ganggeng Samudra Hitam', img: generateCeplokPattern('#022C22', '#6EE7B7', '#A7F3D0'), stock: 12, price: 125000 },
  ];

  return motifs.map((m, idx) => {
    const seq = idx + 1;
    const padded = String(seq).padStart(2, '0');
    return {
      id: 200 + seq,
      model_id: 2,
      sub_code: `HBPD-${padded}`,
      motif_name: m.name,
      image: m.img,
      stock_qty: m.stock,
      selling_price: m.price,
      hpp: 75000,
      status: 'Aktif' as const,
      created_at: `2026-01-14T10:${String(seq).padStart(2, '0')}:00Z`,
      updated_at: `2026-09-11T16:00:00Z`,
    };
  });
}

function buildBLWVariants(): ProductVariant[] {
  const motifs = [
    { name: 'Mega Mendung Lavender', img: generateMegaMendungPattern('#3B0764', '#A855F7', '#C084FC', '#F3E8FF'), stock: 24, price: 140000 },
    { name: 'Kawung Coklat Manis', img: generateKawungPattern('#451A03', '#FDE68A', '#D97706'), stock: 22, price: 140000 },
    { name: 'Sekar Jagad Pastel', img: generateSekarJagadPattern('#831843', '#F472B6', '#FCE7F3'), stock: 20, price: 140000 },
    { name: 'Parang Gondosuli', img: generateParangPattern('#1E293B', '#F472B6', '#DB2777'), stock: 18, price: 145000 },
    { name: 'Truntum Pengantin', img: generateTruntumPattern('#701A75', '#FDE047', '#FEF08A'), stock: 25, price: 150000 },
    { name: 'Sidomukti Mawar', img: generateSidomuktiPattern('#4C0519', '#FB7185', '#FDA4AF'), stock: 19, price: 145000 },
    { name: 'Ceplok Kembang Asih', img: generateCeplokPattern('#064E3B', '#34D399', '#D1FAE5'), stock: 23, price: 140000 },
    { name: 'Lereng Seling Kenanga', img: generateLerengPattern('#18181B', '#FBBF24', '#F59E0B'), stock: 17, price: 140000 },
    { name: 'Tambal Cantik Kebaya', img: generateTambalPattern('#14532D', '#FDE047', '#84CC16'), stock: 21, price: 140000 },
    { name: 'Gurda Ratu Solo', img: generateGurdaPattern('#831843', '#F59E0B', '#FB923C'), stock: 16, price: 145000 },
    { name: 'Parang Curigo Tosca', img: generateParangPattern('#0F766E', '#5EEAD4', '#14B8A6'), stock: 22, price: 140000 },
    { name: 'Kawung Putri Domas', img: generateKawungPattern('#701A75', '#F9A8D4', '#FDF2F8'), stock: 21, price: 140000 },
  ];

  return motifs.map((m, idx) => {
    const seq = idx + 1;
    const padded = String(seq).padStart(2, '0');
    return {
      id: 300 + seq,
      model_id: 3,
      sub_code: `BLW-${padded}`,
      motif_name: m.name,
      image: m.img,
      stock_qty: m.stock,
      selling_price: m.price,
      hpp: 85000,
      status: 'Aktif' as const,
      created_at: `2026-02-01T11:${String(seq).padStart(2, '0')}:00Z`,
      updated_at: `2026-09-10T11:45:00Z`,
    };
  });
}

function buildOBWVariants(): ProductVariant[] {
  const motifs = [
    { name: 'Parang Rusak Hitam Gold', img: generateParangPattern('#18181B', '#F59E0B', '#CA8A04'), stock: 25, price: 180000 },
    { name: 'Kawung Ageng Etnik', img: generateKawungPattern('#292524', '#E7E5E4', '#A8A29E'), stock: 20, price: 180000 },
    { name: 'Mega Mendung Sapphire', img: generateMegaMendungPattern('#0F172A', '#0284C7', '#38BDF8', '#BAE6FD'), stock: 18, price: 185000 },
    { name: 'Sekar Jagad Royal', img: generateSekarJagadPattern('#3B0764', '#C084FC', '#E9D5FF'), stock: 22, price: 180000 },
    { name: 'Lereng Sogan Keraton', img: generateLerengPattern('#451A03', '#FBBF24', '#D97706'), stock: 19, price: 180000 },
    { name: 'Truntum Malam Elegan', img: generateTruntumPattern('#172554', '#FDE047', '#93C5FD'), stock: 15, price: 190000 },
    { name: 'Sidomukti Pesta', img: generateSidomuktiPattern('#4C0519', '#FBBF24', '#991B1B'), stock: 17, price: 185000 },
    { name: 'Tambal Wayang Pesisir', img: generateTambalPattern('#14532D', '#FDE047', '#78350F'), stock: 21, price: 180000 },
    { name: 'Ceplok Garis Miring', img: generateCeplokPattern('#042F2E', '#2DD4BF', '#CCFBF1'), stock: 16, price: 180000 },
    { name: 'Gurda Mahkota Merah', img: generateGurdaPattern('#831843', '#FB7185', '#F43F5E'), stock: 17, price: 185000 },
  ];

  return motifs.map((m, idx) => {
    const seq = idx + 1;
    const padded = String(seq).padStart(2, '0');
    return {
      id: 400 + seq,
      model_id: 4,
      sub_code: `OBW-${padded}`,
      motif_name: m.name,
      image: m.img,
      stock_qty: m.stock,
      selling_price: m.price,
      hpp: 98000,
      status: 'Aktif' as const,
      created_at: `2026-02-15T14:${String(seq).padStart(2, '0')}:00Z`,
      updated_at: `2026-09-08T09:30:00Z`,
    };
  });
}

function buildBCTVariants(): ProductVariant[] {
  const motifs = [
    { name: 'Batik Abstrak Indigo', img: generateParangPattern('#1E3A8A', '#60A5FA', '#3B82F6'), stock: 24, price: 135000 },
    { name: 'Kawung Minimalis Abu', img: generateKawungPattern('#27272A', '#D4D4D8', '#A1A1AA'), stock: 20, price: 135000 },
    { name: 'Mega Mendung Cyan Breeze', img: generateMegaMendungPattern('#083344', '#06B6D4', '#22D3EE', '#CFFAFE'), stock: 18, price: 135000 },
    { name: 'Batik Geometris Olive', img: generateTambalPattern('#365314', '#A3E635', '#4D7C0F'), stock: 22, price: 135000 },
    { name: 'Lereng Kontemporer', img: generateLerengPattern('#18181B', '#F59E0B', '#713F12'), stock: 17, price: 140000 },
    { name: 'Ceplok Modern Terracotta', img: generateCeplokPattern('#7C2D12', '#FB923C', '#FFEDD5'), stock: 21, price: 135000 },
    { name: 'Truntum Casual Navy', img: generateTruntumPattern('#1E1B4B', '#818CF8', '#E0E7FF'), stock: 16, price: 135000 },
    { name: 'Sekar Jagad Urban', img: generateSekarJagadPattern('#1E293B', '#38BDF8', '#7DD3FC'), stock: 19, price: 135000 },
    { name: 'Parang Casual Sand', img: generateParangPattern('#451A03', '#FDE68A', '#D97706'), stock: 15, price: 135000 },
    { name: 'Ganggeng Tropis Mustard', img: generateTambalPattern('#713F12', '#FDE047', '#CA8A04'), stock: 18, price: 135000 },
    { name: 'Ceplok Kotak Minimalis', img: generateCeplokPattern('#064E3B', '#6EE7B7', '#A7F3D0'), stock: 14, price: 135000 },
    { name: 'Batik Daun Keladi', img: generateSekarJagadPattern('#14532D', '#86EFAC', '#4ADE80'), stock: 15, price: 135000 },
    { name: 'Parang Garis Monokrom', img: generateParangPattern('#09090B', '#E4E4E7', '#71717A'), stock: 16, price: 135000 },
    { name: 'Mega Mendung Sunset Glow', img: generateMegaMendungPattern('#431407', '#FB923C', '#FDBA74', '#FFEDD5'), stock: 13, price: 135000 },
    { name: 'Kawung Arum Dalu', img: generateKawungPattern('#312E81', '#C7D2FE', '#A5B4FC'), stock: 17, price: 135000 },
  ];

  return motifs.map((m, idx) => {
    const seq = idx + 1;
    const padded = String(seq).padStart(2, '0');
    return {
      id: 500 + seq,
      model_id: 5,
      sub_code: `BCT-${padded}`,
      motif_name: m.name,
      image: m.img,
      stock_qty: m.stock,
      selling_price: m.price,
      hpp: 80000,
      status: 'Aktif' as const,
      created_at: `2026-03-01T09:${String(seq).padStart(2, '0')}:00Z`,
      updated_at: `2026-09-09T17:00:00Z`,
    };
  });
}

function buildKMKLVariants(): ProductVariant[] {
  const motifs = [
    { name: 'Parang Rusak Klasik', img: generateParangPattern('#1C1917', '#A8A29E', '#78716C'), stock: 12, price: 130000 },
    { name: 'Kawung Solo Tradisi', img: generateKawungPattern('#292524', '#D6D3D1', '#A8A29E'), stock: 15, price: 130000 },
    { name: 'Truntum Kuno Sogan', img: generateTruntumPattern('#1C1917', '#FBBF24', '#D97706'), stock: 10, price: 130000 },
    { name: 'Sekar Mulyo Antik', img: generateSekarJagadPattern('#292524', '#CA8A04', '#EAB308'), stock: 8, price: 130000 },
  ];

  return motifs.map((m, idx) => {
    const seq = idx + 1;
    const padded = String(seq).padStart(2, '0');
    return {
      id: 600 + seq,
      model_id: 6,
      sub_code: `KMKL-${padded}`,
      motif_name: m.name,
      image: m.img,
      stock_qty: m.stock,
      selling_price: m.price,
      hpp: 90000,
      status: 'Nonaktif' as const,
      created_at: `2025-11-20T12:${String(seq).padStart(2, '0')}:00Z`,
      updated_at: `2026-08-01T10:00:00Z`,
    };
  });
}

export const INITIAL_VARIANTS: ProductVariant[] = [
  ...buildKMSFVariants(),
  ...buildHBPDVariants(),
  ...buildBLWVariants(),
  ...buildOBWVariants(),
  ...buildBCTVariants(),
  ...buildKMKLVariants(),
];

export const INITIAL_COUNTERS: ModelSequenceCounter = {
  KMSF: 30,
  HBPD: 18,
  BLW: 12,
  OBW: 10,
  BCT: 15,
  KMKL: 4,
};

export const INITIAL_INCOMING_GOODS: IncomingGoods[] = [
  {
    id: 'INB-20260914-001',
    date: '2026-09-14',
    batch_code: 'PO-SOLO-0914',
    workshop_name: 'Workshop Batik Danar Solo',
    received_by: 'Budi Santoso (Staff Gudang)',
    status: 'MENUNGGU_VERIFIKASI',
    notes: 'Kirim kloter 1 kemeja slimfit untuk restock etalase promo.',
    receipt_number: 'SJ-DANAR-9812',
    receipt_image: generateSampleNotaBatik({
      notaNumber: 'SJ-DANAR-9812',
      workshopName: 'Workshop Batik Danar Solo',
      date: '14 Sep 2026',
      totalQty: 45,
      receiver: 'Budi Santoso (Gudang Solo)',
      items: [
        { motif: 'Parang Rusak Emas', code: 'KMSF-01', qty: 20 },
        { motif: 'Mega Mendung Biru Laut', code: 'KMSF-02', qty: 15 },
        { motif: 'Kawung Prabu Sogan', code: 'KMSF-03', qty: 10 },
      ],
    }),
    total_qty: 45,
    created_at: '2026-09-14T08:30:00Z',
    items: [
      {
        model_id: 1,
        model_code: 'KMSF',
        model_name: 'Kemeja Batik Slim Fit',
        variant_id: 101,
        sub_code: 'KMSF-01',
        motif_name: 'Parang Rusak Emas',
        image: INITIAL_VARIANTS[0]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 20,
        hpp_cost: 95000,
        notes: 'Kain primisima halus, jahitan rapi grade A',
      },
      {
        model_id: 1,
        model_code: 'KMSF',
        model_name: 'Kemeja Batik Slim Fit',
        variant_id: 102,
        sub_code: 'KMSF-02',
        motif_name: 'Mega Mendung Biru Laut',
        image: INITIAL_VARIANTS[1]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 15,
        hpp_cost: 95000,
        notes: 'Warna cerah solid',
      },
      {
        model_id: 1,
        model_code: 'KMSF',
        model_name: 'Kemeja Batik Slim Fit',
        variant_id: 103,
        sub_code: 'KMSF-03',
        motif_name: 'Kawung Prabu Sogan',
        image: INITIAL_VARIANTS[2]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 10,
        hpp_cost: 95000,
        notes: 'Motif klasik sogan',
      },
    ],
  },
  {
    id: 'INB-20260913-002',
    date: '2026-09-13',
    batch_code: 'PO-PKL-0913',
    workshop_name: 'Sentra Batik Pekalongan Jaya',
    received_by: 'Siti Aminah (QC Gudang)',
    status: 'MENUNGGU_VERIFIKASI',
    notes: 'Restock hem pria katun prima.',
    total_qty: 35,
    created_at: '2026-09-13T14:15:00Z',
    items: [
      {
        model_id: 2,
        model_code: 'HBPD',
        model_name: 'Hem Batik Pria Lengan Pendek',
        variant_id: 201,
        sub_code: 'HBPD-01',
        motif_name: 'Sidomukti Klasik',
        image: INITIAL_VARIANTS[30]?.image || INITIAL_VARIANTS[0]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 20,
        hpp_cost: 85000,
        notes: 'Kondisi lengkap dengan hangtag',
      },
      {
        model_id: 2,
        model_code: 'HBPD',
        model_name: 'Hem Batik Pria Lengan Pendek',
        variant_id: 202,
        sub_code: 'HBPD-02',
        motif_name: 'Sekar Jagad Keraton',
        image: INITIAL_VARIANTS[31]?.image || INITIAL_VARIANTS[1]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 15,
        hpp_cost: 85000,
        notes: 'Siap display',
      },
    ],
  },
  {
    id: 'INB-20260910-003',
    date: '2026-09-10',
    batch_code: 'PO-YOG-0910',
    workshop_name: 'Mitra Pengrajin Jogja Kasongan',
    received_by: 'Budi Santoso (Staff Gudang)',
    status: 'DITERIMA',
    accepted_at: '2026-09-10T16:20:00Z',
    accepted_by: 'Admin Gudang',
    accepted_option: 'MASUK_STOK_JUAL',
    notes: 'Blouse wanita batch 1 sudah lolos QC.',
    total_qty: 30,
    created_at: '2026-09-10T11:00:00Z',
    items: [
      {
        model_id: 3,
        model_code: 'BLW',
        model_name: 'Blouse Batik Wanita Lengan Terompet',
        variant_id: 301,
        sub_code: 'BLW-01',
        motif_name: 'Parang Kusumo Pastel',
        image: INITIAL_VARIANTS[48]?.image || INITIAL_VARIANTS[0]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 15,
        hpp_cost: 110000,
        notes: 'Lolos sortir',
      },
      {
        model_id: 3,
        model_code: 'BLW',
        model_name: 'Blouse Batik Wanita Lengan Terompet',
        variant_id: 302,
        sub_code: 'BLW-02',
        motif_name: 'Mega Mendung Rose Lilac',
        image: INITIAL_VARIANTS[49]?.image || INITIAL_VARIANTS[1]?.image || DEFAULT_BATIK_IMAGE,
        qty_received: 15,
        hpp_cost: 110000,
        notes: 'Lolos sortir',
      },
    ],
  },
];
