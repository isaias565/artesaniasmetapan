import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { formatCurrency } from '../lib/whatsapp';
import type { CategoryItem, Product } from '../types/store';
import { ArtisanImage } from './ArtisanImage';

const HOME_PAGE_SIZE = 8;
const CATEGORY_PAGE_SIZE = 25;

interface ProductGridProps {
  products: Product[];
  categories: CategoryItem[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

interface CollectionSummary {
  name: string;
  count: number;
  coverUrl: string;
  coverFocus?: Product['imageFocus'];
}

export function ProductGrid({
  products,
  categories,
  onSelectProduct,
  onAddToCart,
}: ProductGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [addedId, setAddedId] = useState<string | null>(null);
  const listAnchorRef = useRef<HTMLDivElement | null>(null);

  const activeProducts = useMemo(
    () => products.filter((product) => product.active),
    [products]
  );

  // Build ordered active category collections with 1 representative cover photo each
  const collections = useMemo<CollectionSummary[]>(() => {
    const grouped = new Map<string, Product[]>();
    for (const product of activeProducts) {
      const existing = grouped.get(product.category);
      if (existing) {
        existing.push(product);
      } else {
        grouped.set(product.category, [product]);
      }
    }

    const configuredOrder = categories
      .filter((c) => c.active && grouped.has(c.name))
      .map((c) => c.name);
    const extras = Array.from(grouped.keys()).filter(
      (name) => !configuredOrder.includes(name)
    );

    return [...configuredOrder, ...extras].map((name) => {
      const items = grouped.get(name) ?? [];
      const cover = items[0];
      return {
        name,
        count: items.length,
        coverUrl: cover?.imageUrl ?? '',
        coverFocus: cover?.imageFocus ?? 'center',
      };
    });
  }, [activeProducts, categories]);

  const visibleCategories = useMemo(
    () => ['Todas', ...collections.map((c) => c.name)],
    [collections]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeProducts.filter((product) => {
      if (selectedCategory !== 'Todas' && product.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        (product.materials ?? '').toLowerCase().includes(q)
      );
    });
  }, [activeProducts, selectedCategory, query]);

  const isHomeCatalog = selectedCategory === 'Todas' && query.trim() === '';
  const pageSize = isHomeCatalog ? HOME_PAGE_SIZE : CATEGORY_PAGE_SIZE;

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | 'ellipsis'> = [1];
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    if (start > 2) pages.push('ellipsis');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < totalPages - 1) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  const scrollToList = () => {
    window.setTimeout(() => {
      listAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const handleSelectCategory = (category: string, shouldScroll = false) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    if (shouldScroll) scrollToList();
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    scrollToList();
  };

  const handleResetFilters = () => {
    setSelectedCategory('Todas');
    setQuery('');
    setCurrentPage(1);
  };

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
      {/* Section Header */}
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <h2
          className="font-display text-3xl font-semibold text-[#2A2B28] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          Explora por colección
        </h2>
        <p className="mt-2 text-sm text-[#66645E] sm:text-base">
          Elige una categoría para ver solo ese grupo de estilos o navega nuestros productos por
          páginas desde tu celular.
        </p>
      </div>

      {/* Category Collection Cards (only shown on clean unfiltered home view) */}
      {isHomeCatalog && collections.length > 1 && (
        <div
          className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6"
          aria-label="Colecciones disponibles"
        >
          {collections.map((collection) => (
            <button
              key={collection.name}
              type="button"
              onClick={() => handleSelectCategory(collection.name, true)}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] text-left transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#53685A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
            >
              <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
                <ArtisanImage
                  src={collection.coverUrl}
                  alt={collection.name}
                  focus={collection.coverFocus}
                  fallbackTitle={collection.name}
                  className="transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-3">
                <p className="truncate font-display text-base font-semibold leading-tight text-[#2A2B28]">
                  {collection.name}
                </p>
                <p className="mt-0.5 tabular-nums text-xs text-[#66645E]">
                  {collection.count} {collection.count === 1 ? 'estilo' : 'estilos'}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Anchor for smooth jump when changing category or page */}
      <div
        ref={listAnchorRef}
        id="productos-lista"
        className="scroll-mt-20 pt-10 sm:pt-12"
      >
        {/* Clean toolbar: heading + count + search */}
        <div className="flex flex-col gap-4 border-b border-[#E4E2DC] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            {!isHomeCatalog && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#53685A] transition-colors hover:text-[#3E4F44] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ver todas las colecciones</span>
              </button>
            )}
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h3 className="font-display text-2xl font-semibold text-[#2A2B28] sm:text-3xl">
                {selectedCategory === 'Todas'
                  ? query.trim()
                    ? 'Resultados de búsqueda'
                    : 'Productos y estilos'
                  : selectedCategory}
              </h3>
              <span className="tabular-nums text-xs text-[#66645E] sm:text-sm">
                {filtered.length === 0
                  ? '0 productos'
                  : `${rangeStart}–${rangeEnd} de ${filtered.length} ${
                      filtered.length === 1 ? 'producto' : 'productos'
                    }`}
              </span>
            </div>
          </div>

          <label className="relative w-full md:w-72">
            <span className="sr-only">Buscar artesanía</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66645E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Buscar producto o estilo..."
              className="h-10 w-full rounded-lg border border-[#E4E2DC] bg-[#FBFAF7] pl-9 pr-9 text-sm text-[#2A2B28] placeholder:text-[#8A877F] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCurrentPage(1);
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[#66645E] hover:bg-[#ECEAE3] hover:text-[#2A2B28]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </label>
        </div>

        {/* Interactive Category Tabs (single horizontal scroll row on mobile) */}
        <div
          className="mt-4 flex items-center gap-1 overflow-x-auto rounded-lg bg-[#ECEAE3] p-1"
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
                onClick={() => handleSelectCategory(category, false)}
                className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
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

        {/* Grid / Empty state */}
        {filtered.length === 0 ? (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] px-6 py-12 text-center">
            <p className="font-display text-2xl font-medium text-[#2A2B28]">
              No encontramos productos
            </p>
            <p className="mt-2 text-sm text-[#66645E]">
              Prueba otra categoría o limpia la búsqueda para volver a las colecciones.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex h-10 items-center rounded-lg border border-[#D8D5CD] px-4 text-sm font-medium text-[#2A2B28] transition-colors hover:border-[#53685A] hover:text-[#53685A]"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {pageItems.map((product) => {
                const outOfStock = product.stock <= 0;
                const justAdded = addedId === product.id;

                return (
                  <article
                    key={product.id}
                    onClick={() => onSelectProduct(product)}
                    className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-[#ECEAE3]">
                      <ArtisanImage
                        src={product.imageUrl}
                        alt={product.name}
                        focus={product.imageFocus}
                        fallbackTitle={product.name}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#66645E] sm:text-xs">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {outOfStock ? 'Agotado' : `${product.stock} disp.`}
                        </span>
                      </div>

                      <h4 className="mt-1 line-clamp-2 font-display text-base leading-snug font-semibold text-[#2A2B28] sm:mt-1.5 sm:text-xl">
                        {product.name}
                      </h4>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-3 sm:pt-4">
                        <span className="tabular-nums text-sm font-semibold text-[#2A2B28] sm:text-base">
                          {formatCurrency(product.price)}
                        </span>

                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={(e) => handleQuickAdd(e, product)}
                          className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] sm:h-9 sm:gap-1.5 sm:px-3 ${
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
                              <span className="hidden sm:inline">Agregado</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">
                                {outOfStock ? 'Agotado' : 'Agregar'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Clean Prominent Pagination Bar */}
            {totalPages > 1 && (
              <nav
                aria-label="Páginas del catálogo"
                className="mt-12 flex flex-col items-center gap-5 border-t border-[#E4E2DC] pt-8"
              >
                <div className="flex w-full max-w-xl flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => handlePageChange(safePage - 1)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D8D5CD] bg-[#FBFAF7] px-5 text-sm font-semibold text-[#2A2B28] transition-colors hover:border-[#53685A] hover:text-[#53685A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    <span>Página anterior</span>
                  </button>

                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => handlePageChange(safePage + 1)}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#53685A] px-6 text-sm font-semibold text-[#FBFAF7] shadow-sm transition-colors hover:bg-[#435449] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F5F1] disabled:cursor-not-allowed disabled:bg-[#ECEAE3] disabled:text-[#8A877F] disabled:shadow-none sm:text-base"
                  >
                    <span>Siguiente página</span>
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {pageNumbers.map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1.5 text-sm text-[#8A877F]"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={item === safePage ? 'page' : undefined}
                        className={`inline-flex h-11 min-w-11 items-center justify-center rounded-lg px-3 tabular-nums text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] ${
                          item === safePage
                            ? 'bg-[#2A2B28] text-[#FBFAF7]'
                            : 'border border-[#E4E2DC] bg-[#FBFAF7] text-[#66645E] hover:border-[#53685A] hover:text-[#2A2B28]'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>

                <p className="tabular-nums text-xs text-[#66645E] sm:text-sm">
                  Página <strong className="font-semibold text-[#2A2B28]">{safePage}</strong> de{' '}
                  {totalPages} · Mostrando {rangeStart}–{rangeEnd} de {filtered.length} productos
                </p>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
