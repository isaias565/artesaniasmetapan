import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { MessageCircle, X } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { CatalogStructuredData } from './components/CatalogStructuredData';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProductGrid } from './components/ProductGrid';
import { ProductModal } from './components/ProductModal';
import { ShippingAndLocation } from './components/ShippingAndLocation';
import {
  CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  NEW_UPLOADED_PRODUCTS,
} from './data/defaults';
import { auth, googleProvider, normalizeStaffLoginIdentifier } from './lib/firebase';
import {
  createCustomerOrder,
  deleteCategoryDoc,
  deleteOrderDoc,
  deleteProductDoc,
  deleteStaffRoleDoc,
  fetchAllCategories,
  fetchAllOrders,
  fetchAllProducts,
  fetchPublicCategories,
  fetchPublicProducts,
  fetchPublicSettings,
  fetchStaffRoles,
  importProductsBatch,
  resolveUserRole,
  saveCategoryDoc,
  saveProductDoc,
  saveSettingsDoc,
  saveStaffRoleDoc,
  seedInitialStoreData,
  slugifyCategoryId,
  updateOrderDoc,
} from './lib/firestoreService';
import {
  loadCart,
  loadPendingWhatsappOrder,
  saveCart,
  savePendingWhatsappOrder,
} from './lib/storage';
import { buildOrderWhatsappMessage, buildWhatsappUrl } from './lib/whatsapp';
import type {
  CartItem,
  CategoryItem,
  Order,
  Product,
  StaffMember,
  StoreSettings,
  UserRole,
} from './types/store';

const FALLBACK_CATEGORIES: CategoryItem[] = CATEGORIES.map((name, idx) => ({
  id: slugifyCategoryId(name),
  name,
  order: idx,
  active: true,
}));

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('none');

  const [cloudSeeded, setCloudSeeded] = useState(true);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<CategoryItem[]>(FALLBACK_CATEGORIES);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [pendingOrder, setPendingOrder] = useState<Order | null>(() =>
    loadPendingWhatsappOrder()
  );

  const [activeView, setActiveView] = useState<'store' | 'admin'>('store');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const loadPublicStore = useCallback(async () => {
    try {
      const [cloudCats, cloudProds, cloudSettings] = await Promise.all([
        fetchPublicCategories(),
        fetchPublicProducts(),
        fetchPublicSettings(),
      ]);
      const hasData = cloudProds.length > 0 || cloudCats.length > 0 || cloudSettings !== null;
      setCloudSeeded(hasData);
      if (cloudCats.length > 0) setCategories(cloudCats);
      if (cloudProds.length > 0) setProducts(cloudProds);
      if (cloudSettings) setSettings(cloudSettings);
    } catch {
      // Keep local graceful defaults if cloud rules/network aren't ready
    }
  }, []);

  const loadStaffData = useCallback(async (nextRole: UserRole) => {
    if (nextRole === 'none') {
      setOrders([]);
      setStaff([]);
      return;
    }
    try {
      const [allProds, allOrders] = await Promise.all([
        fetchAllProducts(),
        fetchAllOrders(),
      ]);
      if (allProds.length > 0) {
        setProducts(allProds);
        setCloudSeeded(true);
      } else {
        setCloudSeeded(false);
      }
      setOrders(allOrders);

      if (nextRole === 'owner') {
        const [allCats, allStaff] = await Promise.all([
          fetchAllCategories(),
          fetchStaffRoles(),
        ]);
        if (allCats.length > 0) setCategories(allCats);
        setStaff(allStaff);
      } else {
        const pubCats = await fetchPublicCategories();
        if (pubCats.length > 0) setCategories(pubCats);
        setStaff([]);
      }
    } catch {
      // Structured errors logged inside handleFirestoreError
    }
  }, []);

  useEffect(() => {
    void loadPublicStore();
  }, [loadPublicStore]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setRole('none');
        setOrders([]);
        setStaff([]);
        setAuthReady(true);
        return;
      }
      try {
        const nextRole = await resolveUserRole(currentUser);
        setRole(nextRole);
        await loadStaffData(nextRole);
      } catch {
        setRole('none');
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadStaffData]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleNavigateView = (view: 'store' | 'admin', sectionId?: string) => {
    setActiveView(view);
    if (view === 'admin') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignInWithPassword = async (identifier: string, password: string) => {
    const email = normalizeStaffLoginIdentifier(identifier);
    if (!email) {
      throw new Error('INVALID_IDENTIFIER');
    }
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async (identifier: string) => {
    const clean = identifier.trim().toLowerCase();
    if (!clean.includes('@')) {
      throw new Error('RESET_REQUIRES_EMAIL');
    }
    await sendPasswordResetEmail(auth, clean);
  };

  const handleSendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const handleRefreshAuth = async () => {
    if (!auth.currentUser) return;
    setAuthLoading(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshedUser = auth.currentUser;
      setUser(refreshedUser);
      const nextRole = await resolveUserRole(refreshedUser);
      setRole(nextRole);
      await loadStaffData(nextRole);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    await loadPublicStore();
  };

  const handleSeedCloud = async () => {
    if (!user) return;
    await seedInitialStoreData(user.uid);
    setCloudSeeded(true);
    await loadPublicStore();
    await loadStaffData(role);
  };

  const missingImportProducts = useMemo(() => {
    if (!cloudSeeded) return [];
    const existingIds = new Set(products.map((p) => p.id));
    return NEW_UPLOADED_PRODUCTS.filter((item) => !existingIds.has(item.id));
  }, [cloudSeeded, products]);

  const handleImportProducts = async (items: Product[]) => {
    if (!user || items.length === 0) return;
    const imported = await importProductsBatch(items, user.uid);
    setProducts((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const additions = imported.filter((p) => !existingIds.has(p.id));
      return [...additions, ...prev];
    });
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      const next = existing
        ? prev.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: Math.min(product.stock, item.quantity + quantity) }
              : item
          )
        : [...prev, { productId: product.id, quantity: Math.min(product.stock, quantity) }];
      saveCart(next);
      return next;
    });
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    const maxStock = product ? product.stock : quantity;
    setCart((prev) => {
      const next = prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(maxStock, quantity) }
          : item
      );
      saveCart(next);
      return next;
    });
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.productId !== productId);
      saveCart(next);
      return next;
    });
  };

  const handleConfirmOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>
  ): Promise<Order> => {
    const created = await createCustomerOrder(orderData);
    if (role !== 'none') {
      setOrders((prev) => [created, ...prev]);
    }
    setCart([]);
    saveCart([]);
    setPendingOrder(created);
    savePendingWhatsappOrder(created);
    return created;
  };

  const handleDismissPendingOrder = () => {
    setPendingOrder(null);
    savePendingWhatsappOrder(null);
  };

  const handleSaveProduct = async (product: Product, isNew: boolean) => {
    if (!user) throw new Error('Inicia sesión primero.');
    const saved = await saveProductDoc(product, isNew, user.uid);
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists
        ? prev.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...prev];
    });
    setCloudSeeded(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    await deleteProductDoc(productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    handleRemoveFromCart(productId);
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: Partial<Pick<Order, 'status' | 'trackingNumber' | 'notes'>>
  ) => {
    if (!user) throw new Error('Inicia sesión primero.');
    await updateOrderDoc(orderId, patch, user.uid);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, ...patch, updatedAt: new Date().toISOString() } : o
      )
    );
  };

  const handleDeleteOrder = async (orderId: string) => {
    await deleteOrderDoc(orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  const handleSaveCategory = async (category: CategoryItem, isNew: boolean) => {
    const saved = await saveCategoryDoc(category, isNew);
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      const next = exists
        ? prev.map((c) => (c.id === saved.id ? saved : c))
        : [...prev, saved];
      return next.sort((a, b) => a.order - b.order);
    });
  };

  const handleDeleteCategory = async (categoryId: string) => {
    await deleteCategoryDoc(categoryId);
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
  };

  const handleSaveStaff = async (
    member: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
    isNew: boolean
  ) => {
    if (!user) throw new Error('Inicia sesión primero.');
    const saved = await saveStaffRoleDoc(member, isNew, user.uid);
    setStaff((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      const next = exists
        ? prev.map((s) => (s.id === saved.id ? saved : s))
        : [...prev, saved];
      return next.sort((a, b) => a.email.localeCompare(b.email));
    });
  };

  const handleDeleteStaff = async (roleKey: string) => {
    await deleteStaffRoleDoc(roleKey);
    setStaff((prev) => prev.filter((s) => s.id !== roleKey));
  };

  const handleSaveSettings = async (nextSettings: StoreSettings) => {
    if (!user) throw new Error('Inicia sesión primero.');
    await saveSettingsDoc(nextSettings, user.uid);
    setSettings(nextSettings);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-[#2A2B28]">
      <CatalogStructuredData
        products={products}
        categories={categories}
        settings={settings}
      />
      <Header
        storeName={settings.storeName}
        cartCount={cartCount}
        activeView={activeView}
        onNavigateView={handleNavigateView}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'store' ? (
          <>
            <Hero
              whatsapp={settings.whatsapp}
              onExploreCatalog={() => handleNavigateView('store', 'catalogo')}
            />
            <ProductGrid
              products={products}
              categories={categories}
              onSelectProduct={(product) => setSelectedProduct(product)}
              onAddToCart={(product) => handleAddToCart(product, 1)}
            />
            <ShippingAndLocation settings={settings} />
          </>
        ) : (
          <AdminPanel
            user={user}
            role={role}
            authReady={authReady}
            authLoading={authLoading}
            cloudSeeded={cloudSeeded}
            products={products}
            categories={categories}
            orders={orders}
            settings={settings}
            staff={staff}
            onSignIn={handleSignIn}
            onSignInWithPassword={handleSignInWithPassword}
            onResetPassword={handleResetPassword}
            onSendVerification={handleSendVerification}
            onRefreshAuth={handleRefreshAuth}
            onSignOut={handleSignOut}
            onSeedCloud={handleSeedCloud}
            missingImportProducts={missingImportProducts}
            onImportProducts={handleImportProducts}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrder={handleUpdateOrder}
            onDeleteOrder={handleDeleteOrder}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
            onSaveStaff={handleSaveStaff}
            onDeleteStaff={handleDeleteStaff}
            onSaveSettings={handleSaveSettings}
            onExit={() => handleNavigateView('store', 'inicio')}
          />
        )}
      </main>

      <Footer settings={settings} onNavigateView={handleNavigateView} />

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          allProducts={products}
          whatsapp={settings.whatsapp}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
          onSelectProduct={(nextProduct) => setSelectedProduct(nextProduct)}
        />
      )}

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        pendingOrder={pendingOrder}
        whatsapp={settings.whatsapp}
        onDismissPendingOrder={handleDismissPendingOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onAddSuggested={(product) => handleAddToCart(product, 1)}
        onSelectProduct={(product) => {
          setCartOpen(false);
          setSelectedProduct(product);
        }}
        onProceedToCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        cart={cart}
        products={products}
        settings={settings}
        onClose={() => setCheckoutOpen(false)}
        onDismissPendingOrder={handleDismissPendingOrder}
        onConfirmOrder={handleConfirmOrder}
      />

      {/* Slim persistent reminder bar if customer closed checkout before sending WhatsApp */}
      {pendingOrder && !cartOpen && !checkoutOpen && activeView === 'store' && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#1F8A4C] bg-[#EDF7F0] px-4 py-2.5 shadow-lg">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#14532D]">
                Pedido {pendingOrder.orderNumber} sin enviar por WhatsApp
              </p>
              <p className="hidden truncate text-xs text-[#1F3A2A] sm:block">
                Envía el mensaje para recibir tu número de cuenta bancaria.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={buildWhatsappUrl(
                  settings.whatsapp,
                  buildOrderWhatsappMessage(pendingOrder)
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1F8A4C] px-4 text-sm font-bold text-white hover:bg-[#17703D]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Enviar ahora</span>
              </a>
              <button
                type="button"
                onClick={handleDismissPendingOrder}
                aria-label="Ya envié el mensaje, ocultar aviso"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#365D45] hover:bg-[#DCECE1]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
