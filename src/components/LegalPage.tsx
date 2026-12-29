import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { ShopBrandConfig } from '../types';

export type LegalDocType = 'privacy' | 'terms' | 'refunds';

interface LegalPageProps {
  docType: LegalDocType;
  brand: ShopBrandConfig;
  onSelectDoc: (next: LegalDocType) => void;
  onBackHome: () => void;
}

const DOC_TABS: Array<{ id: LegalDocType; label: string }> = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms & Conditions' },
  { id: 'refunds', label: 'Shipping & Refunds' },
];

export function LegalPage({ docType, brand, onSelectDoc, onBackHome }: LegalPageProps) {
  return (
    <section className="w-full max-w-4xl mx-auto px-5 md:px-10 py-12 md:py-16">
      <button
        type="button"
        onClick={onBackHome}
        className="text-xs font-medium text-[#5A5955] hover:text-[#171716] flex items-center gap-1.5 mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Home
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="text-xs text-[#5A5955] mb-1.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            {brand.shopName} · Official Store Policies
          </p>
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
            {docType === 'privacy'
              ? 'Privacy Policy'
              : docType === 'terms'
                ? 'Terms & Conditions'
                : 'Shipping, Returns & Refunds'}
          </h1>
          <p className="text-xs text-[#787670] mt-2">
            Effective Date: 28 December 2026 · GSTIN: <span className="font-mono-spec">{brand.gstin}</span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#ECECE7] rounded-lg">
          {DOC_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectDoc(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                docType === t.id ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955] hover:text-[#171716]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <article className="mt-8 bg-white rounded-xl border border-black/8 p-7 md:p-10 space-y-6 text-sm text-[#3F3E3A] leading-relaxed">
        {docType === 'privacy' && (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">1. Information We Collect</h2>
              <p>
                When you place an order, request a showroom appointment, or send a quote inquiry to{' '}
                <strong>{brand.shopName}</strong> ({brand.address}), we collect only the details needed to fulfill your
                order: your full name, phone number, delivery address, pincode, selected furniture finishes, and optional
                UPI transaction reference (UTR) number.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">2. How Your Data Is Protected</h2>
              <p>
                Order records and booking requests are stored securely using encrypted cloud storage with strict access
                controls. Customer phone numbers, delivery addresses, and UTR details are never visible to other visitors
                or sold to third parties. Only verified showroom administrators can access order fulfillment details.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">3. Payments &amp; Financial Security</h2>
              <p>
                UPI payments (Google Pay, PhonePe, Paytm, BHIM) are made directly inside your bank-verified UPI app to{' '}
                <span className="font-mono-spec">{brand.upiId || 'the showroom UPI ID'}</span>. We never store card
                numbers, CVVs, or UPI PINs on this website.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">4. Contact &amp; Data Deletion</h2>
              <p>
                To update or delete your customer record, message our showroom desk at{' '}
                <strong>{brand.phone}</strong> or visit {brand.address}.
              </p>
            </section>
          </>
        )}

        {docType === 'terms' && (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">1. Custom Craftsmanship &amp; Natural Grain</h2>
              <p>
                All solid-wood furniture sold by <strong>{brand.shopName}</strong> is crafted from natural kiln-seasoned
                timber and honed stone. Minor variations in grain pattern, tonal warmth, and veining are natural
                hallmarks of authentic materials.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">2. Pricing, GST &amp; Payment Confirmation</h2>
              <p>
                All listed prices are in Indian Rupees (INR). Applicable 18% GST (CGST 9% + SGST 9%, HSN 9403) is
                itemized at checkout and on your official tax invoice. Orders paid via a 20% UPI booking token enter
                production only after UTR verification by our showroom desk; the remaining 80% balance is payable on
                delivery.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">3. Structural Warranty</h2>
              <p>
                Solid timber frames carry the structural warranty period listed on each product sheet (5 to 10 years
                against manufacturing joinery defects). Normal wear, water pooling, direct outdoor exposure, and
                unauthorized alterations are excluded.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">4. Governing Law</h2>
              <p>
                These terms are governed by the laws of India, with jurisdiction in the courts of {brand.city}.
              </p>
            </section>
          </>
        )}

        {docType === 'refunds' && (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">1. Delivery &amp; White-Glove Assembly</h2>
              <p>
                Ready-stock items dispatch within 5–10 business days. Made-to-order pieces take 12–22 days depending on
                timber and upholstery customization. White-glove room placement and assembly are included across metro
                corridors serviced by {brand.shopName}.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">2. Cancellation Window</h2>
              <p>
                Orders can be cancelled with a full refund within <strong>48 hours</strong> of payment confirmation (before
                timber cutting begins). Custom-finished orders cancelled after 48 hours may incur a 15% material and
                workshop restocking fee.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">3. Transit Damage &amp; Returns</h2>
              <p>
                Please inspect your furniture upon delivery before signing the handover note. Any transit damage must be
                reported within 24 hours with photos to <strong>{brand.phone}</strong>. Verified defects are repaired,
                replaced, or refunded within 7–10 business days to the original UPI/bank account.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-[#171716]">4. Refund Support</h2>
              <p>
                For order tracking, rescheduling, or refund status, contact {brand.shopName} at {brand.address} or call{' '}
                <strong>{brand.phone}</strong>.
              </p>
            </section>
          </>
        )}
      </article>
    </section>
  );
}
