import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight, Check, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { OWNER_EMAIL, auth } from './firebase';
import {
  fetchAdminSnapshot,
  fetchMyOrdersFromCloud,
  fetchPublicShopSettings,
  saveCustomerToCloud,
  saveDailySalesPointToCloud,
  saveInventoryItemToCloud,
  saveLeadToCloud,
  savePurchaseOrderToCloud,
  saveShopSettingsToCloud,
  seedOwnerStarterData,
  submitAppointmentToCloud,
  submitOrderToCloud,
  updateOrderPaymentInCloud,
} from './services/firestoreSync';
import type {
  AppPage,
  CartItem,
  CustomerProfile,
  DailySalesPoint,
  FurnitureId,
  FurnitureProduct,
  InventoryItem,
  LostCustomerLead,
  OrderRecord,
  PaymentStatus,
  ProductConfiguration,
  PurchaseOrderLog,
  RecoveryStatus,
  RoomPlacement,
  ShopBrandConfig,
  ShowroomAppointment,
} from './types';
import {
  ACCENT_THEMES,
  DEFAULT_SHOP_BRAND,
  FURNITURE_CATALOG,
  HERO_IMAGE,
  calculateConfiguredPrice,
  calculateEmi,
  formatDimensionsText,
  formatInr,
  summarizeConfig,
} from './data/catalog';
import {
  INITIAL_CUSTOMERS,
  INITIAL_INVENTORY,
  INITIAL_LOST_LEADS,
  SEED_ORDERS,
  buildInitialDailySales,
} from './data/ownerData';
import { FurnitureStudio } from './components/FurnitureStudio';
import { RoomPlanner } from './components/RoomPlanner';
import { ShowroomPage } from './components/ShowroomPage';
import { OwnerDashboard } from './components/OwnerDashboard';
import { OrdersPage } from './components/OrdersPage';
import { CraftPage } from './components/CraftPage';
import { ContactPage } from './components/ContactPage';
import { FurnitureBlueprint } from './components/FurnitureBlueprint';
import { CartDrawer } from './components/CartDrawer';
import { ShopCustomizerModal } from './components/ShopCustomizerModal';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { CommandPalette } from './components/CommandPalette';
import { RoiCalculator } from './components/RoiCalculator';
import { OwnerAuthGate } from './components/OwnerAuthGate';
import { LegalPage } from './components/LegalPage';
import { useScrollReveal } from './hooks/useScrollReveal';

const MARQUEE_ITEMS = [
  'Kiln-Dried Burma Teak',
  'Interactive 3D PBR Studio',
  'Scaled Room Planner',
  'GST Tax Invoices (HSN 9403)',
  'WhatsApp Quote Recovery',
  'Daily Sales BI Graphs',
  'Automatic Reorder Alerts',
  '0% EMI Breakdown',
  'Mortise & Tenon Joinery',
  '1-Click Shop Rebranding',
];

const CLIENT_VOICES = [
  {
    quote:
      'Customers used to leave asking for photos on WhatsApp. Now they rotate the teak sofa in 3D, check their living room dimensions, and confirm orders inside the showroom.',
    name: 'Rajeshwari Nair',
    role: 'Homeowner · Indiranagar, Bengaluru',
    detail: 'Deccan 3-Seater & Sahyadri Dining Set',
  },
  {
    quote:
      'The daily sales graph and automatic low-stock alert paid for itself in our first fortnight. Sending supplier purchase orders straight to WhatsApp saved hours every week.',
    name: 'Harpreet Singh Gill',
    role: 'Showroom Director · Ludhiana',
    detail: 'Recovered 4 abandoned quotes in 30 days',
  },
  {
    quote:
      'Being able to hand clients a printed GST invoice right after checkout—and track their wood-care follow-up date automatically—makes our boutique feel like a national brand.',
    name: 'Meera Deshmukh',
    role: 'Principal Architect · Bandra, Mumbai',
    detail: 'Repeat orders up across 3 residential suites',
  },
];

function RevealSection({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { ref, visible } = useScrollReveal<HTMLElement>();
  return (
    <section
      ref={ref}
      className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </section>
  );
}

const STORAGE_KEYS = {
  brand: 'kt_shop_brand_v2',
  cart: 'kt_cart_v2',
  orders: 'kt_orders_v2',
  sales: 'kt_daily_sales_v2',
  inventory: 'kt_inventory_v2',
  leads: 'kt_lost_leads_v2',
  customers: 'kt_customers_v2',
  wishlist: 'kt_wishlist_v2',
  appointments: 'kt_appointments_v2',
  poLogs: 'kt_po_logs_v2',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [brand, setBrand] = useState<ShopBrandConfig>(() =>
    readJson<ShopBrandConfig>(STORAGE_KEYS.brand, DEFAULT_SHOP_BRAND),
  );
  const [cart, setCart] = useState<CartItem[]>(() => readJson<CartItem[]>(STORAGE_KEYS.cart, []));
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readJson<OrderRecord[]>(STORAGE_KEYS.orders, SEED_ORDERS),
  );
  const [dailySales, setDailySales] = useState<DailySalesPoint[]>(() =>
    readJson<DailySalesPoint[]>(STORAGE_KEYS.sales, buildInitialDailySales()),
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    readJson<InventoryItem[]>(STORAGE_KEYS.inventory, INITIAL_INVENTORY),
  );
  const [lostLeads, setLostLeads] = useState<LostCustomerLead[]>(() =>
    readJson<LostCustomerLead[]>(STORAGE_KEYS.leads, INITIAL_LOST_LEADS),
  );
  const [customers, setCustomers] = useState<CustomerProfile[]>(() =>
    readJson<CustomerProfile[]>(STORAGE_KEYS.customers, INITIAL_CUSTOMERS),
  );
  const [wishlist, setWishlist] = useState<FurnitureId[]>(() =>
    readJson<FurnitureId[]>(STORAGE_KEYS.wishlist, ['deccan-sofa', 'malabar-chair']),
  );
  const [appointments, setAppointments] = useState<ShowroomAppointment[]>(() =>
    readJson<ShowroomAppointment[]>(STORAGE_KEYS.appointments, []),
  );
  const [poLogs, setPoLogs] = useState<PurchaseOrderLog[]>(() =>
    readJson<PurchaseOrderLog[]>(STORAGE_KEYS.poLogs, []),
  );

  const [activePage, setActivePage] = useState<AppPage>('home');
  const [studioProduct, setStudioProduct] = useState<FurnitureProduct>(FURNITURE_CATALOG[0]);
  const [studioConfig, setStudioConfig] = useState<ProductConfiguration>(
    FURNITURE_CATALOG[0].defaultConfig,
  );
  const [plannerSeedItem, setPlannerSeedItem] = useState<{
    productId: FurnitureId;
    config: ProductConfiguration;
  } | null>(null);

  const [bagOpen, setBagOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Firebase Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudNeedsSeed, setCloudNeedsSeed] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const brandSaveTimer = useRef<number | null>(null);
  const isOwner = Boolean(
    user && user.emailVerified && user.email === OWNER_EMAIL,
  );

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public storefront brand config once on boot
  useEffect(() => {
    let active = true;
    fetchPublicShopSettings()
      .then((remote) => {
        if (active && remote) setBrand(remote);
      })
      .catch(() => {
        // Fallback smoothly to localStorage/defaults if cloud settings aren't saved yet
      });
    return () => {
      active = false;
    };
  }, []);

  // Load live cloud snapshot for verified Owner or own orders for signed-in buyer
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    if (isOwner) {
      fetchAdminSnapshot()
        .then((snap) => {
          if (!active) return;
          if (snap.orders.length > 0) setOrders(snap.orders);
          if (snap.inventory.length > 0) setInventory(snap.inventory);
          if (snap.leads.length > 0) setLostLeads(snap.leads);
          if (snap.customers.length > 0) setCustomers(snap.customers);
          if (snap.appointments.length > 0) setAppointments(snap.appointments);
          if (snap.poLogs.length > 0) setPoLogs(snap.poLogs);
          if (snap.dailySales.length > 0) setDailySales(snap.dailySales);
          setCloudNeedsSeed(snap.inventory.length === 0);
        })
        .catch(() => {});
    } else {
      fetchMyOrdersFromCloud()
        .then((myOrders) => {
          if (active && myOrders.length > 0) setOrders(myOrders);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [authReady, user, isOwner]);

  const handleSeedCloud = async () => {
    if (!isOwner) return;
    setSeeding(true);
    try {
      await seedOwnerStarterData({
        brand,
        inventory,
        leads: lostLeads,
        customers,
        dailySales,
      });
      setCloudNeedsSeed(false);
      showToast('Starter data saved to cloud database');
    } catch {
      showToast('Could not save starter data right now');
    } finally {
      setSeeding(false);
    }
  };

  const handleBrandChange = (next: ShopBrandConfig) => {
    setBrand(next);
    if (!isOwner) return;
    if (brandSaveTimer.current) window.clearTimeout(brandSaveTimer.current);
    brandSaveTimer.current = window.setTimeout(() => {
      saveShopSettingsToCloud(next).catch(() => {});
    }, 1000);
  };

  // Global Ctrl+K / Cmd+K quick-jump palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Subtle header elevation transition on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sync brand CSS accent variables & persist state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.brand, JSON.stringify(brand));
    } catch {}
    const t = ACCENT_THEMES[brand.accentTheme] ?? ACCENT_THEMES.forest;
    document.documentElement.style.setProperty('--accent', t.primary);
    document.documentElement.style.setProperty('--accent-hover', t.hover);
    document.documentElement.style.setProperty('--accent-soft', t.soft);
    document.title = `${brand.shopName} — 3D Luxury Furniture Studio`;
  }, [brand]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart)); } catch {}
  }, [cart]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)); } catch {}
  }, [orders]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(dailySales)); } catch {}
  }, [dailySales]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory)); } catch {}
  }, [inventory]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(lostLeads)); } catch {}
  }, [lostLeads]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers)); } catch {}
  }, [customers]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist)); } catch {}
  }, [wishlist]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments)); } catch {}
  }, [appointments]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.poLogs, JSON.stringify(poLogs)); } catch {}
  }, [poLogs]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const bagCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const navigate = (page: AppPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addProductToBag = (product: FurnitureProduct, config: ProductConfiguration) => {
    const unitPriceInr = calculateConfiguredPrice(product, config);
    const configSummary = summarizeConfig(product, config);
    const key = `${product.id}::${config.wood}::${config.fabric}::${config.metal}::${config.stone}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          image: product.image,
          unitPriceInr,
          quantity: 1,
          config,
          configSummary,
          dimensionsText: formatDimensionsText(product.dimensions),
        },
      ];
    });
    showToast(`Added ${product.name} to bag`);
  };

  const addRoomToBag = (placements: RoomPlacement[]) => {
    placements.forEach((p) => {
      const prod = FURNITURE_CATALOG.find((c) => c.id === p.productId);
      if (prod) addProductToBag(prod, p.config);
    });
    setBagOpen(true);
  };

  const handleSaveOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);

    // Persist order directly to Firestore (works for guest and signed-in customers)
    submitOrderToCloud(order).catch(() => {
      showToast('Saved locally — cloud sync will retry');
    });

    // Update today's Daily Sales BI graph live
    setDailySales((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const last = { ...next[next.length - 1] };
      last.revenue += order.subtotal;
      last.orders += 1;
      next[next.length - 1] = last;
      if (isOwner) saveDailySalesPointToCloud(last).catch(() => {});
      return next;
    });

    // Automatically decrement inventory for ordered SKUs
    setInventory((prev) =>
      prev.map((inv) => {
        const soldQty = order.items
          .filter((i) => i.productId === inv.productId)
          .reduce((s, i) => s + i.quantity, 0);
        if (soldQty === 0) return inv;
        const updated = { ...inv, stockQty: Math.max(0, inv.stockQty - soldQty) };
        if (isOwner) saveInventoryItemToCloud(updated).catch(() => {});
        return updated;
      }),
    );

    // Log/update customer in retention CRM
    setCustomers((prev) => {
      const cleanPhone = order.phone.replace(/\D/g, '').slice(-10);
      const existing = prev.find((c) => c.phone.replace(/\D/g, '').endsWith(cleanPhone));
      if (existing) {
        return prev.map((c) => {
          if (c.id !== existing.id) return c;
          const spend = c.lifetimeSpend + order.total;
          const tier = spend >= 300000 ? 'Atelier' : spend >= 180000 ? 'Gold' : spend >= 90000 ? 'Silver' : 'Bronze';
          const updated: CustomerProfile = {
            ...c,
            ordersCount: c.ordersCount + 1,
            lifetimeSpend: spend,
            loyaltyPoints: c.loyaltyPoints + Math.round(order.total / 100),
            tier,
            lastPurchaseDate: order.placedAt,
          };
          if (isOwner) saveCustomerToCloud(updated).catch(() => {});
          return updated;
        });
      }
      const firstProd = FURNITURE_CATALOG.find((p) => p.id === order.items[0]?.productId);
      const created: CustomerProfile = {
        id: `cust-${Date.now()}`,
        name: order.customerName,
        phone: `91${cleanPhone}`,
        city: order.pincode.startsWith('5') ? 'Bengaluru' : order.pincode.startsWith('4') ? 'Mumbai' : brand.city,
        ordersCount: 1,
        lifetimeSpend: order.total,
        loyaltyPoints: Math.round(order.total / 100),
        tier: order.total >= 180000 ? 'Gold' : order.total >= 90000 ? 'Silver' : 'Bronze',
        lastPurchaseDate: order.placedAt,
        nextCareDue: '90 days',
        favoriteCategory: firstProd?.category ?? 'Living',
        reminderSent: false,
      };
      if (isOwner) saveCustomerToCloud(created).catch(() => {});
      return [created, ...prev];
    });

    showToast(`Order #${order.orderId} submitted`);
  };

  const handleAdjustStock = (productId: FurnitureId, delta: number) => {
    setInventory((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        const updated = { ...i, stockQty: Math.max(0, i.stockQty + delta) };
        if (isOwner) saveInventoryItemToCloud(updated).catch(() => {});
        return updated;
      }),
    );
  };

  const handleApproveReorder = (productId: FurnitureId) => {
    const inv = inventory.find((i) => i.productId === productId);
    const prod = FURNITURE_CATALOG.find((p) => p.id === productId);
    if (!inv || !prod) return;
    setInventory((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        const updated = { ...i, incomingQty: i.incomingQty + i.reorderQty };
        if (isOwner) saveInventoryItemToCloud(updated).catch(() => {});
        return updated;
      }),
    );
    const po: PurchaseOrderLog = {
      poNumber: `PO-${Math.floor(1000 + Math.random() * 9000)}`,
      productId,
      productName: prod.name,
      qty: inv.reorderQty,
      costTotal: inv.reorderQty * inv.unitCostInr,
      supplierName: inv.supplierName,
      createdAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    setPoLogs((prev) => [po, ...prev]);
    if (isOwner) savePurchaseOrderToCloud(po).catch(() => {});
    showToast(`Approved ${po.poNumber} for ${inv.reorderQty}× ${prod.name}`);
  };

  const handleUpdateLeadStatus = (leadId: string, status: RecoveryStatus) => {
    const prevLead = lostLeads.find((l) => l.id === leadId);
    setLostLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        const updated = { ...l, status };
        if (isOwner) saveLeadToCloud(updated).catch(() => {});
        return updated;
      }),
    );
    if (prevLead && prevLead.status !== 'recovered' && status === 'recovered') {
      setDailySales((prev) => {
        if (prev.length === 0) return prev;
        const next = [...prev];
        const last = { ...next[next.length - 1] };
        last.recovered += prevLead.estimatedValue;
        last.revenue += prevLead.estimatedValue;
        next[next.length - 1] = last;
        if (isOwner) saveDailySalesPointToCloud(last).catch(() => {});
        return next;
      });
      showToast(`Recovered ${formatInr(prevLead.estimatedValue)} from ${prevLead.customerName}`);
    }
  };

  const handleToggleWishlist = (id: FurnitureId) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleUpdatePaymentStatus = (orderId: string, status: PaymentStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, paymentStatus: status } : o)),
    );
    setInvoiceOrder((prev) =>
      prev && prev.orderId === orderId ? { ...prev, paymentStatus: status } : prev,
    );
    if (isOwner) {
      updateOrderPaymentInCloud(orderId, status).catch(() => {});
    }
    showToast(`Order #${orderId} marked ${status === 'paid' ? 'Paid' : status}`);
  };

  const handleView3D = (product: FurnitureProduct) => {
    setStudioProduct(product);
    setStudioConfig(product.defaultConfig);
    navigate('studio');
  };

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'showroom', label: 'Showroom' },
    { id: 'studio', label: '3D Studio' },
    { id: 'planner', label: 'Room Planner' },
    { id: 'owner', label: 'Owner' },
  ];

  const featuredProducts = FURNITURE_CATALOG.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F2] text-[#171716]">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header
        className={`sticky top-0 z-40 h-16 px-5 md:px-10 lg:px-14 flex items-center justify-between gap-8 border-b transition-all duration-300 ${
          scrolled
            ? 'bg-[#F5F5F2] border-black/12 shadow-[0_8px_30px_-20px_rgba(23,23,22,0.28)]'
            : 'bg-[#F5F5F2]/95 border-black/10'
        }`}
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-display text-2xl font-medium tracking-tight text-[#171716] whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80"
        >
          {brand.shopName}
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4D4C48]">
          {navItems.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => navigate(nav.id)}
              className={`luxury-link hover:text-[#171716] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-0.5 ${
                activePage === nav.id ? 'text-[#171716] is-active' : ''
              }`}
            >
              {nav.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setBagOpen(true)}
          className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-md transition-all duration-200 hover:-translate-y-px flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span className="tabular-nums">Bag ({bagCount})</span>
        </button>
      </header>

      {/* Main Content Router across 8 Pages */}
      <main className="flex-1">
        <div key={activePage} className="page-enter">
        {activePage === 'home' && (
          <>
            {/* Editorial Hero Showcase */}
            <section className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 pt-8 md:pt-12 pb-12 md:pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-6">
                  <div>
                    <p className="hero-reveal-1 text-xs text-[#5A5955] mb-5 tracking-wide">
                      {brand.city} Showroom · 16 3D Designs · 8 Connected Pages
                    </p>
                    <h1
                      className="hero-reveal-2 font-display font-medium tracking-tight text-[#171716] leading-[1.03]"
                      style={{
                        fontSize: 'clamp(2.5rem, 4.6vw, 4.25rem)',
                        textWrap: 'balance',
                      }}
                    >
                      Solid wood furniture, experienced in 3D
                    </h1>
                    <p className="hero-reveal-3 text-[15px] text-[#52514D] leading-relaxed mt-6 max-w-md">
                      {brand.tagline} Inspect 16 pieces in real-time 3D, plan rooms to exact
                      feet-and-inches scale, and manage sales, stock, and repeat buyers from one owner panel.
                    </p>
                  </div>

                  <div className="hero-reveal-3 mt-10 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('showroom')}
                      className="px-6 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-all duration-200 hover:-translate-y-px flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      Enter Showroom (16)
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('owner')}
                      className="px-5 py-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Owner Dashboard
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 relative rounded-xl overflow-hidden bg-[#E5E5DF] min-h-[320px] md:min-h-[440px] lg:min-h-[540px] shadow-[0_24px_60px_-28px_rgba(23,23,22,0.28)]">
                  <img
                    src={HERO_IMAGE}
                    alt={`${brand.shopName} living room showcase`}
                    referrerPolicy="no-referrer"
                    className="hero-ken-burns w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                    <div>
                      <p className="text-xs text-white/80">Featured Suite</p>
                      <p className="font-display text-2xl font-medium">Deccan Living Collection</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleView3D(FURNITURE_CATALOG[0])}
                      className="px-3.5 py-2 bg-white text-[#171716] text-xs font-medium rounded-md hover:bg-[#F5F5F2] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Configure in 3D
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-7 border-t border-black/10 grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-lg font-semibold text-[#171716] tabular-nums">16 Designs</div>
                  <div className="text-xs text-[#5A5955] mt-0.5">All interactive 3D PBR models</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-[#171716] tabular-nums">8 Pages</div>
                  <div className="text-xs text-[#5A5955] mt-0.5">Showroom, Studio, Planner &amp; Owner</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-[#171716] tabular-nums">Daily BI</div>
                  <div className="text-xs text-[#5A5955] mt-0.5">Sales &amp; top-product graphs</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-[#171716] tabular-nums">Auto Stock</div>
                  <div className="text-xs text-[#5A5955] mt-0.5">Reorder alerts &amp; WhatsApp POs</div>
                </div>
              </div>
            </section>

            {/* Editorial Materials & Capability Marquee */}
            <div className="marquee-wrap w-full overflow-hidden bg-[#171716] text-[#EAE8E1] border-y border-black/15 py-3.5">
              <div className="marquee-track items-center gap-10">
                {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="flex items-center gap-10 whitespace-nowrap text-xs tracking-[0.12em] uppercase text-[#DEDBD2]"
                  >
                    <span>{item}</span>
                    <span className="text-[#C7B089] text-[10px]">◆</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Featured Collection Preview */}
            <RevealSection className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-14 md:py-20">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs text-[#5A5955] mb-2">Signature Pieces</p>
                  <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
                    Featured Showroom Goods
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('showroom')}
                  className="text-sm font-medium text-[var(--accent)] hover:underline underline-offset-4 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  View all 16 pieces
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {featuredProducts.map((item) => (
                  <article
                    key={item.id}
                    className="luxury-card group flex flex-col bg-white rounded-xl overflow-hidden border border-black/8"
                  >
                    <button
                      type="button"
                      onClick={() => handleView3D(item)}
                      className="relative aspect-[4/3] w-full bg-[#ECECE7] overflow-hidden cursor-pointer block"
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
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="text-[11px] text-[#5A5955] mb-1">
                          {item.category} · {item.stockNote}
                        </div>
                        <h3 className="text-base font-semibold text-[#171716]">{item.name}</h3>
                        <p className="text-xs text-[#5A5955] mt-1 line-clamp-2">
                          {item.materialsSummary}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-black/8">
                        <div>
                          <div className="text-[15px] font-semibold text-[#171716] tabular-nums">
                            {formatInr(item.basePriceInr)}
                          </div>
                          <div className="text-[11px] text-[#5A5955] tabular-nums">
                            EMI {formatInr(calculateEmi(item.basePriceInr, 12, 10.5))}/mo
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleView3D(item)}
                            className="px-3 py-1.5 text-xs font-medium bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] rounded-md cursor-pointer"
                          >
                            View 3D
                          </button>
                          <button
                            type="button"
                            onClick={() => addProductToBag(item, item.defaultConfig)}
                            className="px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-white rounded-md cursor-pointer"
                          >
                            + Bag
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </RevealSection>

            {/* Interactive ₹10,000 Shop ROI Calculator */}
            <RevealSection className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-14">
              <RoiCalculator brand={brand} onOpenCustomizer={() => setCustomizerOpen(true)} />
            </RevealSection>

            {/* Blueprint 5 Core Systems Strip */}
            <RevealSection className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-16 md:py-20 border-t border-black/8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-4">
                  <p className="text-xs text-[#5A5955] mb-2">Built-In Business Systems</p>
                  <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-[#171716] leading-tight">
                    Five growth engines included out of the box
                  </h2>
                  <p className="text-sm text-[#5A5955] leading-relaxed mt-3">
                    Every feature connects directly to live customer orders, inventory counts, and WhatsApp outreach.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate('owner')}
                      className="px-4 py-2.5 bg-[var(--accent)] text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Open Owner Panel
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomizerOpen(true)}
                      className="px-4 py-2.5 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Rebrand Demo
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7 lg:border-l border-black/10 lg:pl-10">
                  <div>
                    <h3 className="text-sm font-semibold text-[#171716]">01. Lost Customer Recovery</h3>
                    <p className="text-xs text-[#5A5955] leading-relaxed mt-1.5">
                      Spot abandoned bags and unconfirmed quotes, send COMEBACK10 offers via WhatsApp, and track recovered sales.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#171716]">02. Interactive Showroom</h3>
                    <p className="text-xs text-[#5A5955] leading-relaxed mt-1.5">
                      16 curated pieces with live stock status, search, category filters, wishlist, and instant 3D Studio launch.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#171716]">03. Stock &amp; Reorder Assistant</h3>
                    <p className="text-xs text-[#5A5955] leading-relaxed mt-1.5">
                      Auto-flags low stock after every checkout, estimates days left, approves POs, and messages suppliers on WhatsApp.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#171716]">04. Customer Retention CRM</h3>
                    <p className="text-xs text-[#5A5955] leading-relaxed mt-1.5">
                      Loyalty tiers, lifetime spend, wood-care check-in reminders, and one-tap repeat-buyer outreach.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#171716]">05. Daily BI Assistant</h3>
                    <p className="text-xs text-[#5A5955] leading-relaxed mt-1.5">
                      Interactive daily sales graphs, most-sold furniture charts, category revenue, and automated daily owner briefing.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#171716]">06. 3D Room Planner</h3>
                    <p className="text-xs text-[#5A5955] leading-relaxed mt-1.5">
                      Drag and rotate any of the 16 pieces across custom room dimensions and add the full suite to the bag.
                    </p>
                  </div>
                </div>
              </div>
            </RevealSection>

            {/* Attributable Showroom Client Voices */}
            <RevealSection className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 pb-20 pt-6">
              <div className="border-t border-black/10 pt-14">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs text-[#5A5955] mb-2">From Showrooms &amp; Homes</p>
                    <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-[#171716]">
                      Trusted by buyers and store owners
                    </h2>
                  </div>
                  <p className="text-xs text-[#5A5955] max-w-xs">
                    Representative feedback illustrating showroom conversion, WhatsApp recovery, and GST invoicing workflows.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {CLIENT_VOICES.map((voice) => (
                    <figure
                      key={voice.name}
                      className="luxury-card bg-white rounded-xl border border-black/8 p-7 flex flex-col justify-between gap-6"
                    >
                      <blockquote className="font-display text-xl leading-snug text-[#171716]">
                        “{voice.quote}”
                      </blockquote>
                      <figcaption className="pt-4 border-t border-black/8">
                        <div className="text-xs font-semibold text-[#171716]">{voice.name}</div>
                        <div className="text-[11px] text-[#5A5955] mt-0.5">{voice.role}</div>
                        <div className="text-[11px] font-mono-spec text-[var(--accent)] mt-2">
                          {voice.detail}
                        </div>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </RevealSection>
          </>
        )}

        {activePage === 'showroom' && (
          <ShowroomPage
            inventory={inventory}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onView3D={handleView3D}
            onAddToBag={addProductToBag}
            onOpenPlanner={() => navigate('planner')}
          />
        )}

        {activePage === 'studio' && (
          <FurnitureStudio
            product={studioProduct}
            config={studioConfig}
            brand={brand}
            onSelectProduct={(p) => {
              setStudioProduct(p);
              setStudioConfig(p.defaultConfig);
            }}
            onConfigChange={setStudioConfig}
            onAddToBag={addProductToBag}
            onOpenInPlanner={(prod, cfg) => {
              setPlannerSeedItem({ productId: prod.id, config: cfg });
              navigate('planner');
            }}
          />
        )}

        {activePage === 'planner' && (
          <RoomPlanner
            brand={brand}
            initialRoomItem={plannerSeedItem}
            onAddRoomToBag={addRoomToBag}
          />
        )}

        {activePage === 'owner' && (
          <OwnerAuthGate
            brand={brand}
            authReady={authReady}
            user={user}
            isOwner={isOwner}
            cloudNeedsSeed={cloudNeedsSeed}
            seeding={seeding}
            onSyncSeed={handleSeedCloud}
          >
            <OwnerDashboard
              brand={brand}
              orders={orders}
              dailySales={dailySales}
              inventory={inventory}
              lostLeads={lostLeads}
              customers={customers}
              poLogs={poLogs}
              onAdjustStock={handleAdjustStock}
              onApproveReorder={handleApproveReorder}
              onUpdateLeadStatus={handleUpdateLeadStatus}
              onAddLead={(lead) => {
                const created = { ...lead, id: `lead-${Date.now()}` };
                setLostLeads((prev) => [created, ...prev]);
                if (isOwner) saveLeadToCloud(created).catch(() => {});
              }}
              onToggleReminderSent={(id) =>
                setCustomers((prev) =>
                  prev.map((c) => {
                    if (c.id !== id) return c;
                    const updated = { ...c, reminderSent: !c.reminderSent };
                    if (isOwner) saveCustomerToCloud(updated).catch(() => {});
                    return updated;
                  }),
                )
              }
              onAddCustomer={(cust) => {
                const created = { ...cust, id: `cust-${Date.now()}` };
                setCustomers((prev) => [created, ...prev]);
                if (isOwner) saveCustomerToCloud(created).catch(() => {});
              }}
              onOpenCustomizer={() => setCustomizerOpen(true)}
              onPrintInvoice={setInvoiceOrder}
              onUpdatePaymentStatus={handleUpdatePaymentStatus}
            />
          </OwnerAuthGate>
        )}

        {activePage === 'orders' && (
          <OrdersPage
            brand={brand}
            orders={orders}
            appointments={appointments}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onView3D={handleView3D}
            onPrintInvoice={setInvoiceOrder}
          />
        )}

        {activePage === 'craft' && (
          <CraftPage
            brand={brand}
            onOpenCustomizer={() => setCustomizerOpen(true)}
            onOpenShowroom={() => navigate('showroom')}
          />
        )}

        {activePage === 'contact' && (
          <ContactPage
            brand={brand}
            onBookAppointment={(apt) => {
              setAppointments((prev) => [apt, ...prev]);
              submitAppointmentToCloud(apt).catch(() => {});
              showToast(`Booked showroom visit #${apt.id}`);
            }}
          />
        )}

        {(activePage === 'privacy' || activePage === 'terms' || activePage === 'refunds') && (
          <LegalPage
            docType={activePage}
            brand={brand}
            onSelectDoc={(next) => navigate(next)}
            onBackHome={() => navigate('home')}
          />
        )}
        </div>
      </main>

      {/* Clean Footer linking all 8 pages + Shop Customizer */}
      <footer className="border-t border-black/10 bg-[#ECECE7]">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <div className="font-display text-xl font-medium text-[#171716]">{brand.shopName}</div>
            <p className="text-xs text-[#5A5955] mt-1">
              {brand.address} · {brand.phone}
            </p>
            <p className="text-[11px] font-mono-spec text-[#787670] mt-1">
              GSTIN: {brand.gstin}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4D4C48]">
            {(
              [
                ['home', 'Home'],
                ['showroom', 'Showroom'],
                ['studio', '3D Studio'],
                ['planner', 'Room Planner'],
                ['owner', 'Owner Dashboard'],
                ['orders', 'Orders'],
                ['craft', 'Craft'],
                ['contact', 'Contact'],
                ['privacy', 'Privacy Policy'],
                ['terms', 'Terms'],
                ['refunds', 'Shipping & Refunds'],
              ] as Array<[AppPage, string]>
            ).map(([page, label]) => (
              <button
                key={page}
                type="button"
                onClick={() => navigate(page)}
                className={`hover:text-[#171716] cursor-pointer whitespace-nowrap ${
                  activePage === page ? 'font-semibold text-[#171716]' : ''
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="px-2.5 py-1 bg-white/80 hover:bg-white border border-black/10 rounded text-[11px] text-[#3F3E3A] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3 h-3" />
              Quick Jump
              <span className="font-mono-spec text-[10px] text-[#787670]">⌘K</span>
            </button>
            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              className="font-medium text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Customize for Your Shop
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={bagOpen}
        items={cart}
        brand={brand}
        onClose={() => setBagOpen(false)}
        onUpdateQty={(key, delta) =>
          setCart((prev) =>
            prev
              .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
              .filter((item) => item.quantity > 0),
          )
        }
        onRemove={(key) => setCart((prev) => prev.filter((item) => item.key !== key))}
        onClearBag={() => setCart([])}
        onSaveOrder={handleSaveOrder}
        onPrintInvoice={setInvoiceOrder}
      />

      <ShopCustomizerModal
        open={customizerOpen}
        brand={brand}
        onChange={handleBrandChange}
        onClose={() => setCustomizerOpen(false)}
      />

      <InvoicePrintModal
        order={invoiceOrder}
        brand={brand}
        onClose={() => setInvoiceOrder(null)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onView3D={handleView3D}
        onOpenCustomizer={() => setCustomizerOpen(true)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#171716] text-white text-xs font-medium rounded-lg shadow-lg flex items-center gap-2"
        >
          <Check className="w-3.5 h-3.5 text-[#A7C4B5]" />
          {toast}
        </div>
      )}
    </div>
  );
}
