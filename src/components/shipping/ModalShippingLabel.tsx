import React from 'react';
import { MasterOrder } from '../../types';
import { X, Printer, Package, ShieldCheck, MapPin, Phone, User, Truck } from 'lucide-react';

interface ModalShippingLabelProps {
  isOpen: boolean;
  onClose: () => void;
  order: MasterOrder;
}

export const ModalShippingLabel: React.FC<ModalShippingLabelProps> = ({
  isOpen,
  onClose,
  order,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 print:hidden">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Label Pengiriman &amp; Packing Slip: {order.id}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Label</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Label Area */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-4">
          <div className="border-2 border-slate-900 rounded-xl p-5 space-y-4 bg-white text-slate-900">
            {/* Top Brand & Courier */}
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-slate-900 rounded flex items-center justify-center text-white font-black text-xs">
                    GBA
                  </div>
                  <span className="font-extrabold text-base tracking-tight">
                    GROSIR BATIK ABDURRAHMAN
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 mt-1 font-mono">
                  Pusat Grosir Batik Berkualitas • Surakarta, Indonesia
                </p>
              </div>

              <div className="text-right">
                <div className="inline-block px-3 py-1 bg-slate-900 text-white font-black text-sm rounded uppercase tracking-wider">
                  {order.shipping.courier_name}
                </div>
                <p className="text-[10px] text-slate-600 mt-1 font-mono font-bold">
                  RESI: {order.shipping.tracking_number || '(Menunggu Input Resi)'}
                </p>
              </div>
            </div>

            {/* Barcode Mock & Order Meta */}
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                  NO. MASTER ORDER
                </p>
                <p className="font-mono text-lg font-black tracking-tight text-slate-900">
                  {order.id}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Tgl Order: {new Date(order.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </p>
              </div>

              {/* Barcode representation */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-[3px] h-10 px-2 bg-white border border-slate-300 py-1">
                  {[4, 2, 6, 3, 1, 5, 2, 4, 3, 6, 2, 4, 1, 5, 3, 6, 2, 4, 5, 1, 3, 2, 4].map((w, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-900 h-full"
                      style={{ width: `${w}px` }}
                    />
                  ))}
                </div>
                <span className="font-mono text-[9px] tracking-widest text-slate-700 mt-0.5">
                  *{order.id}*
                </span>
              </div>
            </div>

            {/* Penerima & Pengirim Columns */}
            <div className="grid grid-cols-2 gap-4 text-xs border-b-2 border-slate-900 pb-4">
              {/* Recipient */}
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  PENERIMA (CUSTOMER):
                </p>
                <p className="font-bold text-sm text-slate-900">
                  {order.shipping.recipient_name}
                </p>
                <p className="font-medium text-slate-700">
                  {order.shipping.recipient_phone}
                </p>
                <p className="text-slate-700 text-[11px] leading-relaxed mt-1">
                  {order.shipping.shipping_address}
                </p>
                <p className="font-semibold text-slate-800 text-[11px]">
                  {order.shipping.city} {order.shipping.postal_code}
                </p>
                {order.shipping.shipping_notes && (
                  <p className="text-[10px] italic text-amber-900 bg-amber-50 p-1.5 rounded border border-amber-200 mt-1">
                    Catatan: {order.shipping.shipping_notes}
                  </p>
                )}
              </div>

              {/* Sender */}
              <div className="space-y-1 pl-4 border-l border-slate-200">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    {order.shipping.is_dropship ? 'PENGIRIM (DROPSHIP):' : 'PENGIRIM (GUDANG PUSAT):'}
                  </p>
                  {order.shipping.is_dropship && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                      DROPSHIP
                    </span>
                  )}
                </div>
                <p className="font-bold text-sm text-slate-900">
                  {order.shipping.is_dropship && order.shipping.dropship_sender_name
                    ? order.shipping.dropship_sender_name
                    : 'Grosir Batik Abdurrahman'}
                </p>
                <p className="font-medium text-slate-700">
                  {order.shipping.is_dropship && order.shipping.dropship_sender_phone
                    ? order.shipping.dropship_sender_phone
                    : '0811-2929-8800 (Fulfillment Solo)'}
                </p>
                {!order.shipping.is_dropship && (
                  <>
                    <p className="text-slate-700 text-[11px] leading-relaxed mt-1">
                      Kawasan Industri Batik Laweyan Kav. 12-15
                    </p>
                    <p className="font-semibold text-slate-800 text-[11px]">
                      Kota Surakarta (Solo), Jawa Tengah 57148
                    </p>
                  </>
                )}
                <div className="pt-2">
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300">
                    FRAGILE - JANGAN DIBANTING
                  </span>
                </div>
              </div>
            </div>

            {/* Packing Slip Item Contents Table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  DAFTAR ISI PAKET ({order.total_qty} PCS • EST. {(order.shipping.estimated_weight_grams / 1000).toFixed(1)} KG)
                </p>
                <span className="text-[11px] font-bold text-blue-600">
                  {order.items.length} Motif Berbeda
                </span>
              </div>

              <table className="w-full text-left text-xs border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 text-[11px] font-bold">
                  <tr>
                    <th className="p-2 border-b border-slate-200">Subkode</th>
                    <th className="p-2 border-b border-slate-200">Nama Motif Batik</th>
                    <th className="p-2 border-b border-slate-200">Model Parent</th>
                    <th className="p-2 border-b border-slate-200 text-center">Batch</th>
                    <th className="p-2 border-b border-slate-200 text-right">Kuantitas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="p-2 font-mono font-bold text-blue-600 text-[11px]">
                        {item.sub_code}
                      </td>
                      <td className="p-2 font-semibold text-slate-800">
                        {item.motif_name}
                      </td>
                      <td className="p-2 text-slate-500 text-[11px]">
                        {item.model_name}
                      </td>
                      <td className="p-2 text-center text-slate-500 text-[11px]">
                        B{item.batch_no || 1}
                      </td>
                      <td className="p-2 text-right font-extrabold text-slate-900">
                        {item.qty} pcs
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold text-xs">
                  <tr>
                    <td colSpan={4} className="p-2 text-right">
                      Total Pcs Batik:
                    </td>
                    <td className="p-2 text-right text-blue-700 font-black">
                      {order.total_qty} pcs
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Bottom QC & Signature */}
            <div className="pt-2 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-200">
              <div>
                <p>Checked by QC Gudang: [ ✓ PASS ]</p>
                <p>Dicetak pada: {new Date().toLocaleString('id-ID')}</p>
              </div>
              <div className="text-right">
                <p>Tanda Tangan Ekspedisi: _____________________</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
