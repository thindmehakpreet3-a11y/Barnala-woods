import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { ShopBrandConfig } from '../types';
import { HERO_IMAGE, buildWhatsAppUrl } from '../data/catalog';

interface CraftPageProps {
  brand: ShopBrandConfig;
  onOpenCustomizer: () => void;
  onOpenShowroom: () => void;
}

export function CraftPage({ brand, onOpenCustomizer, onOpenShowroom }: CraftPageProps) {
  return (
    <section className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-16 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="text-xs text-[#5A5955] mb-3">Workshop &amp; Craftsmanship</p>
            <h1 className="font-display text-4xl md:text-6xl font-medium tracking-tight text-[#171716] leading-[1.04]">
              Built with solid timber, backed by digital precision
            </h1>
            <p className="text-[15px] text-[#52514D] leading-relaxed mt-6">
              Every piece at {brand.shopName} begins with kiln-seasoned hardwood—American Walnut,
              Burma Teak, Smoked Oak, or Natural Ash—joined using traditional mortise-and-tenon
              techniques designed to outlast trends and climate shifts across India.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenShowroom}
              className="px-5 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Browse All 16 Pieces
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="px-5 py-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-sm font-medium rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Customize for Your Shop
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl overflow-hidden bg-[#E5E5DF] min-h-[320px]">
          <img
            src={HERO_IMAGE}
            alt={`${brand.shopName} craftsmanship studio`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Craft Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pt-10 border-t border-black/10">
        <div>
          <h2 className="text-sm font-semibold text-[#171716]">01. Kiln-Seasoned Timber</h2>
          <p className="text-xs text-[#5A5955] leading-relaxed mt-2">
            Moisture-controlled to 8–10% to withstand humid monsoons and dry northern winters without warping.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-[#171716]">02. Hand-Finished Oils &amp; Stones</h2>
          <p className="text-xs text-[#5A5955] leading-relaxed mt-2">
            Natural zero-VOC matte oil finishes preserve tactile wood grain; marble tops receive breathable stain sealing.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-[#171716]">03. 5–10 Year Warranty</h2>
          <p className="text-xs text-[#5A5955] leading-relaxed mt-2">
            Comprehensive structural coverage on all solid-wood frames, joinery, and hardware with scheduled care reminders.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-[#171716]">04. White-Glove Assembly</h2>
          <p className="text-xs text-[#5A5955] leading-relaxed mt-2">
            Trained technicians deliver, assemble, level, and remove all packaging across metro and tier-2 corridors.
          </p>
        </div>
      </div>

      {/* Showroom White-Label System Summary */}
      <div className="bg-white border border-black/10 rounded-xl p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="text-xs text-[#5A5955] mb-2">Complete 8-Page Showroom Platform</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-[#171716]">
            Engineered to power modern furniture businesses
          </h2>
          <p className="text-sm text-[#5A5955] leading-relaxed mt-3">
            Includes the Lost Customer Recovery System, Interactive 3D Product Showroom,
            Automatic Stock &amp; Reorder Assistant, Customer Retention CRM, and Daily Business
            Intelligence graphs—all rebrandable in seconds.
          </p>
        </div>
        <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
          <button
            type="button"
            onClick={onOpenCustomizer}
            className="px-5 py-3 bg-[var(--accent)] text-white text-xs font-medium rounded-lg cursor-pointer"
          >
            Rebrand Live Demo
          </button>
          <a
            href={buildWhatsAppUrl(
              brand.whatsappNumber,
              `Hello ${brand.shopName}, I would like to discuss a custom furniture order.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg"
          >
            WhatsApp Showroom
          </a>
        </div>
      </div>
    </section>
  );
}
