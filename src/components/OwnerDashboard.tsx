import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CustomerProfile,
  DailySalesPoint,
  FurnitureCategory,
  FurnitureId,
  InventoryItem,
  LostCustomerLead,
  OrderRecord,
  PaymentStatus,
  PurchaseOrderLog,
  RecoveryStatus,
  ShopBrandConfig,
} from '../types';
import {
  FURNITURE_CATALOG,
  buildWhatsAppUrl,
  formatInr,
} from '../data/catalog';
import { getPaymentMethodLabel, getPaymentStatusMeta } from '../utils/payment';

export type OwnerTab = 'bi' | 'inventory' | 'recovery' | 'retention';

interface OwnerDashboardProps {
  brand: ShopBrandConfig;
  orders: OrderRecord[];
  dailySales: DailySalesPoint[];
  inventory: InventoryItem[];
  lostLeads: LostCustomerLead[];
  customers: CustomerProfile[];
  poLogs: PurchaseOrderLog[];
  onAdjustStock: (productId: FurnitureId, delta: number) => void;
  onApproveReorder: (productId: FurnitureId) => void;
  onUpdateLeadStatus: (leadId: string, status: RecoveryStatus) => void;
  onAddLead: (lead: Omit<LostCustomerLead, 'id'>) => void;
  onToggleReminderSent: (customerId: string) => void;
  onAddCustomer: (customer: Omit<CustomerProfile, 'id'>) => void;
  onOpenCustomizer: () => void;
  onPrintInvoice: (order: OrderRecord) => void;
  onUpdatePaymentStatus: (orderId: string, status: PaymentStatus) => void;
}

const CHART_COLORS = ['#1F3A34', '#4A6E65', '#96774A', '#6D7278', '#A6A49C'];

export function OwnerDashboard({
  brand,
  orders,
  dailySales,
  inventory,
  lostLeads,
  customers,
  poLogs,
  onAdjustStock,
  onApproveReorder,
  onUpdateLeadStatus,
  onAddLead,
  onToggleReminderSent,
  onAddCustomer,
  onOpenCustomizer,
  onPrintInvoice,
  onUpdatePaymentStatus,
}: OwnerDashboardProps) {
  const [activeTab, setActiveTab] = useState<OwnerTab>('bi');
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [productChartMode, setProductChartMode] = useState<'units' | 'revenue'>('units');

  // Stock filters
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'healthy'>('all');
  const [stockSearch, setStockSearch] = useState('');

  // Recovery filters & new lead form
  const [recoveryFilter, setRecoveryFilter] = useState<'all' | RecoveryStatus>('all');
  const [copiedLeadId, setCopiedLeadId] = useState<string | null>(null);
  const [showAddLead, setShowAddLead] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadCity, setNewLeadCity] = useState('');
  const [newLeadProdId, setNewLeadProdId] = useState<FurnitureId>('deccan-sofa');

  // Retention new customer form
  const [showAddCust, setShowAddCust] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustCity, setNewCustCity] = useState('');
  const [newCustCat, setNewCustCat] = useState<Exclude<FurnitureCategory, 'All'>>('Living');

  // --- Daily Business Intelligence Computations ---
  const slicedSales = useMemo(() => dailySales.slice(-rangeDays), [dailySales, rangeDays]);

  const totalRangeRevenue = useMemo(
    () => slicedSales.reduce((sum, p) => sum + p.revenue, 0),
    [slicedSales],
  );
  const totalRangeOrders = useMemo(
    () => slicedSales.reduce((sum, p) => sum + p.orders, 0),
    [slicedSales],
  );
  const todayPoint = dailySales[dailySales.length - 1];
  const yesterdayPoint = dailySales[dailySales.length - 2];
  const dailyDeltaPct = useMemo(() => {
    if (!todayPoint || !yesterdayPoint || yesterdayPoint.revenue === 0) return 0;
    return Math.round(((todayPoint.revenue - yesterdayPoint.revenue) / yesterdayPoint.revenue) * 100);
  }, [todayPoint, yesterdayPoint]);

  // Most Sold Products computed from baseline + live placed orders
  const productSalesRanking = useMemo(() => {
    const counts = new Map<string, number>();
    FURNITURE_CATALOG.forEach((p) => counts.set(p.id, p.baseUnitsSold));
    orders.forEach((ord) => {
      ord.items.forEach((it) => {
        counts.set(it.productId, (counts.get(it.productId) ?? 0) + it.quantity);
      });
    });
    return FURNITURE_CATALOG.map((p) => {
      const units = counts.get(p.id) ?? 0;
      return {
        id: p.id,
        shortName: p.name.split(' ').slice(0, 2).join(' '),
        fullName: p.name,
        category: p.category,
        units,
        revenue: units * p.basePriceInr,
      };
    }).sort((a, b) =>
      productChartMode === 'units' ? b.units - a.units : b.revenue - a.revenue,
    );
  }, [orders, productChartMode]);

  const topSoldProduct = productSalesRanking[0];
  const peakDay = useMemo(() => {
    return slicedSales.reduce(
      (best, curr) => (curr.revenue > best.revenue ? curr : best),
      slicedSales[0] ?? { label: 'Today', revenue: 0, orders: 0, recovered: 0, dateKey: '' },
    );
  }, [slicedSales]);

  // Category Revenue Breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    productSalesRanking.forEach((p) => {
      map.set(p.category, (map.get(p.category) ?? 0) + p.revenue);
    });
    return Array.from(map.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [productSalesRanking]);

  // Stock KPIs
  const lowStockItems = useMemo(
    () => inventory.filter((i) => i.stockQty <= i.reorderPoint),
    [inventory],
  );
  const incomingUnits = useMemo(
    () => inventory.reduce((s, i) => s + i.incomingQty, 0),
    [inventory],
  );
  const estimatedReorderCost = useMemo(
    () =>
      lowStockItems
        .filter((i) => i.incomingQty === 0)
        .reduce((s, i) => s + i.reorderQty * i.unitCostInr, 0),
    [lowStockItems],
  );

  const filteredInventory = useMemo(() => {
    return inventory.filter((inv) => {
      const prod = FURNITURE_CATALOG.find((p) => p.id === inv.productId);
      if (!prod) return false;
      const matchesSearch =
        !stockSearch.trim() ||
        prod.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
        inv.sku.toLowerCase().includes(stockSearch.toLowerCase()) ||
        inv.supplierName.toLowerCase().includes(stockSearch.toLowerCase());
      const isLow = inv.stockQty <= inv.reorderPoint;
      if (stockFilter === 'low' && !isLow) return false;
      if (stockFilter === 'healthy' && isLow) return false;
      return matchesSearch;
    });
  }, [inventory, stockFilter, stockSearch]);

  // Lost Customer Recovery KPIs
  const pendingLostValue = useMemo(
    () =>
      lostLeads
        .filter((l) => l.status !== 'recovered')
        .reduce((s, l) => s + l.estimatedValue, 0),
    [lostLeads],
  );
  const recoveredValue = useMemo(
    () =>
      lostLeads
        .filter((l) => l.status === 'recovered')
        .reduce((s, l) => s + l.estimatedValue, 0),
    [lostLeads],
  );
  const recoveryRate = useMemo(() => {
    if (lostLeads.length === 0) return 0;
    const count = lostLeads.filter((l) => l.status === 'recovered').length;
    return Math.round((count / lostLeads.length) * 100);
  }, [lostLeads]);

  const filteredLeads = useMemo(() => {
    if (recoveryFilter === 'all') return lostLeads;
    return lostLeads.filter((l) => l.status === recoveryFilter);
  }, [lostLeads, recoveryFilter]);

  // Retention KPIs
  const repeatCustomers = useMemo(
    () => customers.filter((c) => c.ordersCount >= 2).length,
    [customers],
  );
  const remindersPending = useMemo(
    () => customers.filter((c) => !c.reminderSent).length,
    [customers],
  );
  const totalCustomerLtv = useMemo(
    () => customers.reduce((s, c) => s + c.lifetimeSpend, 0),
    [customers],
  );

  const buildRecoveryMsg = (lead: LostCustomerLead) =>
    [
      `Namaste ${lead.customerName},`,
      `This is ${brand.shopName} (${brand.city}). We noticed you were exploring the ${lead.productName} (${formatInr(lead.estimatedValue)}).`,
      `As a special showroom gesture, use code COMEBACK10 for 10% savings + complimentary white-glove assembly on your order this week.`,
      `Reply here if you would like a quick 3D finish preview or showroom slot.`,
    ].join('\n');

  const buildCareMsg = (cust: CustomerProfile) =>
    [
      `Namaste ${cust.name},`,
      `Thank you for being a valued ${cust.tier} member at ${brand.shopName}!`,
      `Your complimentary solid-wood oil care check-in is due around ${cust.nextCareDue}.`,
      `You also have ${cust.loyaltyPoints} loyalty points ready to redeem on your next ${cust.favoriteCategory} piece.`,
    ].join('\n');

  const handleCopyRecovery = (lead: LostCustomerLead) => {
    navigator.clipboard?.writeText(buildRecoveryMsg(lead)).catch(() => {});
    setCopiedLeadId(lead.id);
    window.setTimeout(() => setCopiedLeadId(null), 1600);
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = FURNITURE_CATALOG.find((p) => p.id === newLeadProdId);
    if (!newLeadName.trim() || !prod) return;
    onAddLead({
      customerName: newLeadName.trim(),
      phone: newLeadPhone.replace(/\D/g, '') || brand.whatsappNumber,
      city: newLeadCity.trim() || brand.city,
      productId: prod.id,
      productName: prod.name,
      estimatedValue: prod.basePriceInr,
      daysIdle: 1,
      dropStage: 'Showroom Visit Pending',
      status: 'needs-followup',
      lastNote: 'Logged manually by showroom owner for follow-up.',
    });
    setNewLeadName('');
    setNewLeadPhone('');
    setNewLeadCity('');
    setShowAddLead(false);
  };

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    onAddCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.replace(/\D/g, '') || brand.whatsappNumber,
      city: newCustCity.trim() || brand.city,
      ordersCount: 1,
      lifetimeSpend: 48500,
      loyaltyPoints: 485,
      tier: 'Bronze',
      lastPurchaseDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      nextCareDue: '90 days',
      favoriteCategory: newCustCat,
      reminderSent: false,
    });
    setNewCustName('');
    setNewCustPhone('');
    setNewCustCity('');
    setShowAddCust(false);
  };

  const TABS: Array<{ id: OwnerTab; label: string; icon: React.ReactNode }> = [
    { id: 'bi', label: 'Daily BI & Sales', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'inventory', label: `Stock & Reorder (${lowStockItems.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'recovery', label: 'Lost Recovery', icon: <RefreshCw className="w-4 h-4" /> },
    { id: 'retention', label: 'Customer Retention', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <section className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-14">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <p className="text-xs text-[#5A5955] mb-1.5">
            {brand.shopName} · Owner Command Center
          </p>
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
            Sales, Stock &amp; Customer Insights
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenCustomizer}
          className="px-4 py-2 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-md flex items-center gap-2 whitespace-nowrap cursor-pointer self-start md:self-auto"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Edit Shop Details
        </button>
      </div>

      {/* Owner Sub-Navigation Tabs */}
      <div className="flex items-center gap-1.5 py-4 overflow-x-auto border-b border-black/8">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-md text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[#ECECE7] text-[#3F3E3A] hover:bg-[#E2E2DC]'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DAILY BUSINESS INTELLIGENCE & GRAPHS */}
      {activeTab === 'bi' && (
        <div className="space-y-8 pt-6">
          {/* Clean 4-Column KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Today&apos;s Revenue</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {formatInr(todayPoint?.revenue ?? 0)}
              </div>
              <div
                className={`text-xs mt-1 tabular-nums ${
                  dailyDeltaPct >= 0 ? 'text-[#1F6F4A]' : 'text-[#B42318]'
                }`}
              >
                {dailyDeltaPct >= 0 ? '+' : ''}
                {dailyDeltaPct}% vs yesterday · {todayPoint?.orders ?? 0} orders
              </div>
            </div>

            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">{rangeDays}-Day Total Revenue</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {formatInr(totalRangeRevenue)}
              </div>
              <div className="text-xs text-[#5A5955] mt-1 tabular-nums">
                {totalRangeOrders} orders · Avg {formatInr(totalRangeOrders ? totalRangeRevenue / totalRangeOrders : 0)}
              </div>
            </div>

            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Most Sold Product</div>
              <div className="text-lg font-semibold text-[#171716] truncate mt-1.5">
                {topSoldProduct?.fullName}
              </div>
              <div className="text-xs text-[#5A5955] mt-1 tabular-nums">
                {topSoldProduct?.units} units · {formatInr(topSoldProduct?.revenue ?? 0)}
              </div>
            </div>

            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Action Needed Today</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {lowStockItems.length} Low · {lostLeads.filter((l) => l.status === 'needs-followup').length} Leads
              </div>
              <div className="text-xs text-[#5A5955] mt-1 tabular-nums">
                {formatInr(pendingLostValue)} recoverable sales
              </div>
            </div>
          </div>

          {/* Daily Sales Revenue Graph */}
          <div className="bg-white border border-black/10 rounded-lg p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-[#171716]">Daily Sales Performance</h2>
                <p className="text-xs text-[#5A5955] mt-0.5">
                  Daily revenue in INR including recovered abandoned carts and live storefront orders.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#F5F5F2] rounded-md self-start sm:self-auto">
                {([7, 14, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setRangeDays(d)}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer tabular-nums ${
                      rangeDays === d ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                    }`}
                  >
                    {d} Days
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={slicedSales} margin={{ top: 8, right: 16, left: 6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1F3A34" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#1F3A34" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,23,22,0.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#5A5955' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#5A5955' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(val: unknown, name: unknown) => [
                      formatInr(Number(val)),
                      name === 'revenue' ? 'Revenue' : 'Recovered',
                    ]}
                    contentStyle={{
                      backgroundColor: '#171716',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#F5F5F2',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#1F3A34"
                    strokeWidth={2}
                    fill="url(#revGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="recovered"
                    stroke="#96774A"
                    strokeWidth={1.6}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Two-Column Analytics Row: Most Sold Products + Daily BI Briefing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Most Sold Products Horizontal Bar Chart */}
            <div className="lg:col-span-7 bg-white border border-black/10 rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-[#171716]">Most Sold Furniture Products</h2>
                  <p className="text-xs text-[#5A5955] mt-0.5">Top 8 best-selling pieces ranked live.</p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F5F5F2] rounded-md self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setProductChartMode('units')}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                      productChartMode === 'units' ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                    }`}
                  >
                    By Units
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductChartMode('revenue')}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                      productChartMode === 'revenue' ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                    }`}
                  >
                    By Revenue
                  </button>
                </div>
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productSalesRanking.slice(0, 8)}
                    layout="vertical"
                    margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,23,22,0.08)" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#5A5955' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) =>
                        productChartMode === 'revenue' ? `₹${Math.round(v / 100000)}L` : `${v}`
                      }
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={118}
                      tick={{ fontSize: 11, fill: '#171716' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: unknown) =>
                        productChartMode === 'revenue'
                          ? formatInr(Number(val))
                          : `${val} units sold`
                      }
                      contentStyle={{
                        backgroundColor: '#171716',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#F5F5F2',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey={productChartMode}
                      radius={[0, 4, 4, 0]}
                      barSize={20}
                    >
                      {productSalesRanking.slice(0, 8).map((_, idx) => (
                        <Cell key={idx} fill={idx === 0 ? '#1F3A34' : idx < 3 ? '#4A6E65' : '#8F9691'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Business Intelligence Assistant Summary */}
            <div className="lg:col-span-5 bg-white border border-black/10 rounded-lg p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
                  <h2 className="text-base font-semibold text-[#171716]">Daily Business Assistant</h2>
                </div>
                <p className="text-xs text-[#5A5955] mb-4">
                  Live operational summary calculated from today&apos;s orders, stock levels, and customer follow-ups.
                </p>

                <div className="divide-y divide-black/8 text-xs">
                  <div className="py-3">
                    <span className="font-semibold text-[#171716]">Top Performer:</span>{' '}
                    <span className="text-[#4E4D49]">
                      {topSoldProduct?.fullName} leads with {topSoldProduct?.units} units sold (
                      {formatInr(topSoldProduct?.revenue ?? 0)} lifetime).
                    </span>
                  </div>
                  <div className="py-3">
                    <span className="font-semibold text-[#171716]">Peak Day ({rangeDays}d):</span>{' '}
                    <span className="text-[#4E4D49]">
                      {peakDay.label} generated {formatInr(peakDay.revenue)} across {peakDay.orders} confirmed orders.
                    </span>
                  </div>
                  <div className="py-3">
                    <span className="font-semibold text-[#171716]">Stock Alert:</span>{' '}
                    <span className="text-[#4E4D49]">
                      {lowStockItems.length} of {inventory.length} furniture SKUs are at or below reorder threshold.
                      Estimated PO value: {formatInr(estimatedReorderCost)}.
                    </span>
                  </div>
                  <div className="py-3">
                    <span className="font-semibold text-[#171716]">Recovery Opportunity:</span>{' '}
                    <span className="text-[#4E4D49]">
                      {lostLeads.filter((l) => l.status === 'needs-followup').length} shoppers paused before checkout worth{' '}
                      {formatInr(pendingLostValue)}.
                    </span>
                  </div>
                  <div className="py-3">
                    <span className="font-semibold text-[#171716]">Retention Check-In:</span>{' '}
                    <span className="text-[#4E4D49]">
                      {remindersPending} repeat buyers are due for solid-wood care reminders and loyalty rewards.
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="flex-1 py-2 px-3 bg-[var(--accent)] text-white text-xs font-medium rounded-md cursor-pointer whitespace-nowrap"
                >
                  Review Low Stock
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('recovery')}
                  className="flex-1 py-2 px-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-md cursor-pointer whitespace-nowrap"
                >
                  Recover Leads
                </button>
              </div>
            </div>
          </div>

          {/* Category Revenue & Recent Orders */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-black/10 rounded-lg p-6">
              <h2 className="text-base font-semibold text-[#171716] mb-1">Revenue by Category</h2>
              <p className="text-xs text-[#5A5955] mb-4">Cumulative catalog revenue share.</p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdown} margin={{ top: 4, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(23,23,22,0.08)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A5955' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#5A5955' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                    />
                    <Tooltip
                      formatter={(val: unknown) => formatInr(Number(val))}
                      contentStyle={{ backgroundColor: '#171716', border: 'none', borderRadius: '8px', color: '#F5F5F2', fontSize: '12px' }}
                    />
                    <Bar dataKey="revenue" radius={[4, 4, 0, 0]} barSize={36}>
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-black/10 rounded-lg p-6">
              <h2 className="text-base font-semibold text-[#171716] mb-1">Recent Store Orders</h2>
              <p className="text-xs text-[#5A5955] mb-4">Live orders placed through your storefront checkout.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-black/10 text-[#5A5955] text-left">
                      <th className="py-2 pr-3 font-medium">Order</th>
                      <th className="py-2 px-2 font-medium">Customer</th>
                      <th className="py-2 px-2 font-medium">Payment</th>
                      <th className="py-2 px-2 font-medium text-right">Amount</th>
                      <th className="py-2 pl-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6">
                    {orders.slice(0, 8).map((ord) => {
                      const statusMeta = getPaymentStatusMeta(ord.paymentStatus);
                      const isPaid = ord.paymentStatus === 'paid';
                      return (
                        <tr key={ord.orderId} className="hover:bg-[#F7F7F4]">
                          <td className="py-2.5 pr-3">
                            <div className="font-mono-spec font-medium text-[#171716]">#{ord.orderId}</div>
                            <div className="text-[10px] text-[#787670] whitespace-nowrap">{ord.placedAt}</div>
                          </td>
                          <td className="py-2.5 px-2 text-[#171716]">{ord.customerName}</td>
                          <td className="py-2.5 px-2">
                            <div className="text-[#171716] whitespace-nowrap">
                              {getPaymentMethodLabel(ord.paymentMethod).replace(' (UPI)', '')}
                            </div>
                            <div className={`text-[10px] font-medium ${statusMeta.colorClass}`}>
                              {statusMeta.label}
                              {ord.upiRefNumber && (
                                <span className="font-mono-spec text-[#787670] ml-1">
                                  ·{ord.upiRefNumber.slice(-4)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-right font-semibold text-[#171716] tabular-nums whitespace-nowrap">
                            <div>{formatInr(ord.total)}</div>
                            {ord.advanceMode === 'token' && (ord.balanceDue ?? 0) > 0 && (
                              <div className="text-[10px] font-normal text-[#787670]">
                                Token {formatInr(ord.paidAmount ?? 0)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {!isPaid && (
                                <button
                                  type="button"
                                  onClick={() => onUpdatePaymentStatus(ord.orderId, 'paid')}
                                  className="px-2 py-1 text-[10px] font-medium bg-[var(--accent)] text-white rounded cursor-pointer hover:bg-[var(--accent-hover)]"
                                >
                                  Mark Paid
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onPrintInvoice(ord)}
                                className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                              >
                                PDF
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUTOMATIC STOCK & REORDER ASSISTANT */}
      {activeTab === 'inventory' && (
        <div className="space-y-6 pt-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Tracked SKUs</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {inventory.length}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">All furniture categories</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Low Stock Alerts</div>
              <div className="text-2xl font-semibold text-[#B42318] tabular-nums mt-1">
                {lowStockItems.length}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">At or below reorder point</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Incoming Stock</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {incomingUnits} units
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Open supplier orders</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Pending PO Budget</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {formatInr(estimatedReorderCost)}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Recommended restock cost</div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#787670]" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search SKU, product, supplier..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-black/12 rounded-md focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#ECECE7] rounded-md self-start sm:self-auto">
              {[
                { id: 'all', label: 'All SKUs' },
                { id: 'low', label: `Low Stock (${lowStockItems.length})` },
                { id: 'healthy', label: 'Healthy' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStockFilter(f.id as 'all' | 'low' | 'healthy')}
                  className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                    stockFilter === f.id ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Inventory Table */}
          <div className="bg-white border border-black/10 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F7F4] border-b border-black/10 text-[#5A5955] text-left">
                  <tr>
                    <th className="py-3 px-4 font-medium">SKU / Product</th>
                    <th className="py-3 px-3 font-medium">Supplier</th>
                    <th className="py-3 px-3 font-medium text-right">Stock</th>
                    <th className="py-3 px-3 font-medium text-right">Min</th>
                    <th className="py-3 px-3 font-medium text-right">Days Left</th>
                    <th className="py-3 px-3 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Reorder Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/6">
                  {filteredInventory.map((inv) => {
                    const prod = FURNITURE_CATALOG.find((p) => p.id === inv.productId);
                    if (!prod) return null;
                    const isLow = inv.stockQty <= inv.reorderPoint;
                    const daysLeft = Math.max(0, Math.round(inv.stockQty / inv.avgDailySales));
                    const poMsg = `Purchase Order Request — ${brand.shopName}\nSKU: ${inv.sku} (${prod.name})\nOrder Qty: ${inv.reorderQty} units\nUnit Cost: ${formatInr(inv.unitCostInr)}\nEstimated Total: ${formatInr(inv.reorderQty * inv.unitCostInr)}`;

                    return (
                      <tr key={inv.sku} className="hover:bg-[#F8F8F5]">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#171716]">{prod.name}</div>
                          <div className="text-[11px] font-mono-spec text-[#787670]">{inv.sku}</div>
                        </td>
                        <td className="py-3 px-3 text-[#4E4D49]">{inv.supplierName}</td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onAdjustStock(inv.productId, -1)}
                              className="w-6 h-6 rounded border border-black/12 bg-[#F5F5F2] hover:bg-[#E5E5DF] cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-6 text-center font-semibold tabular-nums text-[#171716]">
                              {inv.stockQty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(inv.productId, 1)}
                              className="w-6 h-6 rounded border border-black/12 bg-[#F5F5F2] hover:bg-[#E5E5DF] cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-[#5A5955]">{inv.reorderPoint}</td>
                        <td className="py-3 px-3 text-right tabular-nums text-[#171716]">{daysLeft}d</td>
                        <td className="py-3 px-3">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 text-[#B42318] font-medium">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Reorder ({inv.reorderQty})
                            </span>
                          ) : (
                            <span className="text-[#1F6F4A] font-medium">Healthy</span>
                          )}
                          {inv.incomingQty > 0 && (
                            <div className="text-[10px] text-[#5A5955] tabular-nums">
                              +{inv.incomingQty} incoming
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onApproveReorder(inv.productId)}
                              className={`px-2.5 py-1.5 text-[11px] font-medium rounded cursor-pointer ${
                                isLow
                                  ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
                                  : 'bg-[#ECECE7] text-[#171716] hover:bg-[#E1E1DB]'
                              }`}
                            >
                              Approve PO
                            </button>
                            <a
                              href={buildWhatsAppUrl(inv.supplierPhone, poMsg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Send PO via WhatsApp"
                              className="p-1.5 bg-[#ECECE7] hover:bg-[#E1E1DB] rounded text-[#171716]"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {poLogs.length > 0 && (
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-[#171716] mb-3">Approved Purchase Orders</h3>
              <div className="divide-y divide-black/6 text-xs">
                {poLogs.map((po) => (
                  <div key={po.poNumber} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-spec font-medium text-[#171716] mr-2">{po.poNumber}</span>
                      <span className="text-[#4E4D49]">
                        {po.qty}× {po.productName} · {po.supplierName}
                      </span>
                    </div>
                    <div className="tabular-nums font-semibold text-[#171716]">
                      {formatInr(po.costTotal)} · <span className="font-normal text-[#5A5955]">{po.createdAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LOST CUSTOMER RECOVERY SYSTEM */}
      {activeTab === 'recovery' && (
        <div className="space-y-6 pt-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Pending Lost Value</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {formatInr(pendingLostValue)}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Unconverted carts &amp; quotes</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Recovered Revenue</div>
              <div className="text-2xl font-semibold text-[#1F6F4A] tabular-nums mt-1">
                {formatInr(recoveredValue)}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Won back via follow-up</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Recovery Rate</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {recoveryRate}%
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Across {lostLeads.length} tracked leads</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5 flex flex-col justify-center">
              <button
                type="button"
                onClick={() => setShowAddLead((v) => !v)}
                className="w-full py-2.5 px-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Lost Lead
              </button>
            </div>
          </div>

          {showAddLead && (
            <form onSubmit={handleCreateLead} className="bg-white border border-black/10 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium mb-1">Customer Name</label>
                <input
                  required
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  placeholder="Karan Patel"
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Phone (91...)</label>
                <input
                  value={newLeadPhone}
                  onChange={(e) => setNewLeadPhone(e.target.value)}
                  placeholder="919820112233"
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">City</label>
                <input
                  value={newLeadCity}
                  onChange={(e) => setNewLeadCity(e.target.value)}
                  placeholder={brand.city}
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Interested Piece</label>
                <select
                  value={newLeadProdId}
                  onChange={(e) => setNewLeadProdId(e.target.value as FurnitureId)}
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded"
                >
                  {FURNITURE_CATALOG.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="py-2 px-4 bg-[var(--accent)] text-white text-xs font-medium rounded cursor-pointer"
              >
                Save Lead
              </button>
            </form>
          )}

          {/* Filter tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#ECECE7] rounded-md w-fit">
            {[
              { id: 'all', label: 'All Leads' },
              { id: 'needs-followup', label: 'Needs Follow-Up' },
              { id: 'contacted', label: 'Contacted' },
              { id: 'recovered', label: 'Recovered' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRecoveryFilter(f.id as 'all' | RecoveryStatus)}
                className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                  recoveryFilter === f.id ? 'bg-white text-[#171716] shadow-xs' : 'text-[#5A5955]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredLeads.map((lead) => (
              <div
                key={lead.id}
                className="bg-white border border-black/10 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#171716]">{lead.customerName}</span>
                    <span className="text-xs text-[#5A5955]">
                      {lead.city} · {lead.dropStage} · {lead.daysIdle}d idle
                    </span>
                  </div>
                  <div className="text-xs text-[#171716] font-medium tabular-nums">
                    {lead.productName} · {formatInr(lead.estimatedValue)}
                  </div>
                  <p className="text-xs text-[#5A5955]">{lead.lastNote}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={buildWhatsAppUrl(lead.phone, buildRecoveryMsg(lead))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-md flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Send Recovery Offer
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyRecovery(lead)}
                    className="px-3 py-2 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedLeadId === lead.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLeadId === lead.id ? 'Copied' : 'Copy'}
                  </button>
                  <select
                    value={lead.status}
                    onChange={(e) => onUpdateLeadStatus(lead.id, e.target.value as RecoveryStatus)}
                    aria-label={`Recovery status for ${lead.customerName}`}
                    className="px-2.5 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded-md cursor-pointer"
                  >
                    <option value="needs-followup">Needs Follow-Up</option>
                    <option value="contacted">Contacted</option>
                    <option value="recovered">Recovered</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMER RETENTION SYSTEM */}
      {activeTab === 'retention' && (
        <div className="space-y-6 pt-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Tracked Customers</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {customers.length}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">{repeatCustomers} repeat buyers</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Total Lifetime Spend</div>
              <div className="text-2xl font-semibold text-[#171716] tabular-nums mt-1">
                {formatInr(totalCustomerLtv)}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Across CRM accounts</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5">
              <div className="text-xs text-[#5A5955]">Care Reminders Due</div>
              <div className="text-2xl font-semibold text-[#96774A] tabular-nums mt-1">
                {remindersPending}
              </div>
              <div className="text-xs text-[#5A5955] mt-1">Wood oil &amp; warranty check-ins</div>
            </div>
            <div className="bg-white border border-black/10 rounded-lg p-5 flex flex-col justify-center">
              <button
                type="button"
                onClick={() => setShowAddCust((v) => !v)}
                className="w-full py-2.5 px-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Customer
              </button>
            </div>
          </div>

          {showAddCust && (
            <form onSubmit={handleCreateCustomer} className="bg-white border border-black/10 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium mb-1">Full Name</label>
                <input
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Shreya Joshi"
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Phone (91...)</label>
                <input
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="919820445566"
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">City</label>
                <input
                  value={newCustCity}
                  onChange={(e) => setNewCustCity(e.target.value)}
                  placeholder={brand.city}
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Preferred Category</label>
                <select
                  value={newCustCat}
                  onChange={(e) => setNewCustCat(e.target.value as Exclude<FurnitureCategory, 'All'>)}
                  className="w-full px-3 py-2 text-xs bg-[#F5F5F2] border border-black/12 rounded"
                >
                  <option value="Living">Living</option>
                  <option value="Dining">Dining</option>
                  <option value="Bedroom">Bedroom</option>
                  <option value="Storage">Storage</option>
                  <option value="Office">Office</option>
                </select>
              </div>
              <button
                type="submit"
                className="py-2 px-4 bg-[var(--accent)] text-white text-xs font-medium rounded cursor-pointer"
              >
                Save Customer
              </button>
            </form>
          )}

          <div className="bg-white border border-black/10 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F7F4] border-b border-black/10 text-[#5A5955] text-left">
                  <tr>
                    <th className="py-3 px-4 font-medium">Customer</th>
                    <th className="py-3 px-3 font-medium">Tier</th>
                    <th className="py-3 px-3 font-medium text-right">Orders</th>
                    <th className="py-3 px-3 font-medium text-right">Lifetime Spend</th>
                    <th className="py-3 px-3 font-medium text-right">Points</th>
                    <th className="py-3 px-3 font-medium">Next Care Due</th>
                    <th className="py-3 px-4 font-medium text-right">Follow-Up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/6">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F8F8F5]">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#171716]">{c.name}</div>
                        <div className="text-[11px] text-[#5A5955]">
                          {c.city} · Likes {c.favoriteCategory}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-[#171716]">{c.tier}</td>
                      <td className="py-3 px-3 text-right tabular-nums text-[#171716]">{c.ordersCount}</td>
                      <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#171716]">
                        {formatInr(c.lifetimeSpend)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-[#5A5955]">
                        {c.loyaltyPoints}
                      </td>
                      <td className="py-3 px-3 text-[#4E4D49] whitespace-nowrap">{c.nextCareDue}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={buildWhatsAppUrl(c.phone, buildCareMsg(c))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 bg-[var(--accent)] text-white text-[11px] font-medium rounded inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                            Send Care Note
                          </a>
                          <button
                            type="button"
                            onClick={() => onToggleReminderSent(c.id)}
                            className={`px-2.5 py-1.5 text-[11px] font-medium rounded cursor-pointer inline-flex items-center gap-1 ${
                              c.reminderSent
                                ? 'bg-[#E6ECEA] text-[#1F3A34]'
                                : 'bg-[#ECECE7] text-[#4E4D49]'
                            }`}
                          >
                            <UserCheck className="w-3 h-3" />
                            {c.reminderSent ? 'Sent' : 'Mark'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
