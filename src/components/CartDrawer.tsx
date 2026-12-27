import { useMemo, useState } from 'react';
import { Check, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { getSuggestedProducts } from '../lib/recommendations';
import {
  buildOrderWhatsappMessage,
  buildWhatsappUrl,
  formatCurrency,
} from '../lib/whatsapp';
import type { CartItem, Order, Product } from '../types/store';
import { ArtisanImage } from './ArtisanImage';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  pendingOrder: Order | null;
  whatsapp: string;
  onDismissPendingOrder: () => void;
  onClose: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onAddSuggested: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  pendingOrder,
  whatsapp,
  onDismissPendingOrder,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onAddSuggested,
  onSelectProduct,
  onProceedToCheckout,
}: CartDrawerProps) {
  const [addedId, setAddedId] = useState<string | null>(null);

  const entries = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          return { item, product };
        })
        .filter((entry): entry is { item: CartItem; product: Product } => entry !== null),
    [cart, products]
  );

  const suggestedProducts = useMemo(() => {
    const cartIds = entries.map((e) => e.product.id);
    const cartCategories = entries.map((e) => e.product.category);
    return getSuggestedProducts(products, cartIds, cartCategories, 4);
  }, [products, entries]);

  if (!open) return null;

  const subtotal = entries.reduce(
    (sum, { item, product }) => sum + product.price * item.quantity,
    0
  );

  const handleQuickAdd = (product: Product) => {
    onAddSuggested(product);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((current) => (current === product.id ? null : current));
    }, 1000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2A2B28]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E4E2DC] bg-[#FBFAF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E2DC] px-5 py-4">
          <h2 className="font-display text-2xl font-semibold text-[#2A2B28]">Tu carrito</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#66645E] hover:bg-[#ECEAE3] hover:text-[#2A2B28]"
            aria-label="Cerrar carrito"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {pendingOrder && (
            <div className="mb-5 rounded-2xl border-2 border-[#1F8A4C] bg-[#EDF7F0] p-4">
              <p className="text-base font-bold text-[#14532D]">
                ¡Falta enviar tu pedido {pendingOrder.orderNumber}!
              </p>
              <p className="mt-1 text-sm leading-snug text-[#1F3A2A]">
                Para confirmar tu pedido y recibir el número de cuenta bancaria (Transfer365),
                envía el mensaje por WhatsApp.
              </p>
              <a
                href={buildWhatsappUrl(whatsapp, buildOrderWhatsappMessage(pendingOrder))}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1F8A4C] px-4 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#17703D]"
              >
                <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Enviar pedido por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onDismissPendingOrder}
                className="mt-2 inline-flex h-8 w-full items-center justify-center text-xs font-medium text-[#365D45] underline decoration-[#98C5A8] underline-offset-2 hover:text-[#14532D]"
              >
                Ya envié mi mensaje (ocultar aviso)
              </button>
            </div>
          )}

          {entries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-2xl text-[#2A2B28]">Tu carrito está vacío</p>
              <p className="mt-2 max-w-xs text-sm text-[#66645E]">
                Explora el catálogo y agrega las artesanías que te gustaría pedir.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex h-10 items-center rounded-lg border border-[#D8D5CD] px-5 text-sm font-medium text-[#2A2B28] hover:border-[#53685A]"
              >
                Seguir viendo productos
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#E4E2DC]">
                {entries.map(({ item, product }) => (
                  <li key={product.id} className="flex gap-4 py-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E4E2DC] bg-[#ECEAE3]">
                      <ArtisanImage
                        src={product.imageUrl}
                        alt={product.name}
                        focus={product.imageFocus}
                        fallbackTitle={product.name}
                      />
                    </div>

                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg leading-snug font-semibold text-[#2A2B28]">
                            {product.name}
                          </h3>
                          <p className="text-xs text-[#66645E]">{product.category}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          className="rounded-md p-1 text-[#8A877F] hover:bg-[#ECEAE3] hover:text-[#2A2B28]"
                          aria-label={`Eliminar ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center gap-2 rounded-md border border-[#E4E2DC] bg-[#F6F5F1] px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(product.id, item.quantity - 1)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-[#2A2B28] hover:bg-[#ECEAE3]"
                            aria-label="Restar uno"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center tabular-nums text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= product.stock}
                            onClick={() => onUpdateQuantity(product.id, item.quantity + 1)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-[#2A2B28] hover:bg-[#ECEAE3] disabled:opacity-40"
                            aria-label="Sumar uno"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="tabular-nums text-sm font-semibold text-[#2A2B28]">
                          {formatCurrency(product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Cross-sell prompt & suggestions */}
              {suggestedProducts.length > 0 && (
                <div className="mt-6 border-t border-[#E4E2DC] pt-5">
                  <p className="font-display text-xl font-semibold text-[#2A2B28]">
                    ¿Te gustaría agregar algo más?
                  </p>
                  <p className="mt-0.5 text-xs text-[#66645E]">
                    Otros compradores también agregaron estos estilos
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {suggestedProducts.map((product) => {
                      const justAdded = addedId === product.id;
                      return (
                        <div
                          key={product.id}
                          className="flex flex-col overflow-hidden rounded-xl border border-[#E4E2DC] bg-[#FFFFFF]"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="group block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#53685A]"
                          >
                            <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
                              <ArtisanImage
                                src={product.imageUrl}
                                alt={product.name}
                                focus={product.imageFocus}
                                fallbackTitle={product.name}
                                className="transition-transform duration-300 group-hover:scale-[1.04]"
                              />
                            </div>
                            <p className="line-clamp-2 px-2.5 pt-2 font-display text-sm leading-tight font-semibold text-[#2A2B28]">
                              {product.name}
                            </p>
                          </button>

                          <div className="mt-auto flex items-center justify-between gap-1 px-2.5 pb-2.5 pt-2">
                            <span className="tabular-nums text-xs font-semibold text-[#53685A]">
                              {formatCurrency(product.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickAdd(product)}
                              aria-label={`Agregar ${product.name} al carrito`}
                              className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
                                justAdded
                                  ? 'bg-[#53685A] text-[#FBFAF7]'
                                  : 'border border-[#D8D5CD] bg-[#FBFAF7] text-[#2A2B28] hover:border-[#53685A] hover:text-[#53685A]'
                              }`}
                            >
                              {justAdded ? (
                                <Check className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Plus className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>{justAdded ? 'Listo' : 'Agregar'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {entries.length > 0 && (
          <div className="border-t border-[#E4E2DC] bg-[#F6F5F1] p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#66645E]">Subtotal de productos</span>
              <span className="tabular-nums text-lg font-semibold text-[#2A2B28]">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#66645E]">
              Pago por transferencia bancaria. Si eliges envío, su costo se paga al recibir el
              paquete con el transportista.
            </p>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#53685A] text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449]"
            >
              Continuar al pedido
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
