import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BRAND_ASSETS, BRAND_SLOGAN } from '../data/defaults';
import { resolveAssetUrl } from './ArtisanImage';

interface HeaderProps {
  storeName: string;
  cartCount: number;
  activeView: 'store' | 'admin';
  onNavigateView: (view: 'store' | 'admin', sectionId?: string) => void;
  onOpenCart: () => void;
}

export function Header({
  storeName,
  cartCount,
  activeView,
  onNavigateView,
  onOpenCart,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLink = (view: 'store' | 'admin', sectionId?: string) => {
    setMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E2DC] bg-[#F6F5F1]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-4 sm:h-[76px] sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Brand emblem + name and slogan */}
        <button
          type="button"
          onClick={() => handleLink('store', 'inicio')}
          className="flex min-w-0 shrink items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F5F1]"
          aria-label={`Ir al inicio de ${storeName}`}
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FBFAF7] ring-1 ring-[#DFDCD4] sm:h-14 sm:w-14">
            <img
              src={resolveAssetUrl(BRAND_ASSETS.logo)}
              alt={`Logo de ${storeName}`}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.65] object-cover mix-blend-multiply"
            />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-display text-base font-semibold tracking-tight text-[#2A2B28] sm:text-xl">
              {storeName}
            </span>
            <span className="truncate text-[11px] font-medium tracking-[0.04em] text-[#66645E]">
              {BRAND_SLOGAN}
            </span>
          </span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          className="hidden items-center gap-7 text-sm font-medium text-[#66645E] md:flex"
          aria-label="Navegación principal"
        >
          <button
            type="button"
            onClick={() => handleLink('store', 'catalogo')}
            className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors hover:text-[#2A2B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] ${
              activeView === 'store'
                ? 'border-transparent hover:border-[#53685A]'
                : 'border-transparent'
            }`}
          >
            Catálogo
          </button>
          <button
            type="button"
            onClick={() => handleLink('store', 'envios')}
            className="shrink-0 whitespace-nowrap border-b border-transparent pb-0.5 transition-colors hover:border-[#53685A] hover:text-[#2A2B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
          >
            Envíos
          </button>
          <button
            type="button"
            onClick={() => handleLink('store', 'ubicacion')}
            className="shrink-0 whitespace-nowrap border-b border-transparent pb-0.5 transition-colors hover:border-[#53685A] hover:text-[#2A2B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
          >
            Ubicación
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors hover:text-[#2A2B28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] ${
              activeView === 'admin'
                ? 'border-[#53685A] text-[#2A2B28]'
                : 'border-transparent'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Single primary action (Cart) + mobile menu trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#53685A] px-4 text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F5F1]"
            aria-label={`Abrir carrito (${cartCount} artículos)`}
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Carrito</span>
            {cartCount > 0 && (
              <span className="tabular-nums text-[#E5EBE5]">({cartCount})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DC] text-[#2A2B28] transition-colors hover:bg-[#ECEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] md:hidden"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down nav */}
      {menuOpen && (
        <nav
          className="border-t border-[#E4E2DC] bg-[#FBFAF7] px-4 py-3 md:hidden"
          aria-label="Navegación móvil"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            <button
              type="button"
              onClick={() => handleLink('store', 'catalogo')}
              className="flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium text-[#2A2B28] hover:bg-[#EAEEE9]"
            >
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => handleLink('store', 'envios')}
              className="flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium text-[#2A2B28] hover:bg-[#EAEEE9]"
            >
              Envíos en El Salvador
            </button>
            <button
              type="button"
              onClick={() => handleLink('store', 'ubicacion')}
              className="flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium text-[#2A2B28] hover:bg-[#EAEEE9]"
            >
              Ubicación en Metapán
            </button>
            <button
              type="button"
              onClick={() => handleLink('admin')}
              className="flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium text-[#53685A] hover:bg-[#EAEEE9]"
            >
              Panel de administración
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
