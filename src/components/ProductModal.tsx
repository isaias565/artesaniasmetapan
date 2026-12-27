import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { getSuggestedProducts } from '../lib/recommendations';
import {
  buildProductInquiryMessage,
  buildWhatsappUrl,
  formatCurrency,
} from '../lib/whatsapp';
import type { Product } from '../types/store';
import { ArtisanImage } from './ArtisanImage';

interface ProductModalProps {
  product: Product;
  allProducts: Product[];
  whatsapp: string;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductModal({
  product,
  allProducts,
  whatsapp,
  onClose,
  onAddToCart,
  onSelectProduct,
}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [addedSuggestedId, setAddedSuggestedId] = useState<string | null>(null);
  const dialogScrollRef = useRef<HTMLDivElement | null>(null);
  const outOfStock = product.stock <= 0;

  useEffect(() => {
    setQuantity(1);
    dialogScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const suggestedProducts = useMemo(
    () => getSuggestedProducts(allProducts, [product.id], [product.category], 4),
    [allProducts, product.id, product.category]
  );

  const inquiryUrl = buildWhatsappUrl(whatsapp, buildProductInquiryMessage(product));

  const handleAdd = () => {
    if (outOfStock) return;
    onAddToCart(product, quantity);
    onClose();
  };

  const handleQuickAddSuggested = (event: React.MouseEvent, item: Product) => {
    event.stopPropagation();
    if (item.stock <= 0) return;
    onAddToCart(item, 1);
    setAddedSuggestedId(item.id);
    window.setTimeout(() => {
      setAddedSuggestedId((current) => (current === item.id ? null : current));
    }, 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2B28]/45 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogScrollRef}
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex h-0 justify-end overflow-visible">
          <button
            type="button"
            onClick={onClose}
            className="mr-3 mt-3 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E2DC] bg-[#FBFAF7]/95 text-[#2A2B28] shadow-sm hover:bg-[#ECEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
            aria-label="Cerrar detalle"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary product detail split */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-square w-full bg-[#ECEAE3] md:h-full md:min-h-[380px] md:aspect-auto">
            <ArtisanImage
              src={product.imageUrl}
              alt={product.name}
              focus={product.imageFocus}
              fallbackTitle={product.name}
            />
          </div>

          <div className="flex flex-col p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs text-[#66645E]">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {outOfStock ? 'Agotado' : `${product.stock} disponibles`}
              </span>
            </div>

            <h2
              id="product-modal-title"
              className="mt-2 font-display text-3xl leading-tight font-semibold text-[#2A2B28]"
            >
              {product.name}
            </h2>

            <p className="mt-2 tabular-nums text-xl font-semibold text-[#53685A]">
              {formatCurrency(product.price)}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[#66645E]">
              {product.description}
            </p>

            <dl className="mt-5 space-y-2 border-t border-[#E4E2DC] pt-4 text-sm">
              {product.materials && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#66645E]">Material</dt>
                  <dd className="text-right font-medium text-[#2A2B28]">{product.materials}</dd>
                </div>
              )}
              {product.dimensions && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#66645E]">Medidas</dt>
                  <dd className="text-right font-medium text-[#2A2B28]">{product.dimensions}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-[#66645E]">Pago</dt>
                <dd className="text-right font-medium text-[#2A2B28]">Transferencia bancaria</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3 pt-2">
              {!outOfStock && (
                <div className="flex items-center justify-between rounded-lg border border-[#E4E2DC] bg-[#F6F5F1] px-3 py-2">
                  <span className="text-sm text-[#66645E]">Cantidad</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D8D5CD] bg-[#FBFAF7] text-[#2A2B28] hover:bg-[#ECEAE3]"
                      aria-label="Disminuir cantidad"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center tabular-nums text-sm font-medium">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D8D5CD] bg-[#FBFAF7] text-[#2A2B28] hover:bg-[#ECEAE3]"
                      aria-label="Aumentar cantidad"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] ${
                  outOfStock
                    ? 'cursor-not-allowed bg-[#ECEAE3] text-[#8A877F]'
                    : 'bg-[#53685A] text-[#FBFAF7] hover:bg-[#435449]'
                }`}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>
                  {outOfStock
                    ? 'Sin existencias'
                    : `Agregar · ${formatCurrency(product.price * quantity)}`}
                </span>
              </button>

              <a
                href={inquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] text-sm font-medium text-[#2A2B28] transition-colors hover:border-[#53685A] hover:text-[#53685A]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Cross-sell suggestions */}
        {suggestedProducts.length > 0 && (
          <div className="border-t border-[#E4E2DC] bg-[#F6F5F1] px-5 py-6 sm:px-7">
            <div className="mb-4">
              <h3 className="font-display text-2xl font-semibold text-[#2A2B28]">
                También te puede gustar
              </h3>
              <p className="text-xs text-[#66645E] sm:text-sm">
                Otros estilos recomendados para complementar tu pedido
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {suggestedProducts.map((item) => {
                const justAdded = addedSuggestedId === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectProduct(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectProduct(item);
                      }
                    }}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] text-left transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#53685A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
                      <ArtisanImage
                        src={item.imageUrl}
                        alt={item.name}
                        focus={item.imageFocus}
                        fallbackTitle={item.name}
                        className="transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-2.5">
                      <p className="line-clamp-2 font-display text-sm leading-snug font-semibold text-[#2A2B28]">
                        {item.name}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-1.5 pt-2">
                        <span className="tabular-nums text-xs font-semibold text-[#53685A]">
                          {formatCurrency(item.price)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleQuickAddSuggested(e, item)}
                          aria-label={`Agregar ${item.name} al carrito`}
                          className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
                            justAdded
                              ? 'bg-[#53685A] text-[#FBFAF7]'
                              : 'border border-[#D8D5CD] bg-[#FFFFFF] text-[#2A2B28] hover:border-[#53685A] hover:text-[#53685A]'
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
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
