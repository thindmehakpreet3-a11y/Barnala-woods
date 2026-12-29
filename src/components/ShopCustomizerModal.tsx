import React, { useState } from 'react';
import { Check, Copy, RotateCcw, X } from 'lucide-react';
import type { AccentThemeId, ShopBrandConfig } from '../types';
import { ACCENT_THEMES, DEFAULT_SHOP_BRAND } from '../data/catalog';

interface ShopCustomizerModalProps {
  open: boolean;
  brand: ShopBrandConfig;
  onChange: (next: ShopBrandConfig) => void;
  onClose: () => void;
}

export function ShopCustomizerModal({
  open,
  brand,
  onChange,
  onClose,
}: ShopCustomizerModalProps) {
  const [copiedPitch, setCopiedPitch] = useState(false);

  if (!open) return null;

  const pitchSummary = [
    `8-Page 3D Furniture Showroom Website Proposal — ${brand.shopName}`,
    `Package Price: ₹10,000 (One-Time Setup)`,
    `Included 8 Pages:`,
    `Home · Interactive Showroom (16 Pieces) · 3D Configurator Studio · 3D Room Planner · Owner Dashboard · Track & Orders · Craft · Contact & Booking`,
    `Included 5 Core Systems:`,
    `1. Lost Customer Recovery System (abandoned cart tracking + WhatsApp COMEBACK10 recovery + recovered revenue tracking)`,
    `2. Interactive Product Showroom (16 full 3D PBR furniture models with search, filters, live stock & wishlist)`,
    `3. Automatic Stock & Reorder Assistant (low-stock alerts, days-left cover, approve POs, WhatsApp supplier orders)`,
    `4. Customer Retention System (repeat-buyer CRM, loyalty tiers, wood-care reminders & WhatsApp follow-ups)`,
    `5. Daily Business Intelligence Assistant (daily sales graphs, top-selling products chart, category revenue & live owner briefing)`,
    `Full White-Label Rebranding (${brand.shopName}, ${brand.city}, GSTIN: ${brand.gstin})`,
  ].join('\n');

  const handleCopyPitch = () => {
    navigator.clipboard?.writeText(pitchSummary).catch(() => {});
    setCopiedPitch(true);
    window.setTimeout(() => setCopiedPitch(false), 1800);
  };

const DEMO_PRESETS: Array<{ label: string; config: ShopBrandConfig }> = [
  {
    label: 'Bengaluru (Forest)',
    config: DEFAULT_SHOP_BRAND,
  },
  {
    label: 'Ludhiana (Umber)',
    config: {
      shopName: 'Royal Oak House',
      tagline: 'Heirloom teak & upholstered furniture crafted for Punjab homes.',
      city: 'Ludhiana',
      address: 'Ferozepur Road, Model Town, Ludhiana 141002',
      phone: '+91 161 462 8800',
      whatsappNumber: '919814001122',
      gstin: '03AABCR7721K1Z8',
      upiId: 'royaloakhouse@ybl',
      accentTheme: 'umber',
    },
  },
  {
    label: 'Mumbai (Navy)',
    config: {
      shopName: 'Atelier Living',
      tagline: 'Contemporary architectural interiors for modern city apartments.',
      city: 'Mumbai',
      address: 'Raghuvanshi Mills, Lower Parel, Mumbai 400013',
      phone: '+91 22 4901 3300',
      whatsappNumber: '919820334455',
      gstin: '27AABCA5512L1Z2',
      upiId: 'atelierliving@okaxis',
      accentTheme: 'navy',
    },
  },
  {
    label: 'Jaipur (Charcoal)',
    config: {
      shopName: 'Heritage Timber',
      tagline: 'Hand-carved solid wood and natural Makrana marble furniture.',
      city: 'Jaipur',
      address: 'MI Road, C-Scheme, Jaipur 302001',
      phone: '+91 141 402 7600',
      whatsappNumber: '919829556677',
      gstin: '08AABCH9940P1Z9',
      upiId: 'heritagetimber@okicici',
      accentTheme: 'charcoal',
    },
  },
];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} aria-hidden="true" />
      <div className="modal-pop relative w-full max-w-lg bg-[#F7F7F4] rounded-xl border border-black/12 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between bg-white">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#171716]">
              Customize for Your Shop
            </h2>
            <p className="text-xs text-[#5A5955]">
              Changes apply live across the entire storefront, invoices, WhatsApp quotes, and owner panel.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customizer"
            className="p-2 rounded-md hover:bg-black/6 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* 1-Click Live Pitch Demo Presets */}
          <div className="pb-3 border-b border-black/8">
            <div className="text-[11px] font-medium text-[#5A5955] mb-2">
              1-Click Showroom Demo Presets
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange(preset.config)}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap truncate ${
                    brand.shopName === preset.config.shopName
                      ? 'bg-[var(--accent)] border-transparent text-white'
                      : 'bg-white border-black/10 text-[#3F3E3A] hover:bg-[#ECECE7]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">Shop Name</label>
              <input
                type="text"
                value={brand.shopName}
                onChange={(e) => onChange({ ...brand, shopName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">City</label>
              <input
                type="text"
                value={brand.city}
                onChange={(e) => onChange({ ...brand, city: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171716] mb-1">Hero Tagline</label>
            <input
              type="text"
              value={brand.tagline}
              onChange={(e) => onChange({ ...brand, tagline: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171716] mb-1">Showroom Address</label>
            <input
              type="text"
              value={brand.address}
              onChange={(e) => onChange({ ...brand, address: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">
                WhatsApp Number (with 91)
              </label>
              <input
                type="text"
                value={brand.whatsappNumber}
                onChange={(e) => onChange({ ...brand, whatsappNumber: e.target.value.replace(/\D/g, '') })}
                placeholder="919876543210"
                className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">Display Phone</label>
              <input
                type="text"
                value={brand.phone}
                onChange={(e) => onChange({ ...brand, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">GSTIN</label>
              <input
                type="text"
                value={brand.gstin}
                onChange={(e) => onChange({ ...brand, gstin: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)] font-mono-spec"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">
                UPI ID (GPay / PhonePe / Paytm)
              </label>
              <input
                type="text"
                value={brand.upiId ?? ''}
                onChange={(e) => onChange({ ...brand, upiId: e.target.value.trim() })}
                placeholder="shopname@okhdfcbank"
                className="w-full px-3 py-2 text-sm bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)] font-mono-spec"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171716] mb-2">Brand Accent Theme</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(ACCENT_THEMES) as AccentThemeId[]).map((key) => {
                const t = ACCENT_THEMES[key];
                const active = brand.accentTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChange({ ...brand, accentTheme: key })}
                    className={`p-2 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                      active ? 'border-[var(--accent)] bg-white' : 'border-black/10 bg-[#ECECE7] hover:bg-white'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span className="text-[11px] font-medium text-[#171716] truncate">
                      {t.name.split(' ')[1]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-black/10 bg-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_SHOP_BRAND)}
              className="px-3 py-2 text-xs text-[#5A5955] hover:text-[#171716] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleCopyPitch}
              className="px-3 py-2 text-xs font-medium bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] rounded-md flex items-center gap-1.5 cursor-pointer"
            >
              {copiedPitch ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPitch ? 'Proposal Copied' : 'Copy ₹10k Proposal'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
