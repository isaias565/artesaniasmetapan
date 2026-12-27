import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Database,
  Eye,
  EyeOff,
  LogOut,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatStaffIdentifierForDisplay,
  isStaffUsernameEmail,
  normalizeStaffLoginIdentifier,
} from '../lib/firebase';
import { slugifyCategoryId } from '../lib/firestoreService';
import {
  buildCustomerUpdateMessage,
  buildWhatsappUrl,
  formatCurrency,
} from '../lib/whatsapp';
import type {
  BankAccount,
  Carrier,
  CategoryItem,
  Order,
  OrderStatus,
  Product,
  StaffMember,
  StoreSettings,
  UserRole,
} from '../types/store';
import { ArtisanImage } from './ArtisanImage';
import { ProductPhotoEditor } from './ProductPhotoEditor';

interface AdminPanelProps {
  user: User | null;
  role: UserRole;
  authReady: boolean;
  authLoading: boolean;
  cloudSeeded: boolean;
  products: Product[];
  categories: CategoryItem[];
  orders: Order[];
  settings: StoreSettings;
  staff: StaffMember[];
  onSignIn: () => Promise<void>;
  onSignInWithPassword: (identifier: string, password: string) => Promise<void>;
  onResetPassword: (identifier: string) => Promise<void>;
  onSendVerification: () => Promise<void>;
  onRefreshAuth: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSeedCloud: () => Promise<void>;
  missingImportProducts: Product[];
  onImportProducts: (items: Product[]) => Promise<void>;
  onSaveProduct: (product: Product, isNew: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUpdateOrder: (
    orderId: string,
    patch: Partial<Pick<Order, 'status' | 'trackingNumber' | 'notes'>>
  ) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onSaveCategory: (category: CategoryItem, isNew: boolean) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSaveStaff: (
    member: Omit<StaffMember, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
    isNew: boolean
  ) => Promise<void>;
  onDeleteStaff: (roleKey: string) => Promise<void>;
  onSaveSettings: (settings: StoreSettings) => Promise<void>;
  onExit: () => void;
}

type AdminTab = 'inventario' | 'pedidos' | 'categorias' | 'equipo' | 'configuracion';

const ORDER_STATUSES: OrderStatus[] = [
  'Pendiente',
  'Confirmado',
  'Enviado',
  'Entregado',
  'Cancelado',
];

export function AdminPanel({
  user,
  role,
  authReady,
  authLoading,
  cloudSeeded,
  products,
  categories,
  orders,
  settings,
  staff,
  onSignIn,
  onSignInWithPassword,
  onResetPassword,
  onSendVerification,
  onRefreshAuth,
  onSignOut,
  onSeedCloud,
  missingImportProducts,
  onImportProducts,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrder,
  onDeleteOrder,
  onSaveCategory,
  onDeleteCategory,
  onSaveStaff,
  onDeleteStaff,
  onSaveSettings,
  onExit,
}: AdminPanelProps) {
  const isOwner = role === 'owner';
  const [tab, setTab] = useState<AdminTab>('inventario');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [verifyNotice, setVerifyNotice] = useState('');

  // Inventory form state
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    id: '',
    name: '',
    category: categories[0]?.name ?? 'Cerámica',
    price: '',
    stock: '1',
    active: true,
    description: '',
    materials: '',
    dimensions: '',
    imageUrl: '',
    imageFocus: 'center' as 'center' | 'top' | 'bottom',
  });
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Orders state
  const [statusFilter, setStatusFilter] = useState<'Todos' | OrderStatus>('Todos');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [deleteOrderId, setDeleteOrderId] = useState<string | null>(null);

  // Categories state (Owner only)
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Staff state (Owner only)
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'seller' | 'owner'>('seller');

  // Settings state (Owner only)
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newBankType, setNewBankType] = useState<'Ahorro' | 'Corriente'>('Ahorro');
  const [newBankNumber, setNewBankNumber] = useState('');
  const [newBankHolder, setNewBankHolder] = useState(settings.storeName);

  const effectiveSettings = settingsDirty ? draftSettings : settings;

  const showNotice = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  };

  const kpis = useMemo(() => {
    const activeProducts = products.filter((p) => p.active).length;
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pendiente').length;
    const pendingAmount = orders
      .filter((o) => o.status === 'Pendiente' || o.status === 'Confirmado')
      .reduce((sum, o) => sum + o.subtotal, 0);
    return { activeProducts, totalStock, pendingOrders, pendingAmount };
  }, [products, orders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'Todos') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const allowedTabs = useMemo(() => {
    const base: Array<{ id: AdminTab; label: string }> = [
      { id: 'inventario', label: 'Inventario' },
      { id: 'pedidos', label: `Pedidos (${orders.length})` },
    ];
    if (isOwner) {
      base.push(
        { id: 'categorias', label: 'Categorías' },
        { id: 'equipo', label: 'Equipo' },
        { id: 'configuracion', label: 'Configuración' }
      );
    }
    return base;
  }, [isOwner, orders.length]);

  const safeTab: AdminTab =
    !isOwner && tab !== 'inventario' && tab !== 'pedidos' ? 'inventario' : tab;

  // --- Auth screens ---
  if (!authReady) {
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-4 py-16 text-center text-sm text-[#66645E]">
        Verificando sesión...
      </section>
    );
  }

  const mapAuthErrorMessage = (error: unknown): string => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (error instanceof Error && error.message === 'INVALID_IDENTIFIER') {
      return 'Ingresa un correo electrónico válido o un usuario (letras, números, punto o guion).';
    }
    if (error instanceof Error && error.message === 'RESET_REQUIRES_EMAIL') {
      return 'Escribe tu correo electrónico arriba para recibir el enlace de recuperación.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/user-not-found' ||
      code === 'auth/wrong-password'
    ) {
      return 'Correo, usuario o contraseña incorrectos.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'El acceso con email y contraseña aún no está habilitado en Firebase Console.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
    }
    if (code === 'auth/invalid-email') {
      return 'El formato de correo electrónico o usuario no es válido.';
    }
    return 'No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.';
  };

  const handlePasswordLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError('');
    setLoginNotice('');
    if (!loginUsername.trim() || !loginPassword) {
      setLoginError('Ingresa tu email o usuario y contraseña.');
      return;
    }
    try {
      await onSignInWithPassword(loginUsername, loginPassword);
      setLoginPassword('');
    } catch (error) {
      setLoginError(mapAuthErrorMessage(error));
    }
  };

  const handleForgotPassword = async () => {
    setLoginError('');
    setLoginNotice('');
    if (!loginUsername.trim().includes('@')) {
      setLoginError(
        'Escribe tu correo electrónico en el campo superior para restablecer tu contraseña. Para usuarios sin correo, solicítalo al dueño principal.'
      );
      return;
    }
    try {
      await onResetPassword(loginUsername);
      setLoginNotice(
        'Si el correo está registrado, enviamos un enlace para restablecer tu contraseña.'
      );
    } catch (error) {
      setLoginError(mapAuthErrorMessage(error));
    }
  };

  if (!user) {
    return (
      <section className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 py-16">
        <div className="w-full rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-7 sm:p-8">
          <div className="text-center">
            <Shield className="mx-auto h-8 w-8 text-[#53685A]" aria-hidden="true" />
            <h1 className="mt-4 font-display text-3xl font-semibold text-[#2A2B28]">
              Acceso al panel
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#66645E]">
              Elige cómo deseas ingresar: con tu cuenta de Google o con tu email y contraseña.
            </p>
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={async () => {
              setLoginError('');
              setLoginNotice('');
              try {
                await onSignIn();
              } catch {
                setLoginError('No se pudo iniciar sesión con Google.');
              }
            }}
            className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-5 text-sm font-medium text-[#2A2B28] transition-colors hover:border-[#53685A] disabled:opacity-60"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{authLoading ? 'Conectando...' : 'Ingresar con Google'}</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#E4E2DC]" aria-hidden="true" />
            <span className="text-xs text-[#66645E]">o con email / usuario</span>
            <span className="h-px flex-1 bg-[#E4E2DC]" aria-hidden="true" />
          </div>

          <form onSubmit={handlePasswordLoginSubmit} className="space-y-4 text-left">
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-[#66645E]">
                Email o usuario
              </span>
              <input
                type="text"
                inputMode="email"
                autoComplete="username"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="correo@ejemplo.com o Lipita"
                className="h-11 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3.5 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none"
              />
            </label>

            <div className="text-sm">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="admin-password" className="text-xs font-medium text-[#66645E]">
                  Contraseña
                </label>
                <button
                  type="button"
                  onClick={() => void handleForgotPassword()}
                  className="text-xs font-medium text-[#53685A] hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] pl-3.5 pr-11 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#66645E] hover:text-[#2A2B28]"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#53685A] px-5 text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449] disabled:opacity-60"
            >
              {authLoading ? 'Verificando...' : 'Ingresar con email'}
            </button>
          </form>

          {loginNotice && (
            <p className="mt-3 text-center text-xs text-[#2E4234]" role="status">
              {loginNotice}
            </p>
          )}

          {loginError && (
            <p className="mt-3 text-center text-xs text-[#7D3A2D]" role="alert">
              {loginError}
            </p>
          )}

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#66645E] hover:text-[#2A2B28]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver a la tienda</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (role === 'none') {
    const accountLabel = formatStaffIdentifierForDisplay(user.email);
    const needsEmailVerification =
      Boolean(user.email) && !user.emailVerified && !isStaffUsernameEmail(user.email);

    return (
      <section className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
        <div className="w-full rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-7 sm:p-8">
          <Shield className="mx-auto h-8 w-8 text-[#9C7B67]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-[#2A2B28]">
            {needsEmailVerification ? 'Verifica tu correo' : 'Cuenta sin permiso'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#66645E]">
            Iniciaste sesión como{' '}
            <strong className="font-medium text-[#2A2B28]">{accountLabel}</strong>.{' '}
            {needsEmailVerification
              ? 'Por seguridad, confirma tu correo electrónico antes de entrar al panel.'
              : `Esta cuenta todavía no está registrada en el equipo de ${settings.storeName}.`}
          </p>
          <p className="mt-2 text-xs text-[#66645E]">
            {needsEmailVerification
              ? 'Revisa tu bandeja de entrada o spam, haz clic en el enlace y luego presiona "Ya verifiqué mi correo".'
              : 'Pídele al dueño principal que agregue este usuario o correo en la pestaña Equipo.'}
          </p>

          {verifyNotice && (
            <p className="mt-3 text-xs text-[#2E4234]" role="status">
              {verifyNotice}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2">
            {needsEmailVerification && (
              <>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={async () => {
                    setVerifyNotice('');
                    try {
                      await onSendVerification();
                      setVerifyNotice('Enlace enviado. Revisa tu correo electrónico.');
                    } catch {
                      setVerifyNotice('No se pudo enviar el correo. Espera un minuto e inténtalo.');
                    }
                  }}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#53685A] text-sm font-medium text-[#FBFAF7] hover:bg-[#435449] disabled:opacity-60"
                >
                  Enviar enlace de verificación
                </button>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={async () => {
                    setVerifyNotice('');
                    await onRefreshAuth();
                  }}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#53685A] text-sm font-medium text-[#53685A] hover:bg-[#EAEEE9] disabled:opacity-60"
                >
                  {authLoading ? 'Comprobando...' : 'Ya verifiqué mi correo'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] text-sm font-medium text-[#2A2B28] hover:border-[#53685A]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Cambiar cuenta</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-10 w-full items-center justify-center text-sm font-medium text-[#66645E] hover:text-[#2A2B28]"
            >
              Volver a la tienda
            </button>
          </div>
        </div>
      </section>
    );
  }

  // --- Handlers ---
  const openNewProduct = () => {
    setForm({
      id: '',
      name: '',
      category: categories[0]?.name ?? 'Cerámica',
      price: '',
      stock: '1',
      active: true,
      description: '',
      materials: '',
      dimensions: '',
      imageUrl: '',
      imageFocus: 'center',
    });
    setFormOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      active: product.active,
      description: product.description,
      materials: product.materials,
      dimensions: product.dimensions,
      imageUrl: product.imageUrl,
      imageFocus: product.imageFocus ?? 'center',
    });
    setFormOpen(true);
  };

  const handleProductSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const price = Number.parseFloat(form.price);
    const stock = Number.parseInt(form.stock, 10);

    if (!form.name.trim()) {
      showNotice('error', 'Escribe el nombre de la artesanía.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      showNotice('error', 'Ingresa un precio válido mayor a cero.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      showNotice('error', 'Ingresa un stock válido (0 o mayor).');
      return;
    }

    const isNew = !form.id;
    const matchedCategory = categories.find((c) => c.name === form.category);
    const existing = products.find((p) => p.id === form.id);

    const payload: Product = {
      id: form.id || `prod-${Date.now()}`,
      name: form.name.trim(),
      category: form.category,
      categoryId: matchedCategory?.id ?? slugifyCategoryId(form.category),
      price,
      stock,
      active: form.active,
      description: form.description.trim() || 'Producto artesanal elaborado en El Salvador.',
      materials: form.materials.trim(),
      dimensions: form.dimensions.trim(),
      imageUrl: form.imageUrl,
      imageFocus: form.imageFocus,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };

    setBusy(true);
    try {
      await onSaveProduct(payload, isNew);
      setFormOpen(false);
      showNotice('ok', isNew ? 'Producto publicado en Firebase.' : 'Producto actualizado.');
    } catch {
      showNotice('error', 'No se pudo guardar el producto en la base de datos.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickStock = async (product: Product, delta: number) => {
    try {
      await onSaveProduct({ ...product, stock: Math.max(0, product.stock + delta) }, false);
    } catch {
      showNotice('error', 'No se pudo actualizar el stock.');
    }
  };

  const handleSaveTracking = async (order: Order) => {
    const nextTracking = (trackingDrafts[order.id] ?? order.trackingNumber ?? '').trim();
    try {
      await onUpdateOrder(order.id, { trackingNumber: nextTracking });
      showNotice('ok', `Número de guía guardado para ${order.orderNumber}.`);
    } catch {
      showNotice('error', 'No se pudo guardar la guía.');
    }
  };

  const handleAddCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = newCatName.trim();
    if (!clean) return;
    setBusy(true);
    try {
      await onSaveCategory(
        {
          id: slugifyCategoryId(clean),
          name: clean,
          order: categories.length,
          active: true,
        },
        true
      );
      setNewCatName('');
      showNotice('ok', `Categoría "${clean}" agregada.`);
    } catch {
      showNotice('error', 'No se pudo crear la categoría.');
    } finally {
      setBusy(false);
    }
  };

  const handleRenameCategory = async (category: CategoryItem) => {
    const clean = editingCatName.trim();
    if (!clean) return;
    try {
      await onSaveCategory({ ...category, name: clean }, false);
      setEditingCatId(null);
      showNotice('ok', 'Categoría actualizada.');
    } catch {
      showNotice('error', 'No se pudo actualizar la categoría.');
    }
  };

  const handleAddStaff = async (event: React.FormEvent) => {
    event.preventDefault();
    const rawIdentifier = newStaffEmail.trim();
    const normalizedEmail = normalizeStaffLoginIdentifier(rawIdentifier);
    if (!normalizedEmail || !newStaffName.trim()) {
      showNotice('error', 'Ingresa nombre y un usuario (ej. Lipita) o correo válido.');
      return;
    }
    setBusy(true);
    try {
      await onSaveStaff(
        {
          email: normalizedEmail,
          displayName: newStaffName.trim(),
          role: newStaffRole,
          active: true,
        },
        true
      );
      setNewStaffEmail('');
      setNewStaffName('');
      const displayLabel = formatStaffIdentifierForDisplay(normalizedEmail);
      showNotice('ok', `Acceso otorgado a ${displayLabel}.`);
    } catch {
      showNotice('error', 'No se pudo guardar el usuario del equipo.');
    } finally {
      setBusy(false);
    }
  };

  const updateDraft = (updater: (prev: StoreSettings) => StoreSettings) => {
    setDraftSettings((prev) => {
      const base = settingsDirty ? prev : settings;
      return updater(base);
    });
    setSettingsDirty(true);
  };

  const handleSaveSettingsSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onSaveSettings(effectiveSettings);
      setSettingsDirty(false);
      showNotice('ok', 'Configuración guardada en la nube.');
    } catch {
      showNotice('error', 'No se pudo guardar la configuración.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#66645E] hover:text-[#2A2B28]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ver tienda pública</span>
          </button>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#2A2B28] sm:text-4xl">
            Panel de administración
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#66645E]">
            <span className="font-medium text-[#53685A]">
              {isOwner ? 'Dueño de tienda' : 'Vendedor'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatStaffIdentifierForDisplay(user.email)}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="underline decoration-[#C8C5BC] underline-offset-2 hover:text-[#2A2B28]"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1 self-start rounded-lg bg-[#ECEAE3] p-1"
          role="tablist"
          aria-label="Secciones del panel"
        >
          {allowedTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={safeTab === item.id}
              onClick={() => setTab(item.id)}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${
                safeTab === item.id
                  ? 'bg-[#FBFAF7] text-[#2A2B28] shadow-sm'
                  : 'text-[#66645E] hover:text-[#2A2B28]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* First-time Owner seed banner (explicit user action, never auto-runs) */}
      {isOwner && !cloudSeeded && (
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#C8D4C9] bg-[#EAEEE9] p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#53685A]" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-medium text-[#2E4234]">
                Base de datos Firebase lista para inicializar
              </p>
              <p className="text-xs text-[#435449]">
                Carga los productos iniciales (incluyendo tus fotos subidas), categorías,
                transportistas de El Salvador y plantilla de cuentas bancarias con un clic.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onSeedCloud();
                showNotice('ok', 'Catálogo inicial guardado en Firebase.');
              } catch {
                showNotice('error', 'No se pudieron inicializar los datos.');
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-[#53685A] px-4 text-xs font-medium text-[#FBFAF7] hover:bg-[#435449] disabled:opacity-60"
          >
            {busy ? 'Cargando...' : 'Cargar datos iniciales'}
          </button>
        </div>
      )}

      {/* One-click import banner for newly attached product photos */}
      {cloudSeeded && missingImportProducts.length > 0 && (
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#C8D4C9] bg-[#EAEEE9] p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#53685A]" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-medium text-[#2E4234]">
                {missingImportProducts.length}{' '}
                {missingImportProducts.length === 1
                  ? 'foto nueva lista para agregar al catálogo'
                  : 'fotos nuevas listas para agregar al catálogo'}
              </p>
              <p className="text-xs text-[#435449]">
                Se añadirán con datos provisionales sin borrar tus productos actuales para que
                puedas editar precio, tallas y stock.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onImportProducts(missingImportProducts);
                showNotice(
                  'ok',
                  `${missingImportProducts.length} productos nuevos agregados a tu catálogo.`
                );
              } catch {
                showNotice('error', 'No se pudieron agregar las fotos nuevas.');
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-[#53685A] px-4 text-xs font-medium text-[#FBFAF7] hover:bg-[#435449] disabled:opacity-60"
          >
            {busy ? 'Agregando...' : 'Agregar fotos al catálogo'}
          </button>
        </div>
      )}

      {notice && (
        <div
          className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'ok'
              ? 'border-[#C8D4C9] bg-[#EAEEE9] text-[#2E4234]'
              : 'border-[#D9B8B0] bg-[#FBF1EE] text-[#7D3A2D]'
          }`}
          role="status"
        >
          {notice.text}
        </div>
      )}

      {/* Calm KPI row */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-4">
          <p className="text-xs text-[#66645E]">Productos activos</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#2A2B28]">
            {kpis.activeProducts}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-4">
          <p className="text-xs text-[#66645E]">Stock total</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#2A2B28]">
            {kpis.totalStock}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-4">
          <p className="text-xs text-[#66645E]">Pedidos pendientes</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#53685A]">
            {kpis.pendingOrders}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-4">
          <p className="text-xs text-[#66645E]">En pedidos activos</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#2A2B28]">
            {formatCurrency(kpis.pendingAmount)}
          </p>
        </div>
      </div>

      {/* TAB 1: INVENTARIO (Owner & Seller) */}
      {safeTab === 'inventario' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
                Inventario de artesanías
              </h2>
              {!isOwner && (
                <p className="text-xs text-[#66645E]">
                  Como Vendedor puedes publicar y editar productos. Solo el dueño puede eliminarlos.
                </p>
              )}
            </div>
            {!formOpen && (
              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#53685A] px-4 text-sm font-medium text-[#FBFAF7] hover:bg-[#435449]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Nuevo producto</span>
              </button>
            )}
          </div>

          {formOpen && (
            <form
              onSubmit={handleProductSubmit}
              className="space-y-5 rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5 sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3">
                <h3 className="font-display text-2xl font-semibold text-[#2A2B28]">
                  {form.id ? 'Editar artesanía' : 'Publicar nueva artesanía'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#66645E] hover:bg-[#ECEAE3]"
                  aria-label="Cerrar formulario"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ProductPhotoEditor
                imageUrl={form.imageUrl}
                imageFocus={form.imageFocus}
                productName={form.name}
                productPrice={form.price}
                onChange={({ imageUrl, imageFocus }) =>
                  setForm((prev) => ({ ...prev, imageUrl, imageFocus }))
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs text-[#66645E]">Nombre del producto</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Ej. Jarrón de barro pintado"
                    className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                  />
                </label>

                <label className="block text-sm">
                  <span className="mb-1 block text-xs text-[#66645E]">Categoría</span>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-[#66645E]">Precio (USD)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={form.price}
                      onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                      placeholder="18.00"
                      className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 tabular-nums text-sm focus:border-[#53685A] focus:outline-none"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-[#66645E]">Stock</span>
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.stock}
                      onChange={(e) => setForm((prev) => ({ ...prev, stock: e.target.value }))}
                      className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 tabular-nums text-sm focus:border-[#53685A] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs text-[#66645E]">Materiales</span>
                  <input
                    type="text"
                    value={form.materials}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, materials: e.target.value }))
                    }
                    placeholder="Ej. Barro natural, tinte de añil"
                    className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                  />
                </label>

                <label className="block text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs text-[#66645E]">Medidas</span>
                  <input
                    type="text"
                    value={form.dimensions}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, dimensions: e.target.value }))
                    }
                    placeholder="Ej. 20 cm alto × 14 cm diámetro"
                    className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                  />
                </label>

                <label className="block text-sm sm:col-span-2 lg:col-span-4">
                  <span className="mb-1 block text-xs text-[#66645E]">Descripción</span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Describe los detalles, uso o cuidado de la artesanía..."
                    className="w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] p-3 text-sm focus:border-[#53685A] focus:outline-none"
                  />
                </label>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#2A2B28]">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                  className="accent-[#53685A]"
                />
                <span>Visible en la tienda pública</span>
              </label>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#E4E2DC] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="inline-flex h-10 items-center rounded-lg border border-[#D8D5CD] px-4 text-sm font-medium text-[#2A2B28] hover:bg-[#ECEAE3]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#53685A] px-5 text-sm font-medium text-[#FBFAF7] hover:bg-[#435449] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{busy ? 'Guardando...' : 'Guardar producto'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7]">
            {products.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#66645E]">
                Aún no hay productos registrados.
              </div>
            ) : (
              <ul className="divide-y divide-[#E4E2DC]">
                {products.map((product) => (
                  <li
                    key={product.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E4E2DC] bg-[#ECEAE3]">
                        <ArtisanImage
                          src={product.imageUrl}
                          alt={product.name}
                          focus={product.imageFocus}
                          fallbackTitle={product.name}
                        />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-display text-xl font-semibold text-[#2A2B28]">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#66645E]">
                          {product.category}
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums font-medium text-[#2A2B28]">
                            {formatCurrency(product.price)}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{product.active ? 'Visible' : 'Pausado'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                      <div className="flex items-center gap-1.5 rounded-lg border border-[#E4E2DC] bg-[#F6F5F1] p-1">
                        <button
                          type="button"
                          onClick={() => void handleQuickStock(product, -1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-[#ECEAE3]"
                          aria-label={`Restar stock de ${product.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[2.5rem] text-center tabular-nums text-xs font-medium text-[#2A2B28]">
                          {product.stock} u.
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleQuickStock(product, 1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-[#ECEAE3]"
                          aria-label={`Sumar stock de ${product.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void onSaveProduct({ ...product, active: !product.active }, false)
                        }
                        className="h-9 rounded-lg border border-[#D8D5CD] px-3 text-xs font-medium text-[#2A2B28] hover:border-[#53685A]"
                      >
                        {product.active ? 'Pausar' : 'Activar'}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditProduct(product)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#2A2B28] hover:border-[#53685A]"
                        aria-label={`Editar ${product.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      {isOwner &&
                        (deleteConfirmId === product.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteProduct(product.id);
                                setDeleteConfirmId(null);
                                showNotice('ok', 'Producto eliminado.');
                              }}
                              className="h-9 rounded-lg bg-[#8A3B2E] px-2.5 text-xs font-medium text-white"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="h-9 rounded-lg border border-[#D8D5CD] px-2 text-xs text-[#66645E]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(product.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#66645E] hover:border-[#8A3B2E] hover:text-[#8A3B2E]"
                            aria-label={`Eliminar ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PEDIDOS (Owner & Seller) */}
      {safeTab === 'pedidos' && (
        <div className="mt-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
              Pedidos y despachos
            </h2>
            <div className="flex flex-wrap gap-1 rounded-lg bg-[#ECEAE3] p-1">
              {(['Todos', ...ORDER_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === status
                      ? 'bg-[#FBFAF7] text-[#2A2B28] shadow-sm'
                      : 'text-[#66645E] hover:text-[#2A2B28]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] px-6 py-12 text-center text-sm text-[#66645E]">
              {orders.length === 0
                ? 'Aún no hay pedidos registrados.'
                : 'No hay pedidos con ese estado.'}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const draftTracking =
                  trackingDrafts[order.id] ?? order.trackingNumber ?? '';
                const customerWa = buildWhatsappUrl(
                  order.customerPhone,
                  buildCustomerUpdateMessage(order)
                );

                return (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E2DC] pb-3">
                      <div>
                        <p className="text-xs text-[#66645E]">
                          <strong className="tabular-nums text-[#2A2B28]">
                            {order.orderNumber}
                          </strong>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {new Date(order.createdAt).toLocaleDateString('es-SV', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </p>
                        <h3 className="mt-0.5 font-display text-2xl font-semibold text-[#2A2B28]">
                          {order.customerName}
                        </h3>
                        <p className="text-xs text-[#66645E]">
                          {order.customerPhone}
                          <span aria-hidden="true"> · </span>
                          {order.municipality}, {order.department}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums text-lg font-semibold text-[#53685A]">
                          {formatCurrency(order.subtotal)}
                        </span>
                        <select
                          aria-label={`Estado del pedido ${order.orderNumber}`}
                          value={order.status}
                          onChange={async (e) => {
                            try {
                              await onUpdateOrder(order.id, {
                                status: e.target.value as OrderStatus,
                              });
                              showNotice('ok', `Estado actualizado a ${e.target.value}.`);
                            } catch {
                              showNotice('error', 'No se pudo cambiar el estado.');
                            }
                          }}
                          className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#2A2B28] focus:border-[#53685A] focus:outline-none"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-[#66645E]">Productos</p>
                        <ul className="mt-1 space-y-1 text-[#2A2B28]">
                          {order.items.map((item) => (
                            <li key={item.productId} className="flex justify-between gap-2">
                              <span>
                                {item.quantity}× {item.name}
                              </span>
                              <span className="tabular-nums text-[#66645E]">
                                {formatCurrency(item.price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1 text-xs text-[#66645E]">
                        <p>
                          <strong className="text-[#2A2B28]">Pago:</strong> Transferencia (
                          {order.bankName})
                        </p>
                        <p>
                          <strong className="text-[#2A2B28]">Envío:</strong> {order.carrierName}
                        </p>
                        <p>
                          <strong className="text-[#2A2B28]">Dirección:</strong> {order.address}
                          {order.reference ? ` (${order.reference})` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 border-t border-[#E4E2DC] pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={draftTracking}
                          onChange={(e) =>
                            setTrackingDrafts((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          placeholder="Número de guía del transportista"
                          className="h-9 w-full max-w-xs rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-xs focus:border-[#53685A] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveTracking(order)}
                          className="h-9 shrink-0 rounded-lg border border-[#D8D5CD] px-3 text-xs font-medium text-[#2A2B28] hover:border-[#53685A]"
                        >
                          Guardar guía
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={customerWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#53685A] px-3.5 text-xs font-medium text-[#FBFAF7] hover:bg-[#435449]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Escribir al cliente</span>
                        </a>

                        {isOwner &&
                          (deleteOrderId === order.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteOrder(order.id);
                                setDeleteOrderId(null);
                                showNotice('ok', 'Pedido eliminado.');
                              }}
                              className="h-9 rounded-lg bg-[#8A3B2E] px-2.5 text-xs font-medium text-white"
                            >
                              Borrar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteOrderId(order.id)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#66645E] hover:border-[#8A3B2E] hover:text-[#8A3B2E]"
                              aria-label={`Eliminar pedido ${order.orderNumber}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CATEGORÍAS (Owner ONLY) */}
      {isOwner && safeTab === 'categorias' && (
        <div className="mt-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
              Categorías del catálogo
            </h2>
            <p className="text-xs text-[#66645E]">
              Solo el dueño puede crear, renombrar, pausar o eliminar categorías.
            </p>
          </div>

          <form
            onSubmit={handleAddCategory}
            className="flex flex-col gap-3 rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5 sm:flex-row"
          >
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nueva categoría (ej. Hamacas, Barro negro, Cuero)"
              className="h-10 flex-1 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#53685A] px-5 text-sm font-medium text-[#FBFAF7] hover:bg-[#435449]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Agregar categoría</span>
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7]">
            <ul className="divide-y divide-[#E4E2DC]">
              {categories.map((cat) => (
                <li
                  key={cat.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  {editingCatId === cat.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="h-9 flex-1 max-w-xs rounded-lg border border-[#53685A] bg-[#FFFFFF] px-3 text-sm"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => void handleRenameCategory(cat)}
                        className="h-9 rounded-lg bg-[#53685A] px-3 text-xs font-medium text-[#FBFAF7]"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="h-9 rounded-lg border border-[#D8D5CD] px-3 text-xs text-[#66645E]"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium text-[#2A2B28]">{cat.name}</p>
                      <p className="text-xs text-[#66645E]">
                        {cat.active ? 'Visible en la tienda' : 'Oculta'}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void onSaveCategory({ ...cat, active: !cat.active }, false)
                      }
                      className="h-9 rounded-lg border border-[#D8D5CD] px-3 text-xs font-medium text-[#2A2B28] hover:border-[#53685A]"
                    >
                      {cat.active ? 'Ocultar' : 'Mostrar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setEditingCatName(cat.name);
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#2A2B28] hover:border-[#53685A]"
                      aria-label={`Renombrar ${cat.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteCategory(cat.id);
                        showNotice('ok', 'Categoría eliminada.');
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#66645E] hover:border-[#8A3B2E] hover:text-[#8A3B2E]"
                      aria-label={`Eliminar ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 4: EQUIPO / ROLES (Owner ONLY) */}
      {isOwner && safeTab === 'equipo' && (
        <div className="mt-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
              Equipo y permisos
            </h2>
            <p className="text-xs text-[#66645E]">
              Agrega un usuario (ej. <strong>Lipita</strong>) o un correo de Google para dar acceso
              de <strong>Vendedor</strong> (publicar, editar y despachar) o de{' '}
              <strong>Dueño</strong> (control total).
            </p>
          </div>

          <form
            onSubmit={handleAddStaff}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5 sm:grid-cols-12"
          >
            <input
              type="text"
              required
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              placeholder="Nombre (ej. Lipita)"
              className="h-10 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm sm:col-span-3"
            />
            <input
              type="text"
              required
              value={newStaffEmail}
              onChange={(e) => setNewStaffEmail(e.target.value)}
              placeholder="Usuario (Lipita) o correo@gmail.com"
              className="h-10 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm sm:col-span-4"
            />
            <select
              value={newStaffRole}
              onChange={(e) => setNewStaffRole(e.target.value as 'seller' | 'owner')}
              className="h-10 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm sm:col-span-2"
            >
              <option value="seller">Vendedor</option>
              <option value="owner">Dueño</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="h-10 rounded-lg bg-[#53685A] px-4 text-sm font-medium text-[#FBFAF7] hover:bg-[#435449] sm:col-span-3"
            >
              Agregar al equipo
            </button>
          </form>

          <p className="rounded-xl border border-[#E4E2DC] bg-[#F1EFE9] px-4 py-3 text-xs leading-relaxed text-[#66645E]">
            Para usuarios sin correo (como <strong>Lipita</strong>), primero crea el usuario en{' '}
            <strong>Firebase Console → Authentication → Users</strong> con el correo interno{' '}
            <strong className="text-[#2A2B28]">lipita@artesaniasmetapan.local</strong> y su
            contraseña, y luego agrégalo aquí como <strong>Dueño</strong> o{' '}
            <strong>Vendedor</strong>.
          </p>

          <div className="overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7]">
            <ul className="divide-y divide-[#E4E2DC]">
              <li className="flex flex-wrap items-center justify-between gap-3 bg-[#F6F5F1]/60 p-4 text-sm">
                <div>
                  <p className="font-medium text-[#2A2B28]">Dueño principal</p>
                  <p className="text-xs text-[#66645E]">isaias565@gmail.com</p>
                </div>
                <span className="text-xs font-medium text-[#53685A]">Dueño de tienda</span>
              </li>

              {staff.map((member) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#2A2B28]">{member.displayName}</p>
                    <p className="text-xs text-[#66645E]">
                      {isStaffUsernameEmail(member.email)
                        ? `Usuario: ${formatStaffIdentifierForDisplay(member.email)}`
                        : member.email}
                      <span aria-hidden="true"> · </span>
                      <span>{member.active ? 'Activo' : 'Suspendido'}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Rol de ${member.displayName}`}
                      value={member.role}
                      onChange={(e) =>
                        void onSaveStaff(
                          {
                            email: member.email,
                            displayName: member.displayName,
                            role: e.target.value as 'owner' | 'seller',
                            active: member.active,
                          },
                          false
                        )
                      }
                      className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2.5 text-xs font-medium"
                    >
                      <option value="seller">Vendedor</option>
                      <option value="owner">Dueño</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        void onSaveStaff(
                          {
                            email: member.email,
                            displayName: member.displayName,
                            role: member.role,
                            active: !member.active,
                          },
                          false
                        )
                      }
                      className="h-9 rounded-lg border border-[#D8D5CD] px-3 text-xs font-medium text-[#2A2B28] hover:border-[#53685A]"
                    >
                      {member.active ? 'Suspender' : 'Activar'}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteStaff(member.id);
                        showNotice('ok', 'Usuario removido del equipo.');
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#66645E] hover:border-[#8A3B2E] hover:text-[#8A3B2E]"
                      aria-label={`Remover ${member.displayName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 5: CONFIGURACIÓN (Owner ONLY) */}
      {isOwner && safeTab === 'configuracion' && (
        <form onSubmit={handleSaveSettingsSubmit} className="mt-8 space-y-8">
          <div className="space-y-4 rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5 sm:p-6">
            <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
              Datos de la tienda
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block text-xs text-[#66645E]">Nombre de la tienda</span>
                <input
                  type="text"
                  value={effectiveSettings.storeName}
                  onChange={(e) =>
                    updateDraft((prev) => ({ ...prev, storeName: e.target.value }))
                  }
                  className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-xs text-[#66645E]">WhatsApp de pedidos</span>
                <input
                  type="text"
                  value={effectiveSettings.whatsapp}
                  onChange={(e) =>
                    updateDraft((prev) => ({ ...prev, whatsapp: e.target.value }))
                  }
                  className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 tabular-nums text-sm focus:border-[#53685A] focus:outline-none"
                />
              </label>

              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block text-xs text-[#66645E]">Ubicación</span>
                <input
                  type="text"
                  value={effectiveSettings.location}
                  onChange={(e) =>
                    updateDraft((prev) => ({ ...prev, location: e.target.value }))
                  }
                  className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                />
              </label>

              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block text-xs text-[#66645E]">Horario</span>
                <input
                  type="text"
                  value={effectiveSettings.schedule}
                  onChange={(e) =>
                    updateDraft((prev) => ({ ...prev, schedule: e.target.value }))
                  }
                  className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm focus:border-[#53685A] focus:outline-none"
                />
              </label>

              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block text-xs text-[#66645E]">
                  Mensaje sobre transferencias bancarias
                </span>
                <textarea
                  rows={2}
                  value={effectiveSettings.transferNote}
                  onChange={(e) =>
                    updateDraft((prev) => ({ ...prev, transferNote: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] p-3 text-sm focus:border-[#53685A] focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5 sm:p-6">
            <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
              Cuentas para transferencia bancaria
            </h2>

            <div className="space-y-3">
              {effectiveSettings.bankAccounts.map((bank) => (
                <div
                  key={bank.id}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-3.5 sm:grid-cols-12 sm:items-center"
                >
                  <input
                    type="text"
                    value={bank.bankName}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        bankAccounts: prev.bankAccounts.map((b) =>
                          b.id === bank.id ? { ...b, bankName: e.target.value } : b
                        ),
                      }))
                    }
                    className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2.5 text-sm sm:col-span-3"
                  />
                  <select
                    value={bank.accountType}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        bankAccounts: prev.bankAccounts.map((b) =>
                          b.id === bank.id
                            ? {
                                ...b,
                                accountType: e.target.value as 'Ahorro' | 'Corriente',
                              }
                            : b
                        ),
                      }))
                    }
                    className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2 text-sm sm:col-span-2"
                  >
                    <option value="Ahorro">Ahorro</option>
                    <option value="Corriente">Corriente</option>
                  </select>
                  <input
                    type="text"
                    value={bank.accountNumber}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        bankAccounts: prev.bankAccounts.map((b) =>
                          b.id === bank.id ? { ...b, accountNumber: e.target.value } : b
                        ),
                      }))
                    }
                    className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2.5 tabular-nums text-sm sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={bank.holderName}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        bankAccounts: prev.bankAccounts.map((b) =>
                          b.id === bank.id ? { ...b, holderName: e.target.value } : b
                        ),
                      }))
                    }
                    className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2.5 text-sm sm:col-span-3"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          bankAccounts: prev.bankAccounts.filter((b) => b.id !== bank.id),
                        }))
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D5CD] text-[#66645E] hover:border-[#8A3B2E] hover:text-[#8A3B2E]"
                      aria-label={`Eliminar cuenta ${bank.bankName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 border-t border-[#E4E2DC] pt-4 sm:grid-cols-12">
              <input
                type="text"
                value={newBankName}
                onChange={(e) => setNewBankName(e.target.value)}
                placeholder="Nuevo banco"
                className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm sm:col-span-3"
              />
              <select
                value={newBankType}
                onChange={(e) => setNewBankType(e.target.value as 'Ahorro' | 'Corriente')}
                className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-2 text-sm sm:col-span-2"
              >
                <option value="Ahorro">Ahorro</option>
                <option value="Corriente">Corriente</option>
              </select>
              <input
                type="text"
                value={newBankNumber}
                onChange={(e) => setNewBankNumber(e.target.value)}
                placeholder="Número de cuenta"
                className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 tabular-nums text-sm sm:col-span-3"
              />
              <input
                type="text"
                value={newBankHolder}
                onChange={(e) => setNewBankHolder(e.target.value)}
                placeholder="Titular"
                className="h-9 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm sm:col-span-2"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newBankName.trim() || !newBankNumber.trim()) {
                    showNotice('error', 'Completa banco y número de cuenta.');
                    return;
                  }
                  const bank: BankAccount = {
                    id: `bank-${Date.now()}`,
                    bankName: newBankName.trim(),
                    accountType: newBankType,
                    accountNumber: newBankNumber.trim(),
                    holderName: newBankHolder.trim() || effectiveSettings.storeName,
                    active: true,
                  };
                  updateDraft((prev) => ({
                    ...prev,
                    bankAccounts: [...prev.bankAccounts, bank],
                  }));
                  setNewBankName('');
                  setNewBankNumber('');
                }}
                className="h-9 rounded-lg border border-[#53685A] px-3 text-xs font-medium text-[#53685A] hover:bg-[#EAEEE9] sm:col-span-2"
              >
                Agregar cuenta
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] p-5 sm:p-6">
            <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">
              Empresas de envío en El Salvador
            </h2>
            <div className="space-y-3">
              {effectiveSettings.carriers.map((carrier: Carrier) => (
                <div
                  key={carrier.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#2A2B28]">
                    <input
                      type="checkbox"
                      checked={carrier.active}
                      onChange={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          carriers: prev.carriers.map((c) =>
                            c.id === carrier.id ? { ...c, active: !c.active } : c
                          ),
                        }))
                      }
                      className="accent-[#53685A]"
                    />
                    <span>{carrier.name}</span>
                  </label>
                  <input
                    type="text"
                    value={carrier.estimatedTime}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        carriers: prev.carriers.map((c) =>
                          c.id === carrier.id
                            ? { ...c, estimatedTime: e.target.value }
                            : c
                        ),
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-xs sm:max-w-xs"
                    placeholder="Tiempo estimado"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#53685A] px-6 text-sm font-medium text-[#FBFAF7] hover:bg-[#435449] disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{busy ? 'Guardando...' : 'Guardar configuración'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
