import { Clock, MapPin, MessageCircle, Store, Truck } from 'lucide-react';
import { buildWhatsappUrl } from '../lib/whatsapp';
import type { StoreSettings } from '../types/store';

interface ShippingAndLocationProps {
  settings: StoreSettings;
}

export function ShippingAndLocation({ settings }: ShippingAndLocationProps) {
  const activeCarriers = settings.carriers.filter((c) => c.active);
  const whatsappUrl = buildWhatsappUrl(
    settings.whatsapp,
    'Hola, Artesanías de Metapán, El Salvador (Catálogo Lipita). Quisiera consultar disponibilidad de envío o cómo llegar al local.'
  );

  return (
    <>
      <section
        id="envios"
        className="mx-auto max-w-6xl border-t border-[#E4E2DC] px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-semibold text-[#2A2B28] sm:text-4xl">
            Envíos y pagos
          </h2>
          <p className="mt-2 text-sm text-[#66645E] sm:text-base">
            Los productos se reservan y pagan por transferencia bancaria. El transporte hacia tu
            municipio se paga al recibir tu pedido.
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
          {activeCarriers.map((carrier) => (
            <div
              key={carrier.id}
              className="flex flex-col rounded-xl border border-[#E4E2DC] bg-[#FBFAF7] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-xl font-semibold text-[#2A2B28]">
                  {carrier.name}
                </h3>
                {carrier.isPickup ? (
                  <Store className="mt-1 h-4 w-4 shrink-0 text-[#53685A]" aria-hidden="true" />
                ) : (
                  <Truck className="mt-1 h-4 w-4 shrink-0 text-[#53685A]" aria-hidden="true" />
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#66645E]">
                {carrier.description}
              </p>
              <p className="mt-auto pt-4 text-xs text-[#66645E]">
                {carrier.estimatedTime}
                <span aria-hidden="true"> · </span>
                {carrier.isPickup
                  ? 'Sin costo de envío'
                  : 'Pago del transporte al recibir'}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="ubicacion"
        className="mx-auto max-w-6xl border-t border-[#E4E2DC] px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7] px-6 py-10 text-center sm:px-10 sm:py-12">
          <h2 className="font-display text-3xl font-semibold text-[#2A2B28] sm:text-4xl">
            Visítanos en Metapán
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#66645E] sm:text-base">
            Te atendemos personalmente para que puedas ver de cerca cada detalle y elegir tus
            productos y estilos favoritos con tranquilidad.
          </p>

          <div className="mx-auto mt-8 grid max-w-xl grid-cols-1 gap-6 text-sm sm:grid-cols-2">
            <div className="flex flex-col items-center gap-1.5">
              <MapPin className="h-5 w-5 text-[#53685A]" aria-hidden="true" />
              <span className="font-medium text-[#2A2B28]">Dirección</span>
              <span className="text-[#66645E]">{settings.location}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Clock className="h-5 w-5 text-[#53685A]" aria-hidden="true" />
              <span className="font-medium text-[#2A2B28]">Horario de atención</span>
              <span className="text-[#66645E]">{settings.schedule}</span>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-[#53685A] px-6 text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp +503 7892-6336</span>
          </a>
        </div>
      </section>
    </>
  );
}
