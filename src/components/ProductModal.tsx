import { useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import {
  buildProductInquiryMessage,
  buildWhatsappUrl,
  formatCurrency,
} from '../lib/whatsapp';
import type { Product } from '../types/store';
import { ArtisanImage } from './ArtisanImage';

interface ProductModalProps {
  product: Product;
  whatsapp: string;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductModal({
  product,
  whatsapp,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);
  const outOfStock = product.stock <= 0;

  const inquiryUrl = buildWhatsappUrl(whatsapp, buildProductInquiryMessage(product));

  const handleAdd = () => {
    if (outOfStock) return;
    onAddToCart(product, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2B28]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[92vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E2DC] bg-[#FBFAF7]/90 text-[#2A2B28] hover:bg-[#ECEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
          aria-label="Cerrar detalle"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-square w-full bg-[#ECEAE3] md:h-full md:aspect-auto">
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
    </div>
  );
}
