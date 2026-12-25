import { BRAND_ASSETS, BRAND_SLOGAN } from '../data/defaults';
import { resolveAssetUrl } from './ArtisanImage';
import { buildWhatsappUrl } from '../lib/whatsapp';
import type { StoreSettings } from '../types/store';

interface FooterProps {
  settings: StoreSettings;
  onNavigateView: (view: 'store' | 'admin', sectionId?: string) => void;
}

export function Footer({ settings, onNavigateView }: FooterProps) {
  const storeWa = buildWhatsappUrl(
    settings.whatsapp,
    'Hola, Artesanías de Metapán, El Salvador (Catálogo Lipita). Necesito información sobre sus artesanías.'
  );
  const devWa = buildWhatsappUrl(
    settings.developerWhatsapp,
    'Hola, worldwebconnect. Vi la tienda de Artesanías de Metapán, El Salvador y me gustaría información sobre un sitio web.'
  );

  return (
    <footer className="border-t border-[#E4E2DC] bg-[#F1EFE9]">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-12 text-center sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-2">
          <div className="mb-1 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[#FBFAF7] ring-1 ring-[#DFDCD4] sm:h-24 sm:w-24">
            <img
              src={resolveAssetUrl(BRAND_ASSETS.logo)}
              alt={`Logo de ${settings.storeName}`}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.65] object-cover mix-blend-multiply"
            />
          </div>
          <span className="font-display text-2xl font-semibold text-[#2A2B28]">
            {settings.storeName}
          </span>
          <span className="text-xs font-medium tracking-[0.06em] text-[#53685A]">
            {BRAND_SLOGAN}
          </span>
        </div>

        <p className="mt-3 max-w-md text-sm text-[#66645E]">{settings.location}</p>
        <p className="mt-1 text-xs text-[#66645E]">{settings.schedule}</p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm text-[#66645E]">
          <button
            type="button"
            onClick={() => onNavigateView('store', 'catalogo')}
            className="hover:text-[#2A2B28]"
          >
            Catálogo
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('store', 'envios')}
            className="hover:text-[#2A2B28]"
          >
            Envíos
          </button>
          <a
            href={storeWa}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#2A2B28]"
          >
            WhatsApp +503 7892-6336
          </a>
          <button
            type="button"
            onClick={() => onNavigateView('admin')}
            className="hover:text-[#53685A]"
          >
            Panel admin
          </button>
        </div>

        <div className="mt-8 w-full max-w-md border-t border-[#DFDCD4] pt-6 text-xs text-[#66645E]">
          <p>
            Este sitio web es desarrollado por{' '}
            <a
              href={devWa}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#2A2B28] underline decoration-[#53685A]/50 underline-offset-4 transition-colors hover:text-[#53685A]"
            >
              {settings.developerName}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
