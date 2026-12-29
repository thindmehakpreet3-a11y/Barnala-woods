import React, { useMemo, useState } from 'react';
import { Calendar, Heart, MessageCircle, Search } from 'lucide-react';
import type {
  FurnitureId,
  FurnitureProduct,
  OrderRecord,
  ShopBrandConfig,
  ShowroomAppointment,
} from '../types';
import { FURNITURE_CATALOG, buildWhatsAppUrl, formatInr } from '../data/catalog';
import { getPaymentMethodLabel, getPaymentStatusMeta } from '../utils/payment';
import { FurnitureBlueprint } from './FurnitureBlueprint';

interface OrdersPageProps {
  brand: ShopBrandConfig;
  orders: OrderRecord[];
  appointments: ShowroomAppointment[];
  wishlist: FurnitureId[];
  onToggleWishlist: (id: FurnitureId) => void;
  onView3D: (product: FurnitureProduct) => void;
  onPrintInvoice: (order: OrderRecord) => void;
}

export function OrdersPage({
  brand,
  orders,
  appointments,
  wishlist,
  onToggleWishlist,
  onView3D,
  onPrintInvoice,
}: OrdersPageProps) {
  const [search, setSearch] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderId.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q),
    );
  }, [orders, search]);

  const savedProducts = useMemo(
    () => FURNITURE_CATALOG.filter((p) => wishlist.includes(p.id)),
    [wishlist],
  );

  return (
    <section className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-16 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="text-xs text-[#5A5955] mb-1.5">Customer Portal</p>
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
            Orders, Receipts &amp; Saved Pieces
          </h1>
        </div>
        <div className="relative max-w-xs w-full">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#787670]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Lookup order ID or phone..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Order Receipts */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#171716]">
          Order History ({filteredOrders.length})
        </h2>
        {filteredOrders.length === 0 ? (
          <div className="bg-white border border-black/10 rounded-lg p-10 text-center text-xs text-[#5A5955]">
            No matching orders found. Place an order from the Showroom or 3D Studio to see your digital GST receipt here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredOrders.map((ord) => {
              const statusMeta = getPaymentStatusMeta(ord.paymentStatus);
              return (
              <div key={ord.orderId} className="bg-white border border-black/10 rounded-lg p-5 space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-black/8">
                  <div>
                    <div className="font-mono-spec text-sm font-semibold text-[#171716]">
                      Order #{ord.orderId}
                    </div>
                    <div className="text-xs text-[#5A5955] mt-0.5">
                      {ord.placedAt} · {ord.customerName}
                    </div>
                    <div className="text-[11px] text-[#5A5955] mt-0.5">
                      {getPaymentMethodLabel(ord.paymentMethod)}
                      {ord.upiRefNumber && (
                        <span className="font-mono-spec ml-1.5">· UTR {ord.upiRefNumber}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-[#171716] tabular-nums">
                      {formatInr(ord.total)}
                    </div>
                    <div className={`text-[11px] font-medium ${statusMeta.colorClass}`}>
                      {statusMeta.label}
                    </div>
                    {ord.advanceMode === 'token' && (ord.balanceDue ?? 0) > 0 && (
                      <div className="text-[10px] text-[#5A5955] tabular-nums">
                        Bal: {formatInr(ord.balanceDue ?? 0)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  {ord.items.map((item) => (
                    <div key={item.key} className="flex justify-between gap-2">
                      <span className="text-[#4E4D49] truncate">
                        {item.quantity}× {item.name}
                      </span>
                      <span className="tabular-nums font-medium text-[#171716] shrink-0">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-black/8 flex items-center justify-between text-[11px] text-[#5A5955]">
                  <span>Delivery PIN: {ord.pincode}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onPrintInvoice(ord)}
                      className="font-medium text-[#171716] hover:underline cursor-pointer"
                    >
                      GST Invoice
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        brand.whatsappNumber,
                        `Hello ${brand.shopName}, please share the latest delivery update for Order #${ord.orderId}.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                    >
                      <MessageCircle className="w-3 h-3" />
                      Track on WhatsApp
                    </a>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Wishlist */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#171716]">
          Saved Wishlist ({savedProducts.length})
        </h2>
        {savedProducts.length === 0 ? (
          <div className="bg-white border border-black/10 rounded-lg p-8 text-center text-xs text-[#5A5955]">
            Tap the heart icon on any piece in the Showroom to bookmark it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {savedProducts.map((p) => (
              <div key={p.id} className="bg-white border border-black/10 rounded-lg overflow-hidden">
                <div className="aspect-[4/3] bg-[#ECECE7] relative">
                  {p.image ? (
                    <img src={p.image} alt={p.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <FurnitureBlueprint product={p} />
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(p.id)}
                    aria-label="Remove from wishlist"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white flex items-center justify-center cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-[#9A4B3D] text-[#9A4B3D]" />
                  </button>
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#171716]">{p.name}</div>
                    <div className="text-[11px] text-[#5A5955] tabular-nums">{formatInr(p.basePriceInr)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onView3D(p)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-[var(--accent)] text-white rounded cursor-pointer"
                  >
                    View 3D
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Showroom Appointments */}
      {appointments.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-[#171716]">Scheduled Showroom Visits</h2>
          <div className="bg-white border border-black/10 rounded-lg divide-y divide-black/6">
            {appointments.map((apt) => (
              <div key={apt.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-[var(--accent)]" />
                  <div>
                    <div className="font-semibold text-[#171716]">{apt.name} · {apt.interest}</div>
                    <div className="text-[#5A5955]">{apt.date} at {apt.slot} · {apt.phone}</div>
                  </div>
                </div>
                <span className="text-[#1F6F4A] font-medium">Confirmed</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
