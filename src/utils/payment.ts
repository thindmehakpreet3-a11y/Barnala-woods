import type { PaymentMethod, PaymentStatus } from '../types';

export interface UpiLinkOptions {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
  refId: string;
}

function buildQuery(opts: UpiLinkOptions): string {
  const params = new URLSearchParams({
    pa: opts.upiId.trim() || 'kalaandtimber@okhdfcbank',
    pn: opts.payeeName.trim().slice(0, 48) || 'Showroom',
    am: Math.max(1, Math.round(opts.amount)).toFixed(2),
    cu: 'INR',
    tn: opts.note.slice(0, 48),
    tr: opts.refId.slice(0, 32),
  });
  return params.toString();
}

export function buildUpiUri(opts: UpiLinkOptions, target: 'any' | 'GPAY' | 'PHONEPE' | 'PAYTM' = 'any'): string {
  const qs = buildQuery(opts);
  if (target === 'GPAY') return `tez://upi/pay?${qs}`;
  if (target === 'PHONEPE') return `phonepe://pay?${qs}`;
  if (target === 'PAYTM') return `paytmmp://pay?${qs}`;
  return `upi://pay?${qs}`;
}

export function isUpiMethod(method: PaymentMethod): boolean {
  return method === 'GPAY' || method === 'PHONEPE' || method === 'PAYTM' || method === 'UPI';
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'GPAY':
      return 'Google Pay (UPI)';
    case 'PHONEPE':
      return 'PhonePe (UPI)';
    case 'PAYTM':
      return 'Paytm (UPI)';
    case 'UPI':
      return 'UPI QR / Any App';
    case 'CARD':
      return 'Card / 0% EMI';
    case 'SHOWROOM':
      return 'Showroom Counter';
    case 'COD':
    default:
      return 'Cash on Delivery';
  }
}

export function getPaymentStatusMeta(status?: PaymentStatus): {
  label: string;
  colorClass: string;
} {
  switch (status) {
    case 'paid':
      return { label: 'Paid', colorClass: 'text-[#1F6F4A]' };
    case 'awaiting-verification':
      return { label: 'Verify UTR', colorClass: 'text-[#9A6316]' };
    case 'pending':
    default:
      return { label: 'Due on Delivery', colorClass: 'text-[#5A5955]' };
  }
}
