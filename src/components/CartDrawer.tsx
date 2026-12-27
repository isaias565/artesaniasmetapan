import { Minus, Plus, Trash2, X } from 'lucide-react';
import { formatCurrency } from '../lib/whatsapp';
import type { CartItem, Product } from '../types/store';
import { ArtisanImage } from './ArtisanImage';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const entries = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { item, product };
    })
    .filter((entry): entry is { item: CartItem; product: Product } => entry !== null);

  const subtotal = entries.reduce(
    (sum, { item, product }) => sum + product.price * item.quantity,
    0
  );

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
          )}
        </div>

        {entries.length > 0 && (
          <div className="border-t border-[#E4E2DC] bg-[#F6F5F1] p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#66645E]">Subtotal de artesanías</span>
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
