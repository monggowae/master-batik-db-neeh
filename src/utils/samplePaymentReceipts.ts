// Utility to generate authentic sample Indonesian bank transfer receipt data URLs for quick testing

export const generateSampleReceipt = (
  type: 'BCA' | 'MANDIRI' | 'QRIS',
  orderId: string,
  amount: number,
  customerName: string
): string => {
  const dateStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const refNo = `${type}-${Math.floor(100000000 + Math.random() * 900000000)}`;

  let headerBg = '#005bac'; // BCA blue
  let headerText = 'BCA mobile - m-Transfer';
  let subText = 'TRANSFER BERHASIL';

  if (type === 'MANDIRI') {
    headerBg = '#003d79';
    headerText = 'Livin\' by Mandiri';
    subText = 'TRANSFER KE REKENING BERHASIL';
  } else if (type === 'QRIS') {
    headerBg = '#cb1c2b';
    headerText = 'QRIS NASIONAL';
    subText = 'PEMBAYARAN QRIS SUKSES';
  }

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" width="400" height="520">
  <rect width="400" height="520" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
  
  <!-- Header -->
  <path d="M0 16 C0 7 7 0 16 0 L384 0 C393 0 400 7 400 16 L400 80 L0 80 Z" fill="${headerBg}"/>
  <text x="20" y="38" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="16" font-weight="bold">${headerText}</text>
  <text x="20" y="60" fill="#93c5fd" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="11" font-weight="600">${subText}</text>
  <circle cx="360" cy="40" r="16" fill="#10b981"/>
  <path d="M353 40 L358 45 L368 35" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/>

  <!-- Content Card -->
  <rect x="16" y="96" width="368" height="400" rx="12" fill="#ffffff" stroke="#e2e8f0"/>
  
  <text x="32" y="128" fill="#64748b" font-family="sans-serif" font-size="11">Tanggal &amp; Waktu:</text>
  <text x="368" y="128" text-anchor="end" fill="#0f172a" font-family="sans-serif" font-size="11" font-weight="bold">${dateStr} WIB</text>

  <text x="32" y="156" fill="#64748b" font-family="sans-serif" font-size="11">No. Referensi Bank:</text>
  <text x="368" y="156" text-anchor="end" fill="#2563eb" font-family="monospace" font-size="11" font-weight="bold">${refNo}</text>

  <line x1="32" y1="172" x2="368" y2="172" stroke="#f1f5f9" stroke-width="1.5"/>

  <text x="32" y="198" fill="#64748b" font-family="sans-serif" font-size="11">Penerima:</text>
  <text x="32" y="218" fill="#0f172a" font-family="sans-serif" font-size="13" font-weight="bold">Grosir Batik Abdurrahman</text>
  <text x="32" y="234" fill="#64748b" font-family="monospace" font-size="11">BCA - 883019284421</text>

  <line x1="32" y1="248" x2="368" y2="248" stroke="#f1f5f9" stroke-width="1.5"/>

  <text x="32" y="274" fill="#64748b" font-family="sans-serif" font-size="11">Pengirim:</text>
  <text x="32" y="294" fill="#0f172a" font-family="sans-serif" font-size="12" font-weight="bold">${customerName}</text>
  <text x="32" y="310" fill="#64748b" font-family="sans-serif" font-size="11">Order ID: ${orderId}</text>

  <line x1="32" y1="324" x2="368" y2="324" stroke="#f1f5f9" stroke-width="1.5"/>

  <text x="32" y="356" fill="#64748b" font-family="sans-serif" font-size="12">Total Transfer:</text>
  <text x="32" y="390" fill="#0f172a" font-family="sans-serif" font-size="22" font-weight="900">Rp ${amount.toLocaleString('id-ID')}</text>

  <rect x="32" y="416" width="336" height="32" rx="6" fill="#ecfdf5" stroke="#a7f3d0"/>
  <text x="44" y="436" fill="#065f46" font-family="sans-serif" font-size="11" font-weight="bold">STATUS: BERHASIL DITERIMA</text>

  <text x="200" y="476" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="10">Simpan bukti transaksi ini sebagai tanda bukti pembayaran sah.</text>
</svg>
`.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};
