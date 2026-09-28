/**
 * Generates an authentic SVG Data URL of a Delivery Note / Nota Surat Jalan
 * from a batik artisan workshop, with invoice header, item table, and stamps.
 */
export function generateSampleNotaBatik(params: {
  notaNumber: string;
  workshopName: string;
  date: string;
  items: Array<{ motif: string; code: string; qty: number }>;
  totalQty: number;
  receiver: string;
}): string {
  const {
    notaNumber = 'SJ-DANAR-9821',
    workshopName = 'Workshop Batik Danar Solo',
    date = '14 Sep 2026',
    items = [],
    totalQty = 45,
    receiver = 'Budi (Gudang Pusat)',
  } = params;

  const rowsSvg = items
    .slice(0, 5)
    .map(
      (it, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
        <td style="padding: 6px 8px; text-align: center; color: #64748b;">${idx + 1}</td>
        <td style="padding: 6px 8px; font-weight: 600; color: #1e293b;">${it.motif} <span style="font-family: monospace; color: #2563eb; font-size: 10px;">[${it.code}]</span></td>
        <td style="padding: 6px 8px; text-align: right; font-weight: 700; color: #0f172a;">${it.qty} Pcs</td>
        <td style="padding: 6px 8px; color: #16a34a; font-size: 10px; font-weight: 600;">Lolos QC Jahit</td>
      </tr>
    `
    )
    .join('');

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="600" height="780" viewBox="0 0 600 780" style="background:#fcfbf9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <rect width="600" height="780" fill="#ffffff"/>
    <rect x="15" y="15" width="570" height="750" fill="none" stroke="#e2e8f0" stroke-width="2" rx="8"/>
    
    <!-- Top Pattern Header -->
    <rect x="15" y="15" width="570" height="8" fill="#1e3a8a"/>
    
    <!-- Header Content -->
    <g transform="translate(35, 45)">
      <!-- Workshop Title -->
      <text x="0" y="20" font-size="18" font-weight="bold" fill="#0f172a" letter-spacing="0.5">${workshopName.toUpperCase()}</text>
      <text x="0" y="38" font-size="11" fill="#64748b">Sentra Pengrajin Batik Tulis &amp; Cap Halus | Danukusuman, Serengan, Surakarta</text>
      <text x="0" y="52" font-size="10" fill="#94a3b8">Telp: 0271-748992 | WhatsApp: 0812-3344-5566 | Email: produksi@batikdanarsolo.id</text>
      
      <!-- Right Badge -->
      <rect x="390" y="0" width="140" height="52" fill="#eff6ff" stroke="#bfdbfe" rx="6"/>
      <text x="400" y="20" font-size="10" font-weight="bold" fill="#1e40af">SURAT JALAN RESMI</text>
      <text x="400" y="38" font-size="12" font-weight="bold" font-family="monospace" fill="#2563eb">${notaNumber}</text>
    </g>
    
    <line x1="35" y1="115" x2="565" y2="115" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="4 2"/>
    
    <!-- Meta Info Box -->
    <g transform="translate(35, 130)">
      <rect x="0" y="0" width="530" height="72" fill="#f8fafc" stroke="#e2e8f0" rx="6"/>
      
      <text x="15" y="24" font-size="10" font-weight="bold" fill="#64748b">TUJUAN PENGIRIMAN:</text>
      <text x="15" y="42" font-size="12" font-weight="bold" fill="#0f172a">Grosir Batik Abdurrahman (Gudang Solo)</text>
      <text x="15" y="58" font-size="11" fill="#475569">Jl. Slamet Riyadi No. 182, Solo | Telp: (0271) 635241</text>
      
      <text x="330" y="24" font-size="10" font-weight="bold" fill="#64748b">TANGGAL SURAT JALAN:</text>
      <text x="330" y="42" font-size="12" font-weight="bold" fill="#0f172a">${date}</text>
      <text x="330" y="58" font-size="11" fill="#475569">Penerima Gudang: <tspan font-weight="bold">${receiver}</tspan></text>
    </g>
    
    <!-- Table Header -->
    <g transform="translate(35, 220)">
      <rect x="0" y="0" width="530" height="28" fill="#1e293b" rx="4"/>
      <text x="15" y="18" font-size="10" font-weight="bold" fill="#ffffff">NO.</text>
      <text x="60" y="18" font-size="10" font-weight="bold" fill="#ffffff">NAMA MOTIF &amp; MODEL BATIK</text>
      <text x="380" y="18" font-size="10" font-weight="bold" fill="#ffffff" text-anchor="end">JUMLAH PCS</text>
      <text x="440" y="18" font-size="10" font-weight="bold" fill="#ffffff">STATUS QC</text>
    </g>
    
    <!-- Foreign Object for Table Rows HTML -->
    <foreignObject x="35" y="250" width="530" height="260">
      <table xmlns="http://www.w3.org/1999/xhtml" style="width: 100%; border-collapse: collapse;">
        <tbody>
          ${rowsSvg}
        </tbody>
      </table>
    </foreignObject>
    
    <!-- Total Summary Bar -->
    <g transform="translate(35, 520)">
      <rect x="0" y="0" width="530" height="42" fill="#f1f5f9" stroke="#cbd5e1" rx="6"/>
      <text x="20" y="26" font-size="12" font-weight="bold" fill="#334155">TOTAL BARANG DIKIRIM (PCS):</text>
      <text x="510" y="27" font-size="16" font-weight="900" fill="#0f172a" text-anchor="end">${totalQty} PCS</text>
    </g>
    
    <!-- Delivery Notes -->
    <g transform="translate(35, 580)">
      <text x="5" y="15" font-size="10" font-weight="bold" fill="#64748b">CATATAN PENGIRIMAN:</text>
      <text x="5" y="32" font-size="11" fill="#475569">- Barang telah melalui quality check jahit, obras &amp; setrika uap mitra pengrajin.</text>
      <text x="5" y="48" font-size="11" fill="#475569">- Dikemas dalam bal kardus bersegel plastik anti air.</text>
    </g>
    
    <!-- Signatures and Stamp -->
    <g transform="translate(35, 650)">
      <!-- Left: Sender -->
      <text x="40" y="15" font-size="10" font-weight="bold" fill="#475569" text-anchor="middle">Pengirim / Bag. Produksi</text>
      <line x1="10" y1="65" x2="150" y2="65" stroke="#94a3b8" stroke-width="1"/>
      <text x="80" y="80" font-size="10" fill="#64748b" text-anchor="middle">( Mitra Danar Solo )</text>
      
      <!-- Center: Official Stamp -->
      <g transform="translate(200, 5)">
        <circle cx="45" cy="40" r="38" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="5 3" opacity="0.85"/>
        <circle cx="45" cy="40" r="34" fill="none" stroke="#2563eb" stroke-width="1" opacity="0.85"/>
        <text x="45" y="28" font-size="8" font-weight="900" fill="#2563eb" text-anchor="middle" letter-spacing="1">★ WORKSHOP BATIK ★</text>
        <text x="45" y="42" font-size="11" font-weight="bold" fill="#1d4ed8" text-anchor="middle">DANAR SOLO</text>
        <text x="45" y="54" font-size="8" font-weight="bold" fill="#2563eb" text-anchor="middle">TERVERIFIKASI</text>
      </g>
      
      <!-- Right: Warehouse Receiver -->
      <text x="450" y="15" font-size="10" font-weight="bold" fill="#475569" text-anchor="middle">Penerima Staff Gudang</text>
      <line x1="370" y1="65" x2="510" y2="65" stroke="#94a3b8" stroke-width="1"/>
      <text x="440" y="80" font-size="10" fill="#64748b" text-anchor="middle">( ${receiver} )</text>
    </g>
  </svg>
  `;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
