import React from 'react';
import { OrderStatus, PaymentStatus, CustomerTier, PickingStatus, PackingStatus, normalizeOrderStatus } from '../../types';
import { Clock, AlertTriangle, CheckCircle2, XCircle, Truck, Package, ShieldCheck, Lock } from 'lucide-react';

export const getOrderStatusBadgeClass = (rawStatus: OrderStatus): string => {
  const status = normalizeOrderStatus(rawStatus);
  switch (status) {
    case 'DRAFT':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'KUNCI & SIAP BAYAR':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'MENUNGGU PEMBAYARAN':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'DIBAYAR (PAID)':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'DIPROSES GUDANG':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'SIAP KIRIM':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'DIKIRIM (SHIPPED)':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'SELESAI (FINISH)':
      return 'bg-slate-100 text-slate-800 border-slate-300';
    case 'DIBATALKAN (CANCELED)':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status: rawStatus }) => {
  const status = normalizeOrderStatus(rawStatus);
  switch (status) {
    case 'DRAFT':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          DRAFT
        </span>
      );
    case 'KUNCI & SIAP BAYAR':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200/80">
          <Lock className="w-3 h-3 text-sky-600" />
          KUNCI &amp; SIAP BAYAR
        </span>
      );
    case 'MENUNGGU PEMBAYARAN':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200/80">
          <Clock className="w-3 h-3 text-orange-500" />
          MENUNGGU PEMBAYARAN
        </span>
      );
    case 'DIBAYAR (PAID)':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
          DIBAYAR (PAID)
        </span>
      );
    case 'DIPROSES GUDANG':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
          <Package className="w-3 h-3 text-indigo-500" />
          DIPROSES GUDANG
        </span>
      );
    case 'SIAP KIRIM':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200/80">
          <Package className="w-3 h-3 text-teal-600" />
          SIAP KIRIM
        </span>
      );
    case 'DIKIRIM (SHIPPED)':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200/80">
          <Truck className="w-3 h-3 text-purple-500" />
          DIKIRIM (SHIPPED)
        </span>
      );
    case 'SELESAI (FINISH)':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          SELESAI (FINISH)
        </span>
      );
    case 'DIBATALKAN (CANCELED)':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3 text-rose-500" />
          DIBATALKAN (CANCELED)
        </span>
      );
    default:
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          {rawStatus}
        </span>
      );
  }
};

export const DraftAgeBadge: React.FC<{ createdAtStr: string; status?: OrderStatus }> = ({
  createdAtStr,
  status: rawStatus,
}) => {
  const normStatus = rawStatus ? normalizeOrderStatus(rawStatus) : 'DRAFT';
  const created = new Date(createdAtStr).getTime();
  const now = Date.now();
  const diffMs = Math.max(0, now - created);
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  let label = '';
  if (diffDays === 0) {
    label = diffHours < 1 ? '< 1 hari' : 'Hari ini (0 hari)';
  } else if (diffDays === 1) {
    label = '1 hari';
  } else {
    label = `${diffDays} hari`;
  }

  // Visual distinction based on age
  let badgeStyle = 'bg-slate-50 text-slate-700 border-slate-200';
  if (normStatus === 'DRAFT') {
    if (diffDays >= 7) {
      badgeStyle = 'bg-rose-50 text-rose-700 border-rose-300 font-bold';
    } else if (diffDays >= 3) {
      badgeStyle = 'bg-amber-50 text-amber-800 border-amber-300 font-semibold';
    } else {
      badgeStyle = 'bg-emerald-50 text-emerald-800 border-emerald-300';
    }
  }

  return (
    <div className="flex flex-col">
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border whitespace-nowrap ${badgeStyle}`}>
        <Clock className="w-3 h-3 shrink-0" />
        <span>{label}</span>
      </span>
      <span className="text-[10px] text-slate-400 mt-0.5 pl-1">
        Sejak {new Date(createdAtStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
      </span>
    </div>
  );
};

export const getPickingBadgeClass = (status?: PickingStatus) => {
  switch (status) {
    case 'Siap Picking':
      return 'bg-purple-100 text-purple-900 border-purple-300';
    case 'Selesai Picking':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    case 'Menunggu':
    default:
      return 'bg-amber-100 text-amber-900 border-amber-300';
  }
};

export const getPackingBadgeClass = (status?: PackingStatus) => {
  switch (status) {
    case 'Siap Packing':
      return 'bg-purple-100 text-purple-900 border-purple-300';
    case 'Selesai Packing':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    case 'Menunggu':
    default:
      return 'bg-amber-100 text-amber-900 border-amber-300';
  }
};

export const TierBadge: React.FC<{ tier: CustomerTier }> = ({ tier }) => {
  switch (tier) {
    case 'VIP':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-gradient-to-r from-amber-500/15 via-yellow-500/20 to-amber-600/15 text-amber-800 border border-amber-300/80 shadow-2xs">
          <span className="text-amber-500">★</span> VIP
        </span>
      );
    case 'Priority':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
          Priority
        </span>
      );
    case 'Regular':
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
          Regular
        </span>
      );
  }
};

export const PaymentDeadlineBadge: React.FC<{ deadlineStr: string; orderStatus: OrderStatus; paymentStatus: PaymentStatus }> = ({
  deadlineStr,
  orderStatus,
  paymentStatus,
}) => {
  if (orderStatus === 'COMPLETED' || orderStatus === 'PAID' || paymentStatus === 'PAID') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
        Lunas
      </span>
    );
  }

  if (orderStatus === 'CANCELLED' || paymentStatus === 'EXPIRED') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
        <XCircle className="w-3 h-3 text-slate-400" />
        Kadaluarsa
      </span>
    );
  }

  const deadline = new Date(deadlineStr).getTime();
  const now = Date.now();
  const diffMs = deadline - now;
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minutesLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffMs <= 0) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
        <AlertTriangle className="w-3 h-3 text-rose-500" />
        Lewat Batas
      </span>
    );
  }

  if (hoursLeft < 6) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 animate-pulse">
        <Clock className="w-3 h-3 text-red-600" />
        Sisa {hoursLeft}j {minutesLeft}m (Mendesak)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
      <Clock className="w-3 h-3 text-amber-500" />
      Sisa {hoursLeft} jam
    </span>
  );
};
