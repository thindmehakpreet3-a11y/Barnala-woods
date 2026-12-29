import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import type { AppPage, FurnitureProduct } from '../types';
import { FURNITURE_CATALOG, formatInr } from '../data/catalog';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: AppPage) => void;
  onView3D: (product: FurnitureProduct) => void;
  onOpenCustomizer: () => void;
}

const PAGE_LINKS: Array<{ page: AppPage; label: string; desc: string }> = [
  { page: 'home', label: 'Home', desc: 'Flagship showcase, ROI calculator & featured collection' },
  { page: 'showroom', label: 'Showroom (16 Pieces)', desc: 'Search, filter, wishlist & live stock status' },
  { page: 'studio', label: '3D Studio Configurator', desc: '360° orbit, exploded joinery, finishes & snapshot' },
  { page: 'planner', label: '3D Room Planner', desc: 'Arrange furniture in scaled rooms & add full suite' },
  { page: 'owner', label: 'Owner Dashboard', desc: 'Daily sales graphs, stock reorder, recovery & CRM' },
  { page: 'orders', label: 'Orders & Invoices', desc: 'Order lookup, GST receipts & wishlist' },
  { page: 'craft', label: 'About & Craft', desc: 'Solid timber joinery, warranty & showroom standards' },
  { page: 'contact', label: 'Contact & Visit', desc: 'Book showroom viewing & check pincode delivery' },
];

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onView3D,
  onOpenCustomizer,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matchingPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PAGE_LINKS;
    return PAGE_LINKS.filter(
      (p) => p.label.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q),
    );
  }, [query]);

  const matchingProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FURNITURE_CATALOG.slice(0, 6);
    return FURNITURE_CATALOG.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.materialsSummary.toLowerCase().includes(q),
    );
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/50">
      <div className="modal-pop w-full max-w-xl bg-[#F7F7F4] rounded-xl border border-black/15 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 bg-white border-b border-black/10">
          <Search className="w-4 h-4 text-[#787670] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any page, furniture piece, or owner tool..."
            className="flex-1 text-sm bg-transparent focus:outline-none text-[#171716]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="p-1 rounded hover:bg-black/6 cursor-pointer"
          >
            <X className="w-4 h-4 text-[#5A5955]" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {/* Quick Rebrand Action */}
          <div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCustomizer();
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--accent-soft)] hover:bg-[var(--accent)] hover:text-white text-[var(--accent)] text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Rebrand Website Live for a Prospective Shop (1-Click Presets)
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {matchingPages.length > 0 && (
            <div>
              <div className="px-2 text-[11px] font-medium text-[#787670] mb-1">Pages</div>
              <div className="space-y-0.5">
                {matchingPages.map((p) => (
                  <button
                    key={p.page}
                    type="button"
                    onClick={() => {
                      onNavigate(p.page);
                      onClose();
                    }}
                    className="w-full px-3 py-2 rounded-md hover:bg-white text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#171716]">{p.label}</div>
                      <div className="text-[11px] text-[#5A5955] truncate">{p.desc}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#787670] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingProducts.length > 0 && (
            <div>
              <div className="px-2 text-[11px] font-medium text-[#787670] mb-1">
                Furniture Pieces (Open in 3D Studio)
              </div>
              <div className="space-y-0.5">
                {matchingProducts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onView3D(item);
                      onClose();
                    }}
                    className="w-full px-3 py-2 rounded-md hover:bg-white text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#171716]">{item.name}</div>
                      <div className="text-[11px] text-[#5A5955]">{item.category} · {item.stockNote}</div>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#171716] shrink-0">
                      {formatInr(item.basePriceInr)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
