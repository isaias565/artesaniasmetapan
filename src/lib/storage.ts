import { INITIAL_ORDERS, INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../data/defaults';
import type { CartItem, Order, Product, StoreSettings } from '../types/store';

const KEYS = {
  products: 'artesanias_lipita_products_v1',
  orders: 'artesanias_lipita_orders_v1',
  settings: 'artesanias_lipita_settings_v1',
  cart: 'artesanias_lipita_cart_v1',
  pendingOrder: 'artesanias_lipita_pending_wa_order_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'El almacenamiento local del navegador está lleno. Intenta eliminar productos antiguos o usar imágenes más ligeras.',
    };
  }
}

export function loadProducts(): Product[] {
  return readJson<Product[]>(KEYS.products, INITIAL_PRODUCTS);
}

export function saveProducts(products: Product[]) {
  return writeJson(KEYS.products, products);
}

export function loadOrders(): Order[] {
  return readJson<Order[]>(KEYS.orders, INITIAL_ORDERS);
}

export function saveOrders(orders: Order[]) {
  return writeJson(KEYS.orders, orders);
}

export function loadSettings(): StoreSettings {
  const saved = readJson<Partial<StoreSettings>>(KEYS.settings, {});
  return {
    ...INITIAL_SETTINGS,
    ...saved,
    carriers: Array.isArray(saved.carriers) && saved.carriers.length > 0 ? saved.carriers : INITIAL_SETTINGS.carriers,
    bankAccounts:
      Array.isArray(saved.bankAccounts) && saved.bankAccounts.length > 0
        ? saved.bankAccounts
        : INITIAL_SETTINGS.bankAccounts,
  };
}

export function saveSettings(settings: StoreSettings) {
  return writeJson(KEYS.settings, settings);
}

export function loadCart(): CartItem[] {
  return readJson<CartItem[]>(KEYS.cart, []);
}

export function saveCart(cart: CartItem[]) {
  return writeJson(KEYS.cart, cart);
}

export function loadPendingWhatsappOrder(): Order | null {
  return readJson<Order | null>(KEYS.pendingOrder, null);
}

export function savePendingWhatsappOrder(order: Order | null) {
  try {
    if (!order) {
      window.localStorage.removeItem(KEYS.pendingOrder);
    } else {
      window.localStorage.setItem(KEYS.pendingOrder, JSON.stringify(order));
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}
