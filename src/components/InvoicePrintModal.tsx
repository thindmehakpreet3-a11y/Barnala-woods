import React from 'react';
import { Printer, X } from 'lucide-react';
import type { OrderRecord, ShopBrandConfig } from '../types';
import { formatInr } from '../data/catalog';
import { getPaymentMethodLabel, getPaymentStatusMeta } from '../utils/payment';

interface InvoicePrintModalProps {
  order: OrderRecord | null;
  brand: ShopBrandConfig;
  onClose: () => void;
}

export function InvoicePrintModal({ order, brand, onClose }: InvoicePrintModalProps) {
  if (!order) return null;

  const taxable = Math.max(0, order.subtotal - order.discount);
  const cgst = Math.round(order.gst / 2);
  const sgst = order.gst - cgst;
  const statusMeta = getPaymentStatusMeta(order.paymentStatus);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        id="printable-invoice"
        className="modal-pop w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white text-[#171716] rounded-xl border border-black/15 shadow-2xl"
      >
        {/* Top controls bar (hidden when printing) */}
        <div className="no-print px-6 py-4 bg-[#F7F7F4] border-b border-black/10 flex items-center justify-between sticky top-0">
          <span className="text-xs font-medium text-[#5A5955]">
            GST Tax Invoice · Order #{order.orderId}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 hover:bg-black/6 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className="p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-black/12 pb-5">
            <div>
              <h2 className="font-display text-3xl font-medium text-[#171716]">{brand.shopName}</h2>
              <p className="text-xs text-[#5A5955] mt-1">{brand.address}</p>
              <p className="text-xs text-[#5A5955] tabular-nums">{brand.phone}</p>
              <p className="text-[11px] font-mono-spec text-[#5A5955] mt-1">GSTIN: {brand.gstin}</p>
            </div>
            <div className="sm:text-right">
              <div className="text-xs font-semibold text-[#171716]">TAX INVOICE</div>
              <div className="font-mono-spec text-sm font-medium mt-1">#{order.orderId}</div>
              <div className="text-xs text-[#5A5955] mt-1">Date: {order.placedAt}</div>
              <div className="text-xs text-[#5A5955]">
                Method: {getPaymentMethodLabel(order.paymentMethod)}
              </div>
              <div className={`text-[11px] font-semibold mt-0.5 uppercase tracking-wide ${statusMeta.colorClass}`}>
                Status: {statusMeta.label}
              </div>
              {order.upiRefNumber && (
                <div className="text-[11px] font-mono-spec text-[#5A5955] mt-0.5">
                  UTR: {order.upiRefNumber}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-[#787670] mb-1">Billed &amp; Delivered To</div>
              <div className="font-semibold text-[#171716]">{order.customerName}</div>
              <div className="text-[#4E4D49] mt-0.5">{order.address}</div>
              <div className="text-[#4E4D49] tabular-nums">PIN: {order.pincode} · Phone: {order.phone}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-[#787670] mb-1">Supply Details</div>
              <div className="text-[#4E4D49]">HSN Code: 9403 (Wooden Furniture)</div>
              <div className="text-[#4E4D49]">White-Glove Assembly Included</div>
            </div>
          </div>

          <table className="w-full text-xs border-t border-b border-black/12">
            <thead>
              <tr className="border-b border-black/10 text-[#5A5955] text-left">
                <th className="py-2.5 pr-3 font-medium">Item &amp; Finish</th>
                <th className="py-2.5 px-2 font-medium text-right">Qty</th>
                <th className="py-2.5 px-2 font-medium text-right">Rate</th>
                <th className="py-2.5 pl-2 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6">
              {order.items.map((item) => (
                <tr key={item.key}>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-[#171716]">{item.name}</div>
                    <div className="text-[11px] text-[#5A5955]">{item.configSummary}</div>
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums">{item.quantity}</td>
                  <td className="py-3 px-2 text-right tabular-nums">{formatInr(item.unitPriceInr)}</td>
                  <td className="py-3 pl-2 text-right font-medium tabular-nums">
                    {formatInr(item.unitPriceInr * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between text-[#5A5955]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatInr(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-[#1F6F4A]">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatInr(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5A5955]">
                <span>Taxable Value</span>
                <span className="tabular-nums">{formatInr(taxable)}</span>
              </div>
              <div className="flex justify-between text-[#5A5955]">
                <span>CGST (9%)</span>
                <span className="tabular-nums">{formatInr(cgst)}</span>
              </div>
              <div className="flex justify-between text-[#5A5955]">
                <span>SGST (9%)</span>
                <span className="tabular-nums">{formatInr(sgst)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-black/15 text-sm font-semibold text-[#171716]">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatInr(order.total)}</span>
              </div>
              {order.advanceMode === 'token' && (
                <>
                  <div className="flex justify-between text-[#1F6F4A] pt-1">
                    <span>Token Paid (20%)</span>
                    <span className="tabular-nums">{formatInr(order.paidAmount ?? 0)}</span>
                  </div>
                  <div className="flex justify-between font-medium text-[#171716]">
                    <span>Balance Due on Delivery</span>
                    <span className="tabular-nums">{formatInr(order.balanceDue ?? 0)}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-black/8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-[11px] text-[#787670]">
            <p className="max-w-sm">
              Thank you for choosing {brand.shopName}. All solid-wood frames carry structural warranty
              as specified on your product sheet.
              {brand.upiId && (
                <>
                  {' '}Pay balance via UPI: <span className="font-mono-spec text-[#171716]">{brand.upiId}</span>.
                </>
              )}
            </p>
            <div className="sm:text-right">
              <div className="h-8" />
              <div className="border-t border-black/25 pt-1 text-[#171716] font-medium">
                Authorized Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
