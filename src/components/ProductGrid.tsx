import { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { formatCurrency } from '../lib/whatsapp';
import type { CategoryItem, Product } from '../types/store';
import { ArtisanImage } from './ArtisanImage';

interface ProductGridProps {
  products: Product[];
  categories: CategoryItem[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductGrid({
  products,
  categories,
  onSelectProduct,
  onAddToCart,
}: ProductGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [query, setQuery] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);

  const visibleCategories = useMemo(() => {
    const present = new Set(products.filter((p) => p.active).map((p) => p.category));
    const configured = categories
      .filter((c) => c.active && present.has(c.name))
      .map((c) => c.name);
    const extra = Array.from(present).filter((name) => !configured.includes(name));
    return ['Todas', ...configured, ...extra];
  }, [products, categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      if (!product.active) return false;
      if (selectedCategory !== 'Todas' && product.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, query]);

  const handleQuickAdd = (event: React.MouseEvent, product: Product) => {
    event.stopPropagation();
    if (product.stock <= 0) return;
    onAddToCart(product);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((current) => (current === product.id ? null : current));
    }, 1200);
  };

  return (
    <section
      id="catalogo"
      className="mx-auto max-w-6xl border-t border-[#E4E2DC] px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <h2 className="font-display text-3xl font-semibold text-[#2A2B28] sm:text-4xl">
          Catálogo de piezas
        </h2>
        <p className="mt-2 text-sm text-[#66645E] sm:text-base">
          Cada pieza es elaborada de forma artesanal y su existencia se actualiza desde nuestro puesto
          en Metapán.
        </p>
      </div>

      {/* Centered toolbar: search + interactive category tabs */}
      <div className="mx-auto mt-8 flex max-w-4xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <div
          className="flex w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-[#ECEAE3] p-1 sm:w-auto sm:justify-start"
          role="tablist"
          aria-label="Filtrar por categoría"
        >
          {visibleCategories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? 'bg-[#FBFAF7] text-[#2A2B28] shadow-sm'
                    : 'text-[#66645E] hover:text-[#2A2B28]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <label className="relative w-full sm:w-64">
          <span className="sr-only">Buscar artesanía</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66645E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pieza..."
            className="h-10 w-full rounded-lg border border-[#E4E2DC] bg-[#FBFAF7] pl-9 pr-3 text-sm text-[#2A2B28] placeholder:text-[#8A877F] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="mx-auto mt-12 max-w-md rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] px-6 py-12 text-center">
          <p className="font-display text-2xl font-medium text-[#2A2B28]">
            No encontramos piezas
          </p>
          <p className="mt-2 text-sm text-[#66645E]">
            Prueba otra categoría o limpia la búsqueda para ver toda la colección.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Todas');
              setQuery('');
            }}
            className="mt-5 inline-flex h-10 items-center rounded-lg border border-[#D8D5CD] px-4 text-sm font-medium text-[#2A2B28] hover:border-[#53685A]"
          >
            Mostrar todo
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {filtered.map((product) => {
            const outOfStock = product.stock <= 0;
            const justAdded = addedId === product.id;

            return (
              <article
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] transition-transform duration-200 hover:-translate-y-0.5"
              >
                {/* Uniform mobile-centered square frame */}
                <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
                  <ArtisanImage
                    src={product.imageUrl}
                    alt={product.name}
                    focus={product.imageFocus}
                    fallbackTitle={product.name}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#66645E]">
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {outOfStock ? 'Agotado' : `${product.stock} disp.`}
                    </span>
                  </div>

                  <h3 className="mt-1.5 line-clamp-2 font-display text-xl leading-snug font-semibold text-[#2A2B28]">
                    {product.name}
                  </h3>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <span className="tabular-nums text-base font-semibold text-[#2A2B28]">
                      {formatCurrency(product.price)}
                    </span>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={(e) => handleQuickAdd(e, product)}
                      className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] ${
                        outOfStock
                          ? 'cursor-not-allowed bg-[#ECEAE3] text-[#8A877F]'
                          : justAdded
                          ? 'bg-[#53685A] text-[#FBFAF7]'
                          : 'border border-[#D8D5CD] bg-[#FFFFFF] text-[#2A2B28] hover:border-[#53685A] hover:text-[#53685A]'
                      }`}
                      aria-label={`Agregar ${product.name} al carrito`}
                    >
                      {justAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Agregado</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{outOfStock ? 'Agotado' : 'Agregar'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
