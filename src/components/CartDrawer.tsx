import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  OrderRecord,
  PaymentMethod,
  PaymentStatus,
  ShopBrandConfig,
} from '../types';
import { buildWhatsAppUrl, formatInr } from '../data/catalog';
import { UpiQrCode } from './UpiQrCode';
import {
  buildUpiUri,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  isUpiMethod,
} from '../utils/payment';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  brand: ShopBrandConfig;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClearBag: () => void;
  onSaveOrder: (order: OrderRecord) => void;
  onPrintInvoice?: (order: OrderRecord) => void;
}

const VALID_PROMOS = ['WELCOME10', 'COMEBACK10'];

export function CartDrawer({
  open,
  items,
  brand,
  onClose,
  onUpdateQty,
  onRemove,
  onClearBag,
  onSaveOrder,
  onPrintInvoice,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'details' | 'pay' | 'receipt'>('bag');
  const [couponInput, setCouponInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [couponError, setCouponError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [formError, setFormError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GPAY');
  const [advanceMode, setAdvanceMode] = useState<'full' | 'token'>('full');
  const [upiRefNumber, setUpiRefNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [payError, setPayError] = useState('');

  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);
  const [draftOrderId, setDraftOrderId] = useState('');

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0),
    [items],
  );
  const discount = appliedPromo ? Math.round(subtotal * 0.1) : 0;
  const taxable = Math.max(0, subtotal - discount);
  const gst = Math.round(taxable * 0.18);
  const grandTotal = taxable + gst;

  const isUpi = isUpiMethod(paymentMethod);
  const supportsToken = isUpi || paymentMethod === 'CARD';
  const payableNow = supportsToken && advanceMode === 'token' ? Math.round(grandTotal * 0.2) : grandTotal;
  const balanceDue = Math.max(0, grandTotal - payableNow);

  const shopUpiId = brand.upiId?.trim() || 'kalaandtimber@okhdfcbank';

  const makeOrderId = () => {
    const initials =
      brand.shopName
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'KT';
    return `${initials}-${1040 + Math.floor(Math.random() * 8900)}`;
  };

  const activeOrderId = draftOrderId || 'ORD-TEMP';

  const upiUriAny = useMemo(
    () =>
      buildUpiUri(
        {
          upiId: shopUpiId,
          payeeName: brand.shopName,
          amount: payableNow,
          note: `${brand.shopName} #${activeOrderId}`,
          refId: activeOrderId,
        },
        'any',
      ),
    [shopUpiId, brand.shopName, payableNow, activeOrderId],
  );

  const upiUriSelected = useMemo(
    () =>
      buildUpiUri(
        {
          upiId: shopUpiId,
          payeeName: brand.shopName,
          amount: payableNow,
          note: `${brand.shopName} #${activeOrderId}`,
          refId: activeOrderId,
        },
        paymentMethod === 'GPAY' || paymentMethod === 'PHONEPE' || paymentMethod === 'PAYTM'
          ? paymentMethod
          : 'any',
      ),
    [shopUpiId, brand.shopName, payableNow, activeOrderId, paymentMethod],
  );

  if (!open) return null;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (VALID_PROMOS.includes(code)) {
      setAppliedPromo(code);
      setCouponError('');
    } else {
      setAppliedPromo(null);
      setCouponError('Use WELCOME10 or COMEBACK10 for 10% showroom savings.');
    }
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(shopUpiId).catch(() => {});
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleProceedToPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !customerName.trim() ||
      phone.trim().length < 10 ||
      !address.trim() ||
      !/^[1-9][0-9]{5}$/.test(pincode.trim())
    ) {
      setFormError('Please enter your full name, 10-digit phone, delivery address, and valid 6-digit pincode.');
      return;
    }
    setFormError('');
    if (!draftOrderId) setDraftOrderId(makeOrderId());
    setStep('pay');
  };

  const handleConfirmOrder = () => {
    const cleanRef = upiRefNumber.replace(/\D/g, '');
    if (isUpi && cleanRef.length > 0 && cleanRef.length < 8) {
      setPayError('Please enter a valid UPI UTR / Transaction ID (8–12 digits), or leave blank to confirm on WhatsApp.');
      return;
    }
    setPayError('');

    const finalOrderId = draftOrderId || makeOrderId();
    const status: PaymentStatus = isUpi
      ? cleanRef.length >= 8
        ? 'awaiting-verification'
        : 'awaiting-verification'
      : 'pending';

    const order: OrderRecord = {
      orderId: finalOrderId,
      placedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      isoDate: new Date().toISOString().slice(0, 10),
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      pincode: pincode.trim(),
      paymentMethod,
      paymentStatus: status,
      upiRefNumber: isUpi && cleanRef ? cleanRef : undefined,
      advanceMode: supportsToken ? advanceMode : 'full',
      paidAmount: isUpi ? payableNow : 0,
      balanceDue: isUpi ? balanceDue : grandTotal,
      subtotal,
      discount,
      gst,
      total: grandTotal,
      items: [...items],
    };

    setLatestOrder(order);
    onSaveOrder(order);
    onClearBag();
    setDraftOrderId('');
    setUpiRefNumber('');
    setStep('receipt');
  };

  const buildOrderWhatsApp = (order: OrderRecord) => {
    const lines = order.items.map(
      (i) => `• ${i.quantity}× ${i.name} (${i.configSummary}) — ${formatInr(i.unitPriceInr * i.quantity)}`,
    );
    const meta = [
      `New Order: #${order.orderId}`,
      `Store: ${brand.shopName}`,
      `Customer: ${order.customerName} (${order.phone})`,
      `Address: ${order.address} - ${order.pincode}`,
      `Payment Method: ${getPaymentMethodLabel(order.paymentMethod)}`,
    ];
    if (order.advanceMode === 'token' && (order.paidAmount ?? 0) > 0) {
      meta.push(`20% Booking Token: ${formatInr(order.paidAmount ?? 0)} | Balance on Delivery: ${formatInr(order.balanceDue ?? 0)}`);
    }
    if (order.upiRefNumber) {
      meta.push(`UPI Ref / UTR: ${order.upiRefNumber}`);
    }
    return [...meta, ...lines, `Total incl. 18% GST: ${formatInr(order.total)}`].join('\n');
  };

  const handleClose = () => {
    if (step === 'receipt') setStep('bag');
    onClose();
  };

  const stepTitle =
    step === 'bag'
      ? 'Your Bag'
      : step === 'details'
        ? 'Delivery Details'
        : step === 'pay'
          ? 'Payment & Billing'
          : 'Order Placed';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/40 transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />
      <aside className="drawer-slide relative w-full max-w-md bg-[#F7F7F4] h-full flex flex-col border-l border-black/10 shadow-xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between bg-white">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#171716] leading-tight">
              {stepTitle}
            </h2>
            {step !== 'receipt' && items.length > 0 && (
              <div className="flex items-center gap-2 mt-1 text-[10px] font-medium tracking-wider uppercase text-[#787670]">
                <span className={step === 'bag' ? 'text-[var(--accent)]' : ''}>1. Bag</span>
                <span>›</span>
                <span className={step === 'details' ? 'text-[var(--accent)]' : ''}>2. Details</span>
                <span>›</span>
                <span className={step === 'pay' ? 'text-[var(--accent)]' : ''}>3. Pay</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="p-2 rounded-md hover:bg-black/6 text-[#171716] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'bag' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-display text-2xl text-[#171716] mb-2">Your bag is empty</p>
                  <p className="text-sm text-[#5A5955] mb-6">
                    Configure a piece in the 3D Studio or add a room layout to see itemized GST billing.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2.5 bg-[var(--accent)] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="divide-y divide-black/8">
                    {items.map((item) => (
                      <div key={item.key} className="py-4 flex gap-4">
                        <div className="w-20 h-16 rounded-md overflow-hidden bg-[#ECECE7] shrink-0 border border-black/6">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-medium text-[#5A5955]">
                              3D Piece
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-sm font-medium text-[#171716] truncate">
                              {item.name}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(item.key)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[#787670] hover:text-[#9A4B3D] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#5A5955] mt-0.5 line-clamp-2">
                            {item.configSummary}
                          </p>
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border border-black/12 rounded bg-white">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, -1)}
                                className="p-1.5 hover:bg-black/5 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, 1)}
                                className="p-1.5 hover:bg-black/5 cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-sm font-semibold text-[#171716] tabular-nums">
                              {formatInr(item.unitPriceInr * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Box */}
                  <div className="pt-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo code (WELCOME10 / COMEBACK10)"
                        className="flex-1 px-3 py-2 text-xs bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 text-xs font-medium bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] rounded-md cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {appliedPromo && (
                      <p className="text-[11px] text-[#294A41] mt-1.5">
                        {appliedPromo} applied — 10% showroom savings included.
                      </p>
                    )}
                    {couponError && <p className="text-[11px] text-[#9A4B3D] mt-1.5">{couponError}</p>}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'details' && (
            <form id="checkout-details-form" onSubmit={handleProceedToPay} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Full Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Rohan Kulkarni"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#171716] mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171716] mb-1">Pincode</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="560038"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)] tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Delivery Address</label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Apartment, street, landmark, city"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="p-3.5 rounded-lg bg-[#ECECE7] text-[11px] text-[#4E4D49] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>
                  Next step lets you pay via <strong>Google Pay</strong>, <strong>PhonePe</strong>,{' '}
                  <strong>Paytm</strong>, UPI QR (full or 20% booking token), Card/EMI, or Cash on Delivery.
                </span>
              </div>

              {formError && <p className="text-xs text-[#9A4B3D]">{formError}</p>}
            </form>
          )}

          {step === 'pay' && (
            <div className="space-y-5">
              {/* Full vs 20% Booking Token Toggle */}
              {supportsToken && (
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#ECECE7] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAdvanceMode('full')}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      advanceMode === 'full' ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                    }`}
                  >
                    Full ({formatInr(grandTotal)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdvanceMode('token')}
                    className={`py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      advanceMode === 'token' ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                    }`}
                  >
                    20% Token ({formatInr(Math.round(grandTotal * 0.2))})
                  </button>
                </div>
              )}

              {/* Payment Method Grid */}
              <div>
                <div className="text-xs font-medium text-[#171716] mb-2">Select Payment Method</div>
                <div className="grid grid-cols-2 gap-2">
                  {/* Google Pay */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('GPAY')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === 'GPAY'
                        ? 'bg-white border-[#1A73E8] ring-1 ring-[#1A73E8]/30'
                        : 'bg-white border-black/10 hover:border-black/25'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#F1F3F4] border border-black/8 flex items-center justify-center shrink-0 text-[11px] font-bold tracking-tight">
                      <span className="text-[#4285F4]">G</span>
                      <span className="text-[#34A853]">P</span>
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">Google Pay</div>
                      <div className="text-[10px] text-[#5A5955]">Instant UPI</div>
                    </div>
                  </button>

                  {/* PhonePe */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('PHONEPE')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === 'PHONEPE'
                        ? 'bg-white border-[#5F259F] ring-1 ring-[#5F259F]/30'
                        : 'bg-white border-black/10 hover:border-black/25'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#5F259F] text-white flex items-center justify-center shrink-0 text-xs font-bold">
                      पे
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">PhonePe</div>
                      <div className="text-[10px] text-[#5A5955]">Instant UPI</div>
                    </div>
                  </button>

                  {/* Paytm */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('PAYTM')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === 'PAYTM'
                        ? 'bg-white border-[#00BAF2] ring-1 ring-[#00BAF2]/30'
                        : 'bg-white border-black/10 hover:border-black/25'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#00BAF2] text-white flex items-center justify-center shrink-0 text-[10px] font-bold">
                      Pm
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">Paytm UPI</div>
                      <div className="text-[10px] text-[#5A5955]">Wallet / UPI</div>
                    </div>
                  </button>

                  {/* Any UPI QR */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === 'UPI'
                        ? 'bg-white border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                        : 'bg-white border-black/10 hover:border-black/25'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#ECECE7] text-[#171716] flex items-center justify-center shrink-0">
                      <QrCode className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">Any UPI App</div>
                      <div className="text-[10px] text-[#5A5955]">BHIM / Cred</div>
                    </div>
                  </button>

                  {/* Card / EMI */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === 'CARD'
                        ? 'bg-white border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                        : 'bg-white border-black/10 hover:border-black/25'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#ECECE7] text-[#171716] flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">Card / EMI</div>
                      <div className="text-[10px] text-[#5A5955]">Swipe / Link</div>
                    </div>
                  </button>

                  {/* Cash on Delivery */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === 'COD'
                        ? 'bg-white border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                        : 'bg-white border-black/10 hover:border-black/25'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#ECECE7] text-[#171716] flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">Cash on Del.</div>
                      <div className="text-[10px] text-[#5A5955]">Pay at Home</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Live Scannable UPI Payment Box */}
              {isUpi && (
                <div className="bg-white rounded-xl border border-black/10 p-4 space-y-4">
                  <div className="flex flex-col items-center text-center">
                    <div className="text-xs font-semibold text-[#171716] mb-0.5">
                      Pay {formatInr(payableNow)} to {brand.shopName}
                    </div>
                    <div className="text-[11px] text-[#5A5955] mb-3">
                      {advanceMode === 'token'
                        ? `20% booking token · Remaining ${formatInr(balanceDue)} on delivery`
                        : 'Full amount inclusive of 18% GST'}
                    </div>
                    <UpiQrCode upiUri={upiUriAny} size={172} />
                  </div>

                  {/* Copyable Shop UPI ID */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F5F5F2] border border-black/8">
                    <div className="min-w-0">
                      <div className="text-[10px] text-[#787670]">Showroom UPI ID</div>
                      <div className="text-xs font-mono-spec font-medium text-[#171716] truncate">
                        {shopUpiId}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="px-2.5 py-1.5 bg-white border border-black/10 rounded text-[11px] font-medium text-[#171716] flex items-center gap-1 cursor-pointer shrink-0 hover:bg-[#ECECE7]"
                    >
                      {copiedUpi ? <Check className="w-3 h-3 text-[#1F6F4A]" /> : <Copy className="w-3 h-3" />}
                      {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  {/* Direct App Launch Button (works on mobile with GPay / PhonePe / Paytm installed) */}
                  <a
                    href={upiUriSelected}
                    className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-92 ${
                      paymentMethod === 'PHONEPE'
                        ? 'bg-[#5F259F]'
                        : paymentMethod === 'GPAY'
                          ? 'bg-[#1A73E8]'
                          : paymentMethod === 'PAYTM'
                            ? 'bg-[#0097D7]'
                            : 'bg-[#171716]'
                    }`}
                  >
                    Open in {paymentMethod === 'GPAY' ? 'Google Pay' : paymentMethod === 'PHONEPE' ? 'PhonePe' : paymentMethod === 'PAYTM' ? 'Paytm' : 'UPI App'}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  {/* UTR Reference Input */}
                  <div>
                    <label className="block text-[11px] font-medium text-[#171716] mb-1">
                      UPI Transaction / UTR Reference No. (after paying)
                    </label>
                    <input
                      type="text"
                      maxLength={16}
                      value={upiRefNumber}
                      onChange={(e) => setUpiRefNumber(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 436219847510 (optional)"
                      className="w-full px-3 py-2 text-xs font-mono-spec bg-[#F7F7F4] border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
                    />
                    <p className="text-[10px] text-[#787670] mt-1 leading-relaxed">
                      Direct UPI transfer to the showroom&apos;s bank. Orders are logged as <strong>Verify UTR</strong> until the owner marks payment received in the Owner Dashboard.
                    </p>
                  </div>
                </div>
              )}

              {paymentMethod === 'CARD' && (
                <div className="bg-white rounded-xl border border-black/10 p-4 text-xs text-[#4E4D49] space-y-2">
                  <div className="font-semibold text-[#171716]">Card &amp; 0% EMI Settlement</div>
                  <p className="leading-relaxed">
                    Place the order now—our showroom desk will share a bank payment link on WhatsApp or collect via POS swipe machine for{' '}
                    <strong>{formatInr(payableNow)}</strong>.
                  </p>
                </div>
              )}

              {paymentMethod === 'COD' && (
                <div className="bg-white rounded-xl border border-black/10 p-4 text-xs text-[#4E4D49] space-y-2">
                  <div className="font-semibold text-[#171716]">Cash or UPI at Home Delivery</div>
                  <p className="leading-relaxed">
                    Inspect your finished solid-wood pieces during white-glove installation and pay{' '}
                    <strong>{formatInr(grandTotal)}</strong> directly to our delivery team.
                  </p>
                </div>
              )}

              {payError && <p className="text-xs text-[#9A4B3D]">{payError}</p>}
            </div>
          )}

          {step === 'receipt' && latestOrder && (
            <div className="space-y-5">
              <div className="w-11 h-11 rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-3xl text-[#171716]">
                  Order #{latestOrder.orderId} Placed
                </h3>
                <p className="text-sm text-[#5A5955] mt-1">
                  Logged in {brand.shopName}&apos;s Owner Dashboard. White-glove assembly is included free.
                </p>
              </div>

              <div className="border-t border-b border-black/10 py-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5A5955]">Customer</span>
                  <span className="font-medium text-[#171716]">{latestOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A5955]">Payment Method</span>
                  <span className="font-medium text-[#171716]">
                    {getPaymentMethodLabel(latestOrder.paymentMethod)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A5955]">Payment Status</span>
                  <span className={`font-semibold ${getPaymentStatusMeta(latestOrder.paymentStatus).colorClass}`}>
                    {getPaymentStatusMeta(latestOrder.paymentStatus).label}
                  </span>
                </div>
                {latestOrder.upiRefNumber && (
                  <div className="flex justify-between">
                    <span className="text-[#5A5955]">UPI Ref / UTR</span>
                    <span className="font-mono-spec text-[#171716]">{latestOrder.upiRefNumber}</span>
                  </div>
                )}
                {latestOrder.advanceMode === 'token' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#5A5955]">20% Booking Token</span>
                      <span className="tabular-nums font-medium text-[#171716]">
                        {formatInr(latestOrder.paidAmount ?? 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5A5955]">Balance on Delivery</span>
                      <span className="tabular-nums text-[#171716]">
                        {formatInr(latestOrder.balanceDue ?? 0)}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between pt-2 border-t border-black/8 text-sm font-semibold">
                  <span>Invoice Total (incl. GST)</span>
                  <span className="tabular-nums">{formatInr(latestOrder.total)}</span>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(brand.whatsappNumber, buildOrderWhatsApp(latestOrder))}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send Receipt &amp; UTR on WhatsApp
              </a>
              {onPrintInvoice && (
                <button
                  type="button"
                  onClick={() => onPrintInvoice(latestOrder)}
                  className="w-full py-2.5 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Print GST Tax Invoice (PDF)
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer Totals & Action */}
        {step !== 'receipt' && items.length > 0 && (
          <div className="px-6 py-4 border-t border-black/10 bg-white space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#5A5955]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatInr(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#294A41]">
                  <span>Discount ({appliedPromo})</span>
                  <span className="tabular-nums">−{formatInr(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5A5955]">
                <span>GST (18%)</span>
                <span className="tabular-nums">{formatInr(gst)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-black/8 text-sm font-semibold text-[#171716]">
                <span>{step === 'pay' && advanceMode === 'token' && supportsToken ? 'Payable Now (20%)' : 'Total Payable'}</span>
                <span className="tabular-nums">
                  {formatInr(step === 'pay' ? payableNow : grandTotal)}
                </span>
              </div>
            </div>

            {step === 'bag' && (
              <button
                type="button"
                onClick={() => setStep('details')}
                className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Proceed to Delivery Details
              </button>
            )}

            {step === 'details' && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-details-form"
                  className="flex-1 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Continue to Payment
                </button>
              </div>
            )}

            {step === 'pay' && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="px-4 py-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmOrder}
                  className="flex-1 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  {isUpi
                    ? `I Have Paid · ${formatInr(payableNow)}`
                    : `Place Order · ${formatInr(payableNow)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
