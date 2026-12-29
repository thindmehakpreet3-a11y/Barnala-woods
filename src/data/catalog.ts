import type {
  AccentThemeId,
  FabricFinishId,
  FinishOption,
  FurnitureDimensions,
  FurnitureProduct,
  MetalFinishId,
  ProductConfiguration,
  RoomFloorId,
  RoomSizeId,
  RoomWallId,
  ShopBrandConfig,
  StoneFinishId,
  WoodFinishId,
} from '../types';

export const DEFAULT_SHOP_BRAND: ShopBrandConfig = {
  shopName: 'Kala & Timber',
  tagline: 'Architectural solid-wood furniture made to order in India.',
  city: 'Bengaluru',
  address: '100 Feet Road, Indiranagar, Bengaluru 560038',
  phone: '+91 80 4128 9400',
  whatsappNumber: '919876543210',
  gstin: '29AABCK4821M1Z5',
  upiId: 'kalaandtimber@okhdfcbank',
  accentTheme: 'forest',
};

export const ACCENT_THEMES: Record<
  AccentThemeId,
  { name: string; primary: string; hover: string; soft: string; swatch: string }
> = {
  forest: { name: 'Deep Forest', primary: '#1F3A34', hover: '#162B26', soft: '#E6ECEA', swatch: '#1F3A34' },
  umber: { name: 'Smoked Umber', primary: '#4A3428', hover: '#36251C', soft: '#EDE8E5', swatch: '#4A3428' },
  navy: { name: 'Midnight Navy', primary: '#1E2B42', hover: '#141E30', soft: '#E6E9EF', swatch: '#1E2B42' },
  charcoal: { name: 'Gallery Charcoal', primary: '#1E1E1D', hover: '#0D0D0C', soft: '#E9E9E6', swatch: '#1E1E1D' },
};

export const WOOD_FINISHES: FinishOption<WoodFinishId>[] = [
  { id: 'walnut', name: 'American Walnut', swatch: '#593E2B', priceDelta: 0, detail: 'Hand-oiled dark grain' },
  { id: 'teak', name: 'Burma Teak', swatch: '#8B5A2B', priceDelta: 6500, detail: 'Kiln-seasoned heritage teak' },
  { id: 'smoked-oak', name: 'Smoked Oak', swatch: '#3A312A', priceDelta: 4000, detail: 'Fumed matte architectural oak' },
  { id: 'natural-ash', name: 'Natural Ash', swatch: '#C9B396', priceDelta: -2000, detail: 'Pale Scandinavian satin finish' },
];

export const FABRIC_FINISHES: FinishOption<FabricFinishId>[] = [
  { id: 'ivory-boucle', name: 'Ivory Bouclé', swatch: '#E7E2D8', priceDelta: 0, detail: 'Heavyweight textured wool-blend' },
  { id: 'oat-linen', name: 'Belgian Oat Linen', swatch: '#C8BFA9', priceDelta: 2500, detail: 'Breathable stain-guarded weave' },
  { id: 'forest-velvet', name: 'Forest Velvet', swatch: '#294840', priceDelta: 5500, detail: 'High-rub matte cotton velvet' },
  { id: 'cognac-leather', name: 'Cognac Leather', swatch: '#8D5330', priceDelta: 14000, detail: 'Full-grain aniline saddle hide' },
  { id: 'slate-weave', name: 'Slate Weave', swatch: '#5A6168', priceDelta: 1500, detail: 'Tightly woven charcoal melange' },
];

export const METAL_FINISHES: FinishOption<MetalFinishId>[] = [
  { id: 'brushed-brass', name: 'Brushed Brass', swatch: '#B39356', priceDelta: 0, detail: 'Lacquered solid brass trim' },
  { id: 'matte-black', name: 'Matte Black Steel', swatch: '#242526', priceDelta: -1500, detail: 'Powder-coated carbon steel' },
  { id: 'antique-bronze', name: 'Antique Bronze', swatch: '#68543E', priceDelta: 2000, detail: 'Hand-patinated architectural bronze' },
];

export const STONE_FINISHES: FinishOption<StoneFinishId>[] = [
  { id: 'carrara-marble', name: 'Carrara Marble', swatch: '#DFDFDD', priceDelta: 0, detail: 'Honed Italian white veining' },
  { id: 'warm-travertine', name: 'Roman Travertine', swatch: '#CFC2AD', priceDelta: 3500, detail: 'Filled honed porous limestone' },
  { id: 'nero-marquina', name: 'Nero Marquina', swatch: '#2B2B2D', priceDelta: 5000, detail: 'Deep charcoal fine-vein marble' },
];

export const FURNITURE_CATALOG: FurnitureProduct[] = [
  {
    id: 'deccan-sofa',
    name: 'Deccan Modular Sofa',
    series: 'Living Series',
    category: 'Living',
    basePriceInr: 89500,
    leadTime: '14–18 days',
    warranty: '10-year frame warranty',
    stockNote: 'Made to order',
    image: '/src/assets/images/card_deccan_sofa_1798467554459.jpg',
    shortDesc: 'Low-profile three-seater framed in a solid mortise-and-tenon plinth on tapered metal legs.',
    craftNote: 'Multi-density pocket-coil cushioning wrapped in duck-down chambers keeps silhouette crisp over years.',
    dimensions: { widthCm: 232, depthCm: 92, heightCm: 76, weightKg: 68, modelWidthM: 2.32, modelDepthM: 0.92, modelHeightM: 0.76 },
    defaultConfig: { wood: 'walnut', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'fabric', 'metal'],
    materialsSummary: 'Solid timber plinth · Upholstered down cushions · Turned metal legs',
    baseUnitsSold: 38,
  },
  {
    id: 'malabar-chair',
    name: 'Malabar Lounge Chair',
    series: 'Accent Seating',
    category: 'Living',
    basePriceInr: 34500,
    leadTime: '10–12 days',
    warranty: '7-year structural warranty',
    stockNote: 'In showroom',
    image: '/src/assets/images/card_malabar_chair_1798467556677.jpg',
    shortDesc: 'Sculpted cantilevered armrests paired with a deeply reclined saddle cushion and brass ferrules.',
    craftNote: 'Steam-bent timber rails are hand-sanded to a satin curve for balanced elbow support.',
    dimensions: { widthCm: 74, depthCm: 82, heightCm: 79, weightKg: 19, modelWidthM: 0.74, modelDepthM: 0.82, modelHeightM: 0.79 },
    defaultConfig: { wood: 'teak', fabric: 'cognac-leather', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'fabric', 'metal'],
    materialsSummary: 'Steam-bent hardwood · Full-grain cushion · Brass leg ferrules',
    baseUnitsSold: 54,
  },
  {
    id: 'sahyadri-table',
    name: 'Sahyadri Dining Table',
    series: 'Dining Architecture',
    category: 'Dining',
    basePriceInr: 74000,
    leadTime: '16–21 days',
    warranty: '10-year joinery warranty',
    stockNote: 'Made to order',
    image: '/src/assets/images/card_sahyadri_table_1798467556236.jpg',
    shortDesc: 'Chamfered solid-wood slab spanning twin monolithic trestles linked by a tensioned metal rod.',
    craftNote: 'Seats six to eight comfortably with concealed anti-warp steel underside channels.',
    dimensions: { widthCm: 220, depthCm: 98, heightCm: 75, weightKg: 86, modelWidthM: 2.2, modelDepthM: 0.98, modelHeightM: 0.75 },
    defaultConfig: { wood: 'smoked-oak', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'warm-travertine' },
    configurableLayers: ['wood', 'metal'],
    materialsSummary: '40mm solid beveled slab · Sculpted trestles · Tension stretcher bar',
    baseUnitsSold: 29,
  },
  {
    id: 'aravalli-credenza',
    name: 'Aravalli Fluted Credenza',
    series: 'Architectural Storage',
    category: 'Storage',
    basePriceInr: 68500,
    leadTime: '14–18 days',
    warranty: '7-year joinery warranty',
    stockNote: 'In showroom',
    image: '/src/assets/images/card_aravalli_credenza_1798467556867.jpg',
    shortDesc: 'Hand-milled vertical timber reeding capped by a recessed stone inlay and slim milled metal pulls.',
    craftNote: 'Soft-close concealed hinges and ventilated cable routing suit dining rooms or media lounges.',
    dimensions: { widthCm: 185, depthCm: 48, heightCm: 78, weightKg: 74, modelWidthM: 1.85, modelDepthM: 0.48, modelHeightM: 0.78 },
    defaultConfig: { wood: 'walnut', fabric: 'oat-linen', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'stone', 'metal'],
    materialsSummary: 'Fluted solid-wood doors · Honed stone inlay · Splayed brass-tip legs',
    baseUnitsSold: 24,
  },
  {
    id: 'vindhya-bed',
    name: 'Vindhya Platform Bed',
    series: 'Bedroom Suite',
    category: 'Bedroom',
    basePriceInr: 96000,
    leadTime: '18–22 days',
    warranty: '10-year frame warranty',
    stockNote: 'Made to order',
    image: '/src/assets/images/card_vindhya_bed_1798467556593.jpg',
    shortDesc: 'King-size cantilevered hardwood frame paired with an acoustic channel-tufted upholstered headboard.',
    craftNote: 'Silent slatted base requires no box spring and floats above the floor for airy proportion.',
    dimensions: { widthCm: 204, depthCm: 222, heightCm: 108, weightKg: 112, modelWidthM: 2.04, modelDepthM: 2.22, modelHeightM: 1.08 },
    defaultConfig: { wood: 'teak', fabric: 'slate-weave', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'fabric', 'metal'],
    materialsSummary: 'King timber platform · Channel-tufted headboard · Floating base',
    baseUnitsSold: 22,
  },
  {
    id: 'kaveri-coffee-table',
    name: 'Kaveri Plinth Table',
    series: 'Living Series',
    category: 'Living',
    basePriceInr: 29500,
    leadTime: '8–10 days',
    warranty: '5-year craft warranty',
    stockNote: 'Ready to ship',
    image: '/src/assets/images/card_kaveri_coffee_1798469335868.jpg',
    shortDesc: 'Monolithic honed stone tabletop cantilevered over fluted hardwood plinth columns and brass reveal.',
    craftNote: 'Sealed with breathable matte stone guard to repel tea, coffee, and spice marks.',
    dimensions: { widthCm: 130, depthCm: 76, heightCm: 36, weightKg: 54, modelWidthM: 1.3, modelDepthM: 0.76, modelHeightM: 0.36 },
    defaultConfig: { wood: 'walnut', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'warm-travertine' },
    configurableLayers: ['stone', 'wood', 'metal'],
    materialsSummary: 'Honed natural stone top · Twin timber plinths · Brass shadow reveal',
    baseUnitsSold: 41,
  },
  {
    id: 'konkan-armchair',
    name: 'Konkan Dining Chair',
    series: 'Dining Architecture',
    category: 'Dining',
    basePriceInr: 14500,
    leadTime: '7–10 days',
    warranty: '5-year structural warranty',
    stockNote: 'Ready to ship',
    image: '/src/assets/images/card_konkan_chair_1798469337335.jpg',
    shortDesc: 'Ergonomic curved hardwood backrest with splayed tapered legs and upholstered seat pad.',
    craftNote: 'Mortised rail joinery built for intensive daily dining rooms and boutique hospitality.',
    dimensions: { widthCm: 54, depthCm: 52, heightCm: 79, weightKg: 7, modelWidthM: 0.54, modelDepthM: 0.52, modelHeightM: 0.79 },
    defaultConfig: { wood: 'smoked-oak', fabric: 'oat-linen', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'fabric', 'metal'],
    materialsSummary: 'Bentwood backrest · Upholstered seat · Tapered hardwood legs',
    baseUnitsSold: 92,
  },
  {
    id: 'nalanda-bookshelf',
    name: 'Nalanda Open Bookshelf',
    series: 'Architectural Storage',
    category: 'Storage',
    basePriceInr: 52000,
    leadTime: '12–15 days',
    warranty: '7-year structural warranty',
    stockNote: 'In showroom',
    image: '/src/assets/images/card_nalanda_shelf_1798469339511.jpg',
    shortDesc: 'Five-tier library shelving uniting slim metal uprights with solid timber decks and brass bookends.',
    craftNote: 'Load-rated to 45 kg per shelf with concealed leveling feet for stone or wooden floors.',
    dimensions: { widthCm: 120, depthCm: 36, heightCm: 192, weightKg: 48, modelWidthM: 1.2, modelDepthM: 0.36, modelHeightM: 1.92 },
    defaultConfig: { wood: 'walnut', fabric: 'ivory-boucle', metal: 'matte-black', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'metal'],
    materialsSummary: 'Powder-coated frame · 5 solid timber shelves · Brass dividers',
    baseUnitsSold: 19,
  },
  {
    id: 'jaipur-tv-console',
    name: 'Jaipur Media Console',
    series: 'Living Series',
    category: 'Living',
    basePriceInr: 48500,
    leadTime: '12–16 days',
    warranty: '7-year joinery warranty',
    stockNote: 'In showroom',
    image: '/src/assets/images/card_jaipur_console_clean_1798469358602.jpg',
    shortDesc: 'Low architectural entertainment console with central AV niche, stone deck inlay, and fluted doors.',
    craftNote: 'Hidden rear cable raceway and IR-friendly spacing accommodate soundbars cleanly.',
    dimensions: { widthCm: 200, depthCm: 44, heightCm: 48, weightKg: 58, modelWidthM: 2.0, modelDepthM: 0.44, modelHeightM: 0.48 },
    defaultConfig: { wood: 'teak', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'nero-marquina' },
    configurableLayers: ['wood', 'stone', 'metal'],
    materialsSummary: 'Low fluted cabinet · Stone slab inlay · Metal sled frame',
    baseUnitsSold: 31,
  },
  {
    id: 'udaipur-nightstand',
    name: 'Udaipur Bedside Table',
    series: 'Bedroom Suite',
    category: 'Bedroom',
    basePriceInr: 18500,
    leadTime: '7–9 days',
    warranty: '5-year craft warranty',
    stockNote: 'Ready to ship',
    image: '/src/assets/images/card_udaipur_nightstand_1798469339028.jpg',
    shortDesc: 'Compact two-drawer bedside table featuring a flush stone top inlay and slender metal legs.',
    craftNote: 'Dovetail drawer boxes glide on soft-close undermount runners with brushed pulls.',
    dimensions: { widthCm: 52, depthCm: 42, heightCm: 54, weightKg: 18, modelWidthM: 0.52, modelDepthM: 0.42, modelHeightM: 0.54 },
    defaultConfig: { wood: 'teak', fabric: 'oat-linen', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'stone', 'metal'],
    materialsSummary: '2 soft-close drawers · Honed stone inlay · Slender metal base',
    baseUnitsSold: 46,
  },
  {
    id: 'nilgiri-desk',
    name: 'Nilgiri Executive Desk',
    series: 'Study Collection',
    category: 'Office',
    basePriceInr: 58000,
    leadTime: '14–16 days',
    warranty: '10-year joinery warranty',
    stockNote: 'In showroom',
    image: '/src/assets/images/card_nilgiri_desk_1798469339173.jpg',
    shortDesc: 'Architectural home-office desk with twin slim drawers, upholstered writing blotter, and cable tray.',
    craftNote: 'Finished cleanly on all four sides so it floats effortlessly in the center of a study.',
    dimensions: { widthCm: 162, depthCm: 76, heightCm: 75, weightKg: 49, modelWidthM: 1.62, modelDepthM: 0.76, modelHeightM: 0.75 },
    defaultConfig: { wood: 'walnut', fabric: 'cognac-leather', metal: 'matte-black', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'fabric', 'metal'],
    materialsSummary: 'Solid timber desktop · Aniline writing mat · Steel trestle frame',
    baseUnitsSold: 27,
  },
  {
    id: 'godavari-bench',
    name: 'Godavari Entry Bench',
    series: 'Accent Seating',
    category: 'Living',
    basePriceInr: 26500,
    leadTime: '8–12 days',
    warranty: '7-year structural warranty',
    stockNote: 'Ready to ship',
    image: '/src/assets/images/card_godavari_bench_1798469359381.jpg',
    shortDesc: 'Tailored upholstered bench poised over twin turned hardwood bolster legs and a brass tie beam.',
    craftNote: 'Ideal at entry foyers, foot-of-bed placement, or paired opposite a dining table.',
    dimensions: { widthCm: 148, depthCm: 44, heightCm: 46, weightKg: 21, modelWidthM: 1.48, modelDepthM: 0.44, modelHeightM: 0.46 },
    defaultConfig: { wood: 'walnut', fabric: 'forest-velvet', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'fabric', 'metal'],
    materialsSummary: 'Deep bench cushion · Turned cylindrical legs · Brass cross beam',
    baseUnitsSold: 33,
  },
  {
    id: 'hampi-bar-cabinet',
    name: 'Hampi Bar Cabinet',
    series: 'Dining Architecture',
    category: 'Dining',
    basePriceInr: 78000,
    leadTime: '16–20 days',
    warranty: '7-year joinery warranty',
    stockNote: 'Made to order',
    image: '/src/assets/images/card_hampi_bar_1798469356310.jpg',
    shortDesc: 'Vertical two-door entertaining cabinet with fluted timber facade, marble serving shelf, and brass collar.',
    craftNote: 'Interior accommodates 18 bottles, stemware racks, and warm recessed motion strip lighting.',
    dimensions: { widthCm: 96, depthCm: 46, heightCm: 148, weightKg: 72, modelWidthM: 0.96, modelDepthM: 0.46, modelHeightM: 1.48 },
    defaultConfig: { wood: 'smoked-oak', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'warm-travertine' },
    configurableLayers: ['wood', 'stone', 'metal'],
    materialsSummary: 'Fluted double doors · Interior stone deck · Metal sled legs',
    baseUnitsSold: 15,
  },
  {
    id: 'mysore-ottoman',
    name: 'Mysore Round Ottoman',
    series: 'Accent Seating',
    category: 'Living',
    basePriceInr: 19500,
    leadTime: '6–8 days',
    warranty: '5-year structural warranty',
    stockNote: 'Ready to ship',
    image: '/src/assets/images/card_mysore_ottoman_1798469359431.jpg',
    shortDesc: 'Sculptural low drum ottoman upholstered in taut wool-blend or velvet atop a spun metal base ring.',
    craftNote: 'High-resilience HR foam core maintains clean cylindrical architecture under everyday seating.',
    dimensions: { widthCm: 64, depthCm: 64, heightCm: 42, weightKg: 11, modelWidthM: 0.64, modelDepthM: 0.64, modelHeightM: 0.42 },
    defaultConfig: { wood: 'walnut', fabric: 'forest-velvet', metal: 'brushed-brass', stone: 'carrara-marble' },
    configurableLayers: ['fabric', 'metal'],
    materialsSummary: 'Plush cylindrical core · Spun metal plinth ring · Non-mark glides',
    baseUnitsSold: 49,
  },
  {
    id: 'coromandel-dresser',
    name: 'Coromandel 6-Drawer Dresser',
    series: 'Bedroom Suite',
    category: 'Bedroom',
    basePriceInr: 62000,
    leadTime: '14–18 days',
    warranty: '7-year joinery warranty',
    stockNote: 'In showroom',
    image: '/src/assets/images/card_coromandel_dresser_1798469361302.jpg',
    shortDesc: 'Wide symmetrical chest of drawers with solid mitered borders, bar pulls, and honed stone top.',
    craftNote: 'Six full-extension compartments hold wardrobe essentials with quiet soft-close damping.',
    dimensions: { widthCm: 156, depthCm: 48, heightCm: 84, weightKg: 79, modelWidthM: 1.56, modelDepthM: 0.48, modelHeightM: 0.84 },
    defaultConfig: { wood: 'natural-ash', fabric: 'ivory-boucle', metal: 'antique-bronze', stone: 'carrara-marble' },
    configurableLayers: ['wood', 'stone', 'metal'],
    materialsSummary: '6 full-extension drawers · Honed stone top · Solid mitered frame',
    baseUnitsSold: 18,
  },
  {
    id: 'lutyens-side-table',
    name: 'Lutyens Pedestal Table',
    series: 'Living Series',
    category: 'Living',
    basePriceInr: 16500,
    leadTime: '5–7 days',
    warranty: '5-year craft warranty',
    stockNote: 'Ready to ship',
    image: '/src/assets/images/card_lutyens_side_1798469362495.jpg',
    shortDesc: 'Lathe-turned sculptural hourglass timber pedestal crowned with a beveled circular stone disk.',
    craftNote: 'Balanced weighted steel core inside the base prevents tipping beside deep lounge seating.',
    dimensions: { widthCm: 46, depthCm: 46, heightCm: 54, weightKg: 14, modelWidthM: 0.46, modelDepthM: 0.46, modelHeightM: 0.54 },
    defaultConfig: { wood: 'walnut', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'warm-travertine' },
    configurableLayers: ['wood', 'stone', 'metal'],
    materialsSummary: 'Turned hourglass column · Beveled stone top · Brass neck ring',
    baseUnitsSold: 61,
  },
];

export const ROOM_SIZES: Record<RoomSizeId, { label: string; feetLabel: string; widthM: number; depthM: number }> = {
  compact: { label: 'Compact', feetLabel: '12 × 14 ft', widthM: 3.66, depthM: 4.27 },
  standard: { label: 'Standard', feetLabel: '16 × 18 ft', widthM: 4.88, depthM: 5.49 },
  grand: { label: 'Grand', feetLabel: '20 × 22 ft', widthM: 6.1, depthM: 6.7 },
};

export const ROOM_FLOORS: Array<{ id: RoomFloorId; name: string; swatch: string }> = [
  { id: 'herringbone-oak', name: 'Herringbone Oak', swatch: '#B8986E' },
  { id: 'italian-marble', name: 'Italian Marble', swatch: '#E2E0DA' },
  { id: 'microcement', name: 'Microcement', swatch: '#BEBDB6' },
  { id: 'dark-slate', name: 'Dark Slate', swatch: '#45484B' },
];

export const ROOM_WALLS: Array<{ id: RoomWallId; name: string; hex: string }> = [
  { id: 'gallery-chalk', name: 'Gallery Chalk', hex: '#EEEDE8' },
  { id: 'stone-greige', name: 'Stone Greige', hex: '#DCD7CE' },
  { id: 'sage-plaster', name: 'Sage Plaster', hex: '#CFD6CE' },
  { id: 'midnight-ink', name: 'Midnight Ink', hex: '#283034' },
];

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function cmToFeetInches(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

export function formatDimensionsText(d: FurnitureDimensions): string {
  return `${d.widthCm} × ${d.depthCm} × ${d.heightCm} cm (${cmToFeetInches(d.widthCm)} × ${cmToFeetInches(d.depthCm)})`;
}

export function getFinishName<T extends string>(options: FinishOption<T>[], id: T): string {
  return options.find((opt) => opt.id === id)?.name ?? id;
}

export function calculateConfiguredPrice(
  product: FurnitureProduct,
  config: ProductConfiguration,
): number {
  let total = product.basePriceInr;
  if (product.configurableLayers.includes('wood')) {
    total += WOOD_FINISHES.find((f) => f.id === config.wood)?.priceDelta ?? 0;
  }
  if (product.configurableLayers.includes('fabric')) {
    total += FABRIC_FINISHES.find((f) => f.id === config.fabric)?.priceDelta ?? 0;
  }
  if (product.configurableLayers.includes('metal')) {
    total += METAL_FINISHES.find((f) => f.id === config.metal)?.priceDelta ?? 0;
  }
  if (product.configurableLayers.includes('stone')) {
    total += STONE_FINISHES.find((f) => f.id === config.stone)?.priceDelta ?? 0;
  }
  return total;
}

export function summarizeConfig(
  product: FurnitureProduct,
  config: ProductConfiguration,
): string {
  const parts: string[] = [];
  if (product.configurableLayers.includes('wood')) {
    parts.push(getFinishName(WOOD_FINISHES, config.wood));
  }
  if (product.configurableLayers.includes('fabric')) {
    parts.push(getFinishName(FABRIC_FINISHES, config.fabric));
  }
  if (product.configurableLayers.includes('stone')) {
    parts.push(getFinishName(STONE_FINISHES, config.stone));
  }
  if (product.configurableLayers.includes('metal')) {
    parts.push(getFinishName(METAL_FINISHES, config.metal));
  }
  return parts.join(' · ');
}

export function calculateEmi(principal: number, months: number, annualRatePct = 10.5): number {
  if (months <= 0) return principal;
  if (annualRatePct <= 0) return principal / months;
  const r = annualRatePct / 12 / 100;
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

export function estimateDeliveryByPincode(pincode: string): {
  valid: boolean;
  region?: string;
  window?: string;
  codAvailable?: boolean;
} {
  const clean = pincode.trim();
  if (!/^[1-9][0-9]{5}$/.test(clean)) {
    return { valid: false };
  }
  const zone = clean[0];
  if (zone === '5') {
    return { valid: true, region: 'South India Metro Hub', window: '5–8 business days after crafting', codAvailable: true };
  }
  if (zone === '4' || zone === '1' || zone === '6') {
    return { valid: true, region: 'Primary Express Corridor', window: '7–11 business days after crafting', codAvailable: true };
  }
  return { valid: true, region: 'Pan-India White-Glove Partner', window: '10–14 business days after crafting', codAvailable: true };
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanPhone = phoneDigits.replace(/\D/g, '') || '919876543210';
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export const HERO_IMAGE = '/src/assets/images/hero_living_room_1798467555224.jpg';
