import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { CATEGORIES, INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../data/defaults';
import type {
  CategoryItem,
  Order,
  OrderStatus,
  Product,
  StaffMember,
  StoreSettings,
  UserRole,
} from '../types/store';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  db,
  emailToKey,
  handleFirestoreError,
  isStaffUsernameEmail,
  OperationType,
} from './firebase';

function toIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function slugifyCategoryId(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return base || `cat-${Date.now()}`;
}

export function mapProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: String(data.name ?? ''),
    category: String(data.category ?? 'Decoración'),
    categoryId: typeof data.categoryId === 'string' ? data.categoryId : undefined,
    price: Number(data.price ?? 0),
    stock: Number(data.stock ?? 0),
    active: Boolean(data.active),
    description: String(data.description ?? ''),
    materials: String(data.materials ?? ''),
    dimensions: String(data.dimensions ?? ''),
    imageUrl: String(data.imageUrl ?? ''),
    imageFocus:
      data.imageFocus === 'top' || data.imageFocus === 'bottom'
        ? data.imageFocus
        : 'center',
    createdAt: toIso(data.createdAt),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
  };
}

export function mapCategory(id: string, data: Record<string, unknown>): CategoryItem {
  return {
    id,
    name: String(data.name ?? ''),
    order: Number(data.order ?? 0),
    active: Boolean(data.active),
    createdAt: data.createdAt ? toIso(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
  };
}

export function mapOrder(id: string, data: Record<string, unknown>): Order {
  return {
    id,
    orderNumber: String(data.orderNumber ?? ''),
    status: (data.status as OrderStatus) ?? 'Pendiente',
    customerName: String(data.customerName ?? ''),
    customerPhone: String(data.customerPhone ?? ''),
    department: String(data.department ?? ''),
    municipality: String(data.municipality ?? ''),
    address: String(data.address ?? ''),
    reference: String(data.reference ?? ''),
    carrierId: String(data.carrierId ?? 'pickup'),
    carrierName: String(data.carrierName ?? ''),
    shippingNote: String(data.shippingNote ?? ''),
    paymentMethod: 'Transferencia bancaria',
    bankName: String(data.bankName ?? ''),
    subtotal: Number(data.subtotal ?? 0),
    items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
    trackingNumber:
      typeof data.trackingNumber === 'string' ? data.trackingNumber : undefined,
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
  };
}

export function mapSettings(data: Record<string, unknown>): StoreSettings {
  const rawName = String(data.storeName ?? '').trim();
  const storeName =
    !rawName || rawName === 'Artesanías Lipita'
      ? INITIAL_SETTINGS.storeName
      : rawName;
  return {
    storeName,
    location: String(data.location ?? INITIAL_SETTINGS.location),
    schedule: String(data.schedule ?? INITIAL_SETTINGS.schedule),
    whatsapp: String(data.whatsapp ?? INITIAL_SETTINGS.whatsapp),
    developerName: String(data.developerName ?? INITIAL_SETTINGS.developerName),
    developerWhatsapp: String(
      data.developerWhatsapp ?? INITIAL_SETTINGS.developerWhatsapp
    ),
    transferNote: String(data.transferNote ?? INITIAL_SETTINGS.transferNote),
    carriers:
      Array.isArray(data.carriers) &&
      data.carriers.length > 0 &&
      !(data.carriers as StoreSettings['carriers']).some((c) => c.id === 'correos')
        ? (data.carriers as StoreSettings['carriers'])
        : INITIAL_SETTINGS.carriers,
    bankAccounts: Array.isArray(data.bankAccounts)
      ? (data.bankAccounts as StoreSettings['bankAccounts'])
      : INITIAL_SETTINGS.bankAccounts,
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
  };
}

export function mapStaff(id: string, data: Record<string, unknown>): StaffMember {
  return {
    id,
    email: String(data.email ?? ''),
    displayName: String(data.displayName ?? ''),
    role: data.role === 'owner' ? 'owner' : 'seller',
    active: Boolean(data.active),
    createdAt: data.createdAt ? toIso(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
  };
}

// --- Role lookup ---
export async function resolveUserRole(user: User | null): Promise<UserRole> {
  if (!user || !user.email) {
    return 'none';
  }
  const emailLower = user.email.toLowerCase();
  if (user.emailVerified && emailLower === BOOTSTRAPPED_OWNER_EMAIL.toLowerCase()) {
    return 'owner';
  }
  const isPasswordStaff =
    isStaffUsernameEmail(emailLower) &&
    user.providerData.some((provider) => provider.providerId === 'password');
  if (!user.emailVerified && !isPasswordStaff) {
    return 'none';
  }
  const roleKey = emailToKey(emailLower);
  const path = `staff_roles/${roleKey}`;
  try {
    const snap = await getDoc(doc(db, 'staff_roles', roleKey));
    if (!snap.exists()) return 'none';
    const data = snap.data() as Record<string, unknown>;
    if (data.active !== true || String(data.email).toLowerCase() !== emailLower) {
      return 'none';
    }
    return data.role === 'owner' ? 'owner' : 'seller';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// --- Public storefront reads ---
export async function fetchPublicCategories(): Promise<CategoryItem[]> {
  try {
    const q = query(
      collection(db, 'categories'),
      where('active', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCategory(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchPublicProducts(): Promise<Product[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('active', '==', true),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProduct(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchPublicSettings(): Promise<StoreSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return null;
    return mapSettings(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/public');
  }
}

// --- Public order submission ---
export async function createCustomerOrder(
  orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>
): Promise<Order> {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const orderId = `ord-${Date.now()}-${randomSuffix}`;
  const orderNumber = `AL-${randomSuffix}`;
  const path = `orders/${orderId}`;

  const payload = {
    orderNumber: orderNumber.slice(0, 32),
    status: 'Pendiente' as const,
    customerName: orderData.customerName.trim().slice(0, 120),
    customerPhone: orderData.customerPhone.trim().slice(0, 32),
    department: orderData.department.trim().slice(0, 60),
    municipality: orderData.municipality.trim().slice(0, 80),
    address: orderData.address.trim().slice(0, 300),
    reference: orderData.reference.trim().slice(0, 240),
    carrierId: orderData.carrierId.slice(0, 64),
    carrierName: orderData.carrierName.slice(0, 100),
    shippingNote: orderData.shippingNote.slice(0, 200),
    paymentMethod: 'Transferencia bancaria' as const,
    bankName: orderData.bankName.slice(0, 80),
    subtotal: Number(orderData.subtotal.toFixed(2)),
    items: orderData.items.slice(0, 30).map((item) => ({
      productId: item.productId,
      name: item.name.slice(0, 120),
      price: Number(item.price),
      quantity: Math.max(1, Math.round(item.quantity)),
    })),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
    return {
      ...orderData,
      id: orderId,
      orderNumber,
      status: 'Pendiente',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Staff reads & writes ---
export async function fetchAllProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProduct(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function saveProductDoc(
  product: Product,
  isNew: boolean,
  uid: string
): Promise<Product> {
  const path = `products/${product.id}`;
  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        name: product.name.trim().slice(0, 120),
        category: product.category.trim().slice(0, 60),
        price: Number(product.price),
        stock: Math.max(0, Math.round(product.stock)),
        active: Boolean(product.active),
        description: product.description.trim().slice(0, 1500),
        materials: product.materials.trim().slice(0, 240),
        dimensions: product.dimensions.trim().slice(0, 160),
        imageUrl: product.imageUrl.slice(0, 350000),
        imageFocus: product.imageFocus ?? 'center',
        createdAt: serverTimestamp(),
        createdBy: uid,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (product.categoryId) {
        payload.categoryId = product.categoryId;
      }
      await setDoc(doc(db, 'products', product.id), payload);
    } else {
      const payload: Record<string, unknown> = {
        name: product.name.trim().slice(0, 120),
        category: product.category.trim().slice(0, 60),
        price: Number(product.price),
        stock: Math.max(0, Math.round(product.stock)),
        active: Boolean(product.active),
        description: product.description.trim().slice(0, 1500),
        materials: product.materials.trim().slice(0, 240),
        dimensions: product.dimensions.trim().slice(0, 160),
        imageUrl: product.imageUrl.slice(0, 350000),
        imageFocus: product.imageFocus ?? 'center',
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (product.categoryId) {
        payload.categoryId = product.categoryId;
      }
      await updateDoc(doc(db, 'products', product.id), payload);
    }
    return {
      ...product,
      updatedAt: new Date().toISOString(),
      updatedBy: uid,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllOrders(): Promise<Order[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('paymentMethod', '==', 'Transferencia bancaria'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrder(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderDoc(
  orderId: string,
  patch: Partial<Pick<Order, 'status' | 'trackingNumber' | 'notes'>>,
  uid: string
): Promise<void> {
  const path = `orders/${orderId}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.trackingNumber !== undefined) {
    cleanPatch.trackingNumber = patch.trackingNumber.trim().slice(0, 80);
  }
  if (patch.notes !== undefined) {
    cleanPatch.notes = patch.notes.trim().slice(0, 400);
  }

  try {
    await updateDoc(doc(db, 'orders', orderId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderDoc(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Owner-only management ---
export async function fetchAllCategories(): Promise<CategoryItem[]> {
  try {
    const q = query(collection(db, 'categories'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCategory(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function saveCategoryDoc(
  category: CategoryItem,
  isNew: boolean
): Promise<CategoryItem> {
  const id = category.id || slugifyCategoryId(category.name);
  const path = `categories/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', id), {
        name: category.name.trim().slice(0, 60),
        order: Math.max(0, Math.round(category.order)),
        active: Boolean(category.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', id), {
        name: category.name.trim().slice(0, 60),
        order: Math.max(0, Math.round(category.order)),
        active: Boolean(category.active),
        updatedAt: serverTimestamp(),
      });
    }
    return { ...category, id, updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteCategoryDoc(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSettingsDoc(
  settings: StoreSettings,
  uid: string
): Promise<void> {
  const path = 'settings/public';
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      storeName: settings.storeName.trim().slice(0, 100),
      location: settings.location.trim().slice(0, 200),
      schedule: settings.schedule.trim().slice(0, 160),
      whatsapp: settings.whatsapp.trim().slice(0, 24),
      developerName: settings.developerName.trim().slice(0, 80),
      developerWhatsapp: settings.developerWhatsapp.trim().slice(0, 24),
      transferNote: settings.transferNote.trim().slice(0, 500),
      carriers: settings.carriers.slice(0, 15),
      bankAccounts: settings.bankAccounts.slice(0, 10),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStaffRoles(): Promise<StaffMember[]> {
  try {
    const q = query(collection(db, 'staff_roles'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapStaff(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staff_roles');
  }
}

export async function saveStaffRoleDoc(
  member: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  isNew: boolean,
  uid: string
): Promise<StaffMember> {
  const emailLower = member.email.trim().toLowerCase();
  const roleKey = emailToKey(emailLower);
  const path = `staff_roles/${roleKey}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'staff_roles', roleKey), {
        email: emailLower,
        displayName: member.displayName.trim().slice(0, 100),
        role: member.role,
        active: Boolean(member.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    } else {
      await updateDoc(doc(db, 'staff_roles', roleKey), {
        displayName: member.displayName.trim().slice(0, 100),
        role: member.role,
        active: Boolean(member.active),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }
    return {
      id: roleKey,
      email: emailLower,
      displayName: member.displayName.trim(),
      role: member.role,
      active: member.active,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteStaffRoleDoc(roleKey: string): Promise<void> {
  const path = `staff_roles/${roleKey}`;
  try {
    await deleteDoc(doc(db, 'staff_roles', roleKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialStoreData(uid: string): Promise<void> {
  const batch = writeBatch(db);

  // Settings
  batch.set(doc(db, 'settings', 'public'), {
    storeName: INITIAL_SETTINGS.storeName,
    location: INITIAL_SETTINGS.location,
    schedule: INITIAL_SETTINGS.schedule,
    whatsapp: INITIAL_SETTINGS.whatsapp,
    developerName: INITIAL_SETTINGS.developerName,
    developerWhatsapp: INITIAL_SETTINGS.developerWhatsapp,
    transferNote: INITIAL_SETTINGS.transferNote,
    carriers: INITIAL_SETTINGS.carriers,
    bankAccounts: INITIAL_SETTINGS.bankAccounts,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  // Categories
  CATEGORIES.forEach((name, idx) => {
    const id = slugifyCategoryId(name);
    batch.set(doc(db, 'categories', id), {
      name,
      order: idx,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // Initial 4 catalog pieces
  INITIAL_PRODUCTS.forEach((product) => {
    batch.set(doc(db, 'products', product.id), {
      name: product.name,
      category: product.category,
      categoryId: slugifyCategoryId(product.category),
      price: product.price,
      stock: product.stock,
      active: product.active,
      description: product.description,
      materials: product.materials,
      dimensions: product.dimensions,
      imageUrl: product.imageUrl,
      imageFocus: product.imageFocus ?? 'center',
      createdAt: serverTimestamp(),
      createdBy: uid,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}

export async function importProductsBatch(
  items: Product[],
  uid: string
): Promise<Product[]> {
  if (items.length === 0) return [];
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();

  items.forEach((product) => {
    batch.set(doc(db, 'products', product.id), {
      name: product.name.trim().slice(0, 120),
      category: product.category.trim().slice(0, 60),
      categoryId: slugifyCategoryId(product.category),
      price: Number(product.price),
      stock: Math.max(0, Math.round(product.stock)),
      active: Boolean(product.active),
      description: product.description.trim().slice(0, 1500),
      materials: product.materials.trim().slice(0, 240),
      dimensions: product.dimensions.trim().slice(0, 160),
      imageUrl: product.imageUrl.slice(0, 350000),
      imageFocus: product.imageFocus ?? 'center',
      createdAt: serverTimestamp(),
      createdBy: uid,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });

  try {
    await batch.commit();
    return items.map((product) => ({
      ...product,
      categoryId: slugifyCategoryId(product.category),
      createdAt: nowIso,
      createdBy: uid,
      updatedAt: nowIso,
      updatedBy: uid,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-import-products');
  }
}
