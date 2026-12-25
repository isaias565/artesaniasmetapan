import { ArrowDownRight, MessageCircle } from 'lucide-react';
import { BRAND_ASSETS, BRAND_SLOGAN } from '../data/defaults';
import { buildWhatsappUrl } from '../lib/whatsapp';
import { ArtisanImage, resolveAssetUrl } from './ArtisanImage';

interface HeroProps {
  whatsapp: string;
  onExploreCatalog: () => void;
}

export function Hero({ whatsapp, onExploreCatalog }: HeroProps) {
  const whatsappUrl = buildWhatsappUrl(
    whatsapp,
    'Hola, Artesanías de Metapán, El Salvador (Catálogo Lipita). Me gustaría conocer las piezas disponibles.'
  );

  return (
    <section
      id="inicio"
      className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 sm:pt-14 sm:pb-20 lg:px-8"
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <div className="mb-5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#FBFAF7] shadow-sm ring-1 ring-[#DFDCD4] sm:h-28 sm:w-28">
          <img
            src={resolveAssetUrl(BRAND_ASSETS.logo)}
            alt="Emblema de Artesanías de Metapán, El Salvador"
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.65] object-cover mix-blend-multiply"
          />
        </div>
        <h1
          className="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.08] font-semibold text-[#2A2B28]"
          style={{ textWrap: 'balance' }}
        >
          Artesanías de Metapán, El Salvador
        </h1>

        <p className="mt-2 font-display text-xl font-medium tracking-[0.04em] text-[#53685A] sm:text-2xl">
          {BRAND_SLOGAN}
        </p>

        <p className="mt-3 text-xs font-medium tracking-[0.06em] text-[#66645E] sm:text-sm">
          Mercado Central · Metapán, Santa Ana
        </p>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-[#66645E]">
          Barro natural, textiles en añil, cestería de palma y madera tallada por manos
          salvadoreñas. Pagos seguros por transferencia bancaria y envíos a todo el país.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onExploreCatalog}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#53685A] px-6 text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F5F1]"
          >
            <span>Ver catálogo</span>
            <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#D8D5CD] bg-[#FBFAF7] px-5 text-sm font-medium text-[#2A2B28] transition-colors hover:border-[#53685A] hover:text-[#53685A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53685A]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Escribir por WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Centered editorial hero frame — balanced 16:9 on desktop, 4:3 friendly on mobile */}
      <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#ECEAE3] sm:mt-12">
        <div className="aspect-[4/3] w-full sm:aspect-[16/9]">
          <ArtisanImage
            src={BRAND_ASSETS.hero}
            alt="Selección de artesanías salvadoreñas de barro, palma y textil añil sobre mesa de piedra"
            fallbackTitle="Artesanías de Metapán · Catálogo Lipita"
          />
        </div>
      </div>
    </section>
  );
}
