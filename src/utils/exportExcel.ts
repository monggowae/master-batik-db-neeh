import { ProductModel, ProductVariant } from '../types';

export function exportMasterProdukToExcel(models: ProductModel[], variants: ProductVariant[]) {
  const headers = [
    'ID_MODEL',
    'KODE_MODEL',
    'NAMA_MODEL',
    'KATEGORI',
    'STATUS_MODEL',
    'ID_MOTIF',
    'SUBCODE_MOTIF',
    'NAMA_MOTIF',
    'STOK_SIAP_JUAL',
    'HARGA_JUAL',
    'STATUS_MOTIF',
    'TERAKHIR_DIPERBARUI',
  ];

  const rows: string[][] = [];

  models.forEach((model) => {
    const modelVars = variants.filter((v) => v.model_id === model.id);
    if (modelVars.length === 0) {
      rows.push([
        String(model.id),
        model.model_code,
        `"${model.model_name.replace(/"/g, '""')}"`,
        model.category_id,
        model.status,
        '-',
        '-',
        'Belum ada motif',
        '0',
        '0',
        '-',
        model.updated_at,
      ]);
    } else {
      modelVars.forEach((v) => {
        rows.push([
          String(model.id),
          model.model_code,
          `"${model.model_name.replace(/"/g, '""')}"`,
          model.category_id,
          model.status,
          String(v.id),
          v.sub_code,
          `"${v.motif_name.replace(/"/g, '""')}"`,
          String(v.stock_qty),
          String(v.selling_price),
          v.status,
          v.updated_at,
        ]);
      });
    }
  });

  const csvContent =
    '\uFEFF' + // UTF-8 BOM for Excel to handle Indonesian characters properly
    headers.join(',') +
    '\n' +
    rows.map((r) => r.join(',')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `Master_Produk_GrosirBatikAbdurrahman_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
