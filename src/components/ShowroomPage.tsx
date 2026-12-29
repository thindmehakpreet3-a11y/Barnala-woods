import React, { useMemo, useState } from 'react';
import { Heart, Search } from 'lucide-react';
import type {
  FurnitureCategory,
  FurnitureId,
  FurnitureProduct,
  InventoryItem,
  ProductConfiguration,
} from '../types';
import {
  FURNITURE_CATALOG,
  calculateEmi,
  cmToFeetInches,
  formatInr,
} from '../data/catalog';
import { FurnitureBlueprint } from './FurnitureBlueprint';

interface ShowroomPageProps {
  inventory: InventoryItem[];
  wishlist: FurnitureId[];
  onToggleWishlist: (id: FurnitureId) => void;
  onView3D: (product: FurnitureProduct) => void;
  onAddToBag: (product: FurnitureProduct, config: ProductConfiguration) => void;
  onOpenPlanner: () => void;
}

const CATEGORIES: FurnitureCategory[] = ['All', 'Living', 'Dining', 'Bedroom', 'Storage', 'Office'];

export function ShowroomPage({
  inventory,
  wishlist,
  onToggleWishlist,
  onView3D,
  onAddToBag,
  onOpenPlanner,
}: ShowroomPageProps) {
  const [category, setCategory] = useState<FurnitureCategory>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);

  const stockMap = useMemo(() => {
    const m = new Map<string, InventoryItem>();
    inventory.forEach((i) => m.set(i.productId, i));
    return m;
  }, [inventory]);

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FURNITURE_CATALOG.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (inStockOnly) {
        const inv = stockMap.get(item.id);
        if (!inv || inv.stockQty <= 0) return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.materialsSummary.toLowerCase().includes(q) ||
        item.series.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return a.basePriceInr - b.basePriceInr;
      if (sortBy === 'price-desc') return b.basePriceInr - a.basePriceInr;
      return b.baseUnitsSold - a.baseUnitsSold;
    });
  }, [category, query, sortBy, inStockOnly, stockMap]);

  return (
    <section className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-black/10">
        <div>
          <p className="text-xs text-[#5A5955] mb-2">Interactive Product Showroom · 16 Designs</p>
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
            Explore Every Piece in 3D
          </h1>
          <p className="text-sm text-[#5A5955] mt-2 max-w-xl">
            Every design includes a full interactive 3D PBR model, custom timber and fabric swatches,
            live showroom stock status, and instant room placement.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPlanner}
          className="px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer self-start md:self-auto"
        >
          Open 3D Room Planner
        </button>
      </div>

      {/* Interactive Toolbar */}
      <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#ECECE7] rounded-lg overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955] hover:text-[#171716]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#787670]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sofa, desk, marble..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-black/12 rounded-md w-52 focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'price-asc' | 'price-desc')}
            aria-label="Sort products"
            className="px-3 py-2 text-xs bg-white border border-black/12 rounded-md cursor-pointer"
          >
            <option value="popular">Most Popular</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setInStockOnly((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              inStockOnly
                ? 'bg-[var(--accent)] border-transparent text-white'
                : 'bg-white border-black/12 text-[#3F3E3A]'
            }`}
          >
            Ready Stock Only
          </button>
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs text-[#5A5955] mb-5 tabular-nums">
        Showing {visibleProducts.length} of {FURNITURE_CATALOG.length} furniture pieces
      </p>

      {/* Showroom Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-xl border border-black/10">
          <p className="font-display text-2xl text-[#171716] mb-2">No pieces match your filter</p>
          <p className="text-xs text-[#5A5955] mb-4">Try clearing your search or switching category.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setQuery('');
              setInStockOnly(false);
            }}
            className="px-4 py-2 bg-[var(--accent)] text-white text-xs font-medium rounded-md cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {visibleProducts.map((item) => {
            const inv = stockMap.get(item.id);
            const saved = wishlist.includes(item.id);
            const emi = calculateEmi(item.basePriceInr, 12, 10.5);
            const isLow = inv ? inv.stockQty <= inv.reorderPoint : false;

            return (
              <article
                key={item.id}
                className="luxury-card group flex flex-col bg-white rounded-xl overflow-hidden border border-black/8"
              >
                <div className="relative aspect-[4/3] w-full bg-[#ECECE7] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onView3D(item)}
                    className="w-full h-full block cursor-pointer"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
                      />
                    ) : (
                      <FurnitureBlueprint product={item} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(item.id)}
                    aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name}`}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/92 border border-black/10 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        saved ? 'fill-[#9A4B3D] text-[#9A4B3D]' : 'text-[#3F3E3A]'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#5A5955] mb-1">
                      {item.category} · {cmToFeetInches(item.dimensions.widthCm)} wide ·{' '}
                      <span className={isLow ? 'text-[#B42318]' : 'text-[#1F6F4A]'}>
                        {inv ? `${inv.stockQty} in stock` : item.stockNote}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-semibold text-[#171716] leading-snug">
                      <button
                        type="button"
                        onClick={() => onView3D(item)}
                        className="text-left hover:underline underline-offset-4 cursor-pointer"
                      >
                        {item.name}
                      </button>
                    </h3>
                    <p className="text-[11px] text-[#5A5955] mt-1 line-clamp-2">
                      {item.materialsSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-black/8 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#171716] tabular-nums">
                        {formatInr(item.basePriceInr)}
                      </div>
                      <div className="text-[10px] text-[#5A5955] tabular-nums">
                        EMI {formatInr(emi)}/mo
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onView3D(item)}
                        className="px-2.5 py-1.5 text-[11px] font-medium bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] rounded cursor-pointer whitespace-nowrap"
                      >
                        3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToBag(item, item.defaultConfig)}
                        className="px-2.5 py-1.5 text-[11px] font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded cursor-pointer whitespace-nowrap"
                      >
                        + Bag
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
