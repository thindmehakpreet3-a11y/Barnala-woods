import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase';
import type {
  CustomerProfile,
  DailySalesPoint,
  InventoryItem,
  LostCustomerLead,
  OrderRecord,
  PaymentStatus,
  PurchaseOrderLog,
  ShopBrandConfig,
  ShowroomAppointment,
} from '../types';

const SHOP_DOC = 'settings/shop';

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, max);
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `id-${Date.now()}`;
}

export async function fetchPublicShopSettings(): Promise<ShopBrandConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'shop'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      shopName: String(d.shopName ?? 'Kala & Timber'),
      tagline: String(d.tagline ?? ''),
      city: String(d.city ?? 'Bengaluru'),
      address: String(d.address ?? ''),
      phone: String(d.phone ?? ''),
      whatsappNumber: String(d.whatsappNumber ?? '919876543210'),
      gstin: String(d.gstin ?? ''),
      upiId: d.upiId ? String(d.upiId) : 'kalaandtimber@okhdfcbank',
      accentTheme: (d.accentTheme as ShopBrandConfig['accentTheme']) ?? 'forest',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, SHOP_DOC);
  }
}

export async function saveShopSettingsToCloud(brand: ShopBrandConfig): Promise<void> {
  try {
    const phoneDigits = brand.whatsappNumber.replace(/\D/g, '').slice(0, 16);
    await setDoc(doc(db, 'settings', 'shop'), {
      shopName: clampStr(brand.shopName, 100, 'Kala & Timber'),
      tagline: clampStr(brand.tagline, 240, 'Solid wood furniture.'),
      city: clampStr(brand.city, 80, 'Bengaluru'),
      address: clampStr(brand.address, 240, 'Showroom'),
      phone: clampStr(brand.phone, 30, '+91 80 4128 9400'),
      whatsappNumber: phoneDigits.length >= 10 ? phoneDigits : '919876543210',
      gstin: clampStr(brand.gstin, 20, '29AABCK4821M1Z5'),
      upiId: clampStr(brand.upiId, 100, ''),
      accentTheme: brand.accentTheme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHOP_DOC);
  }
}

export async function submitOrderToCloud(order: OrderRecord): Promise<void> {
  const safeId = sanitizeDocId(order.orderId);
  const path = `orders/${safeId}`;
  try {
    const uid = auth.currentUser?.uid;
    // Never allow client create to forge 'paid' status
    const initialStatus: PaymentStatus =
      order.paymentStatus === 'pending' ? 'pending' : 'awaiting-verification';
    const safeItems = order.items.slice(0, 20).map((it) => ({
      key: clampStr(it.key, 160),
      productId: clampStr(it.productId, 64),
      name: clampStr(it.name, 120),
      image: it.image ? clampStr(it.image, 260) : '',
      unitPriceInr: Math.max(0, Number(it.unitPriceInr) || 0),
      quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
      config: it.config,
      configSummary: clampStr(it.configSummary, 160),
      dimensionsText: clampStr(it.dimensionsText, 80),
    }));

    const payload: Record<string, unknown> = {
      orderId: safeId,
      placedAt: clampStr(order.placedAt, 40),
      isoDate: clampStr(order.isoDate, 20, new Date().toISOString().slice(0, 10)),
      customerName: clampStr(order.customerName, 100, 'Customer'),
      phone: clampStr(order.phone.replace(/\D/g, ''), 16, '9876543210'),
      address: clampStr(order.address, 320, 'Showroom'),
      pincode: /^[1-9][0-9]{5}$/.test(order.pincode) ? order.pincode : '560038',
      paymentMethod: order.paymentMethod,
      paymentStatus: initialStatus,
      advanceMode: order.advanceMode ?? 'full',
      paidAmount: Math.max(0, Number(order.paidAmount) || 0),
      balanceDue: Math.max(0, Number(order.balanceDue) || 0),
      subtotal: Math.max(0, Number(order.subtotal) || 0),
      discount: Math.max(0, Number(order.discount) || 0),
      gst: Math.max(0, Number(order.gst) || 0),
      total: Math.max(1, Number(order.total) || 1),
      items: safeItems,
      createdAt: serverTimestamp(),
    };
    if (order.upiRefNumber) {
      payload.upiRefNumber = clampStr(order.upiRefNumber, 32);
    }
    if (uid) {
      payload.customerUid = uid;
    }
    await setDoc(doc(db, 'orders', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderPaymentInCloud(
  orderId: string,
  status: PaymentStatus,
): Promise<void> {
  const safeId = sanitizeDocId(orderId);
  const path = `orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      paymentStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitAppointmentToCloud(apt: ShowroomAppointment): Promise<void> {
  const safeId = sanitizeDocId(apt.id);
  const path = `appointments/${safeId}`;
  try {
    await setDoc(doc(db, 'appointments', safeId), {
      id: safeId,
      name: clampStr(apt.name, 100, 'Visitor'),
      phone: clampStr(apt.phone, 20, '9876543210'),
      date: clampStr(apt.date, 30),
      slot: clampStr(apt.slot, 40),
      interest: clampStr(apt.interest, 120),
      notes: clampStr(apt.notes, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyOrdersFromCloud(): Promise<OrderRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  try {
    const q = query(
      collection(db, 'orders'),
      where('customerUid', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAdminSnapshot(): Promise<{
  orders: OrderRecord[];
  inventory: InventoryItem[];
  leads: LostCustomerLead[];
  customers: CustomerProfile[];
  appointments: ShowroomAppointment[];
  poLogs: PurchaseOrderLog[];
  dailySales: DailySalesPoint[];
}> {
  try {
    const [ordSnap, invSnap, leadSnap, custSnap, aptSnap, poSnap, salesSnap] =
      await Promise.all([
        getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'inventory'), limit(50))),
        getDocs(query(collection(db, 'leads'), limit(50))),
        getDocs(query(collection(db, 'customers'), limit(50))),
        getDocs(query(collection(db, 'appointments'), limit(50))),
        getDocs(query(collection(db, 'purchaseOrders'), limit(50))),
        getDocs(query(collection(db, 'dailySales'), limit(40))),
      ]);

    return {
      orders: ordSnap.docs.map((d) => d.data() as OrderRecord),
      inventory: invSnap.docs.map((d) => d.data() as InventoryItem),
      leads: leadSnap.docs.map((d) => d.data() as LostCustomerLead),
      customers: custSnap.docs.map((d) => d.data() as CustomerProfile),
      appointments: aptSnap.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id),
          name: String(raw.name),
          phone: String(raw.phone),
          date: String(raw.date),
          slot: String(raw.slot),
          interest: String(raw.interest),
          notes: String(raw.notes),
          createdAt: String(raw.date || ''),
        };
      }),
      poLogs: poSnap.docs.map((d) => {
        const raw = d.data();
        return {
          poNumber: String(raw.poNumber),
          productId: raw.productId as PurchaseOrderLog['productId'],
          productName: String(raw.productName),
          qty: Number(raw.qty),
          costTotal: Number(raw.costTotal),
          supplierName: String(raw.supplierName),
          createdAt: String(raw.createdAt?.toDate?.()?.toLocaleDateString?.('en-IN') ?? ''),
        };
      }),
      dailySales: salesSnap.docs
        .map((d) => d.data() as DailySalesPoint)
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'owner-dashboard');
  }
}

export async function saveInventoryItemToCloud(item: InventoryItem): Promise<void> {
  const safeId = sanitizeDocId(item.productId);
  try {
    await setDoc(doc(db, 'inventory', safeId), {
      ...item,
      productId: safeId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `inventory/${safeId}`);
  }
}

export async function saveLeadToCloud(lead: LostCustomerLead): Promise<void> {
  const safeId = sanitizeDocId(lead.id);
  try {
    await setDoc(doc(db, 'leads', safeId), {
      ...lead,
      id: safeId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `leads/${safeId}`);
  }
}

export async function saveCustomerToCloud(cust: CustomerProfile): Promise<void> {
  const safeId = sanitizeDocId(cust.id);
  try {
    await setDoc(doc(db, 'customers', safeId), {
      ...cust,
      id: safeId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `customers/${safeId}`);
  }
}

export async function savePurchaseOrderToCloud(po: PurchaseOrderLog): Promise<void> {
  const safeId = sanitizeDocId(po.poNumber);
  try {
    await setDoc(doc(db, 'purchaseOrders', safeId), {
      poNumber: safeId,
      productId: clampStr(po.productId, 64),
      productName: clampStr(po.productName, 120),
      qty: Math.max(1, Number(po.qty) || 1),
      costTotal: Math.max(0, Number(po.costTotal) || 0),
      supplierName: clampStr(po.supplierName, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `purchaseOrders/${safeId}`);
  }
}

export async function saveDailySalesPointToCloud(point: DailySalesPoint): Promise<void> {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(point.dateKey)) return;
  try {
    await setDoc(doc(db, 'dailySales', point.dateKey), {
      dateKey: point.dateKey,
      label: clampStr(point.label, 24),
      revenue: Math.max(0, Number(point.revenue) || 0),
      orders: Math.max(0, Number(point.orders) || 0),
      recovered: Math.max(0, Number(point.recovered) || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `dailySales/${point.dateKey}`);
  }
}

export async function seedOwnerStarterData(params: {
  brand: ShopBrandConfig;
  inventory: InventoryItem[];
  leads: LostCustomerLead[];
  customers: CustomerProfile[];
  dailySales: DailySalesPoint[];
}): Promise<void> {
  try {
    await saveShopSettingsToCloud(params.brand);
    const batch = writeBatch(db);
    // Bounded explicit owner-triggered seed (small batches to stay well within limits)
    params.leads.slice(0, 5).forEach((l) => {
      const id = sanitizeDocId(l.id);
      batch.set(doc(db, 'leads', id), { ...l, id, updatedAt: serverTimestamp() });
    });
    params.customers.slice(0, 5).forEach((c) => {
      const id = sanitizeDocId(c.id);
      batch.set(doc(db, 'customers', id), { ...c, id, updatedAt: serverTimestamp() });
    });
    params.inventory.slice(0, 16).forEach((inv) => {
      const id = sanitizeDocId(inv.productId);
      batch.set(doc(db, 'inventory', id), { ...inv, productId: id, updatedAt: serverTimestamp() });
    });
    params.dailySales.slice(-14).forEach((pt) => {
      batch.set(doc(db, 'dailySales', pt.dateKey), { ...pt, updatedAt: serverTimestamp() });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
