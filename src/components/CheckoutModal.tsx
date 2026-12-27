import { useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, X } from 'lucide-react';
import { EL_SALVADOR_DEPARTMENTS } from '../data/defaults';
import {
  buildOrderWhatsappMessage,
  buildWhatsappUrl,
  formatCurrency,
} from '../lib/whatsapp';
import type { CartItem, Order, Product, StoreSettings } from '../types/store';

interface CheckoutModalProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onDismissPendingOrder: () => void;
  onConfirmOrder: (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status'>
  ) => Promise<Order>;
}

export function CheckoutModal({
  open,
  cart,
  products,
  settings,
  onClose,
  onDismissPendingOrder,
  onConfirmOrder,
}: CheckoutModalProps) {
  const activeCarriers = settings.carriers.filter((c) => c.active);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [department, setDepartment] = useState('Santa Ana');
  const [municipality, setMunicipality] = useState('Metapán');
  const [address, setAddress] = useState('');
  const [reference, setReference] = useState('');
  const [carrierId, setCarrierId] = useState(activeCarriers[0]?.id ?? 'pickup');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [waTapped, setWaTapped] = useState(false);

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

  const selectedCarrier =
    activeCarriers.find((c) => c.id === carrierId) ?? activeCarriers[0];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!customerName.trim()) {
      setError('Por favor escribe tu nombre completo.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 8) {
      setError('Ingresa un número de teléfono o WhatsApp válido (8 dígitos).');
      return;
    }
    if (!selectedCarrier?.isPickup && !address.trim()) {
      setError('Escribe la dirección exacta para coordinar el envío.');
      return;
    }
    if (entries.length === 0) {
      setError('Tu carrito está vacío.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onConfirmOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        department,
        municipality: municipality.trim() || department,
        address: selectedCarrier?.isPickup
          ? 'Retiro en Mercado Central de Metapán'
          : address.trim(),
        reference: reference.trim(),
        carrierId: selectedCarrier?.id ?? 'pickup',
        carrierName: selectedCarrier?.name ?? 'Retiro en tienda (Metapán)',
        shippingNote: selectedCarrier?.isPickup
          ? 'Sin costo de envío'
          : 'Costo de envío se paga al recibir el paquete',
        paymentMethod: 'Transferencia bancaria',
        bankName: 'Transfer365 (cuenta por WhatsApp)',
        subtotal,
        items: entries.map(({ item, product }) => ({
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
        })),
      });

      setConfirmedOrder(created);
    } catch {
      setError(
        'No pudimos guardar el pedido en este momento. Verifica tu conexión o envíanos el mensaje por WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setConfirmedOrder(null);
    setError('');
    setCopiedMsg(false);
    setWaTapped(false);
    onClose();
  };

  const handleMarkSentAndClose = () => {
    onDismissPendingOrder();
    handleResetAndClose();
  };

  const handleCopyMessage = async (order: Order) => {
    try {
      await navigator.clipboard.writeText(buildOrderWhatsappMessage(order));
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      setCopiedMsg(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2B28]/45 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
      onClick={confirmedOrder ? undefined : handleResetAndClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E2DC] px-5 py-4 sm:px-6">
          <h2
            id="checkout-title"
            className="font-display text-2xl font-semibold text-[#2A2B28] sm:text-3xl"
          >
            {confirmedOrder ? 'Último paso para confirmar' : 'Finalizar pedido'}
          </h2>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#66645E] hover:bg-[#ECEAE3] hover:text-[#2A2B28]"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {confirmedOrder ? (
            <div className="mx-auto flex max-w-xl flex-col items-center py-2 text-center">
              <CheckCircle2 className="h-14 w-14 text-[#1F8A4C]" aria-hidden="true" />
              <h3 className="mt-3 font-display text-3xl font-semibold text-[#2A2B28] sm:text-4xl">
                ¡Gracias, {confirmedOrder.customerName.split(' ')[0]}!
              </h3>

              {/* Large, high-contrast instruction box */}
              <div className="mt-5 w-full rounded-2xl border-2 border-[#53685A] bg-[#EAEEE9] p-5 text-center sm:p-6">
                <p className="text-lg font-bold text-[#2E4234] sm:text-2xl">
                  Pedido{' '}
                  <span className="tabular-nums underline decoration-[#53685A] underline-offset-4">
                    {confirmedOrder.orderNumber}
                  </span>{' '}
                  registrado
                </p>
                <p className="mt-3 text-base leading-relaxed font-medium text-[#2A2B28] sm:text-lg">
                  Para que tu pedido quede{' '}
                  <strong className="font-bold">debidamente confirmado</strong>,{' '}
                  <strong className="font-bold text-[#1F5C3A]">
                    envía este mensaje por WhatsApp
                  </strong>
                  . Te atenderemos rápidamente y te enviaremos el{' '}
                  <strong className="font-bold">número de cuenta de banco</strong> para que
                  realices tu pago.
                </p>
                <p className="mt-2.5 text-sm font-medium text-[#435449] sm:text-base">
                  Transferencia gratis desde cualquier banco por Transfer365.
                </p>
              </div>

              {/* Large, unmistakable direct WhatsApp link (never blocked by popup blockers) */}
              <a
                href={buildWhatsappUrl(
                  settings.whatsapp,
                  buildOrderWhatsappMessage(confirmedOrder)
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setWaTapped(true)}
                className="mt-5 inline-flex min-h-[68px] w-full items-center justify-center gap-3 rounded-xl bg-[#1F8A4C] px-6 py-4 text-lg font-bold text-white shadow-md transition-colors hover:bg-[#17703D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F8A4C] focus-visible:ring-offset-2 sm:text-xl"
              >
                <MessageCircle className="h-7 w-7 shrink-0" aria-hidden="true" />
                <span>Abrir WhatsApp y enviar pedido</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyMessage(confirmedOrder)}
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D8D5CD] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#2A2B28] transition-colors hover:border-[#53685A] hover:text-[#53685A]"
              >
                {copiedMsg ? (
                  <>
                    <Check className="h-4 w-4 text-[#1F8A4C]" aria-hidden="true" />
                    <span>Mensaje copiado para pegar en WhatsApp</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copiar mensaje del pedido</span>
                  </>
                )}
              </button>

              {/* Readable order summary */}
              <div className="mt-5 w-full rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-5 text-left">
                <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3 text-base sm:text-lg">
                  <span className="font-medium text-[#66645E]">Total de productos</span>
                  <span className="tabular-nums text-xl font-bold text-[#2A2B28]">
                    {formatCurrency(confirmedOrder.subtotal)}
                  </span>
                </div>
                <div className="mt-3 space-y-2 text-sm text-[#66645E] sm:text-base">
                  <p>
                    <strong className="font-semibold text-[#2A2B28]">Entrega:</strong>{' '}
                    {confirmedOrder.carrierName}
                  </p>
                  <p>
                    <strong className="font-semibold text-[#2A2B28]">Envío:</strong>{' '}
                    {confirmedOrder.shippingNote}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleMarkSentAndClose}
                  className={`inline-flex h-11 flex-1 items-center justify-center rounded-lg px-5 text-sm font-semibold transition-colors ${
                    waTapped
                      ? 'bg-[#53685A] text-[#FBFAF7] hover:bg-[#435449]'
                      : 'border border-[#D8D5CD] bg-[#FFFFFF] text-[#2A2B28] hover:border-[#53685A]'
                  }`}
                >
                  Ya envié mi mensaje por WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="inline-flex h-11 items-center justify-center rounded-lg px-4 text-sm font-medium text-[#66645E] hover:text-[#2A2B28]"
                >
                  Enviar después
                </button>
              </div>
              <p className="mt-2 text-xs text-[#66645E]">
                Si cierras ahora, tu pedido quedará guardado en el carrito para enviarlo cuando
                gustes.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Customer details */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2A2B28]">1. Tus datos</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-[#66645E]">Nombre completo</span>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ej. María López"
                      className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
                    />
                  </label>

                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-[#66645E]">Teléfono / WhatsApp</span>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Ej. 7892-6336"
                      className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-[#66645E]">Departamento</span>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
                    >
                      {EL_SALVADOR_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-[#66645E]">Municipio / Ciudad</span>
                    <input
                      type="text"
                      value={municipality}
                      onChange={(e) => setMunicipality(e.target.value)}
                      placeholder="Ej. Metapán"
                      className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
                    />
                  </label>
                </div>
              </div>

              {/* Step 2: Shipping method */}
              <div className="space-y-3 border-t border-[#E4E2DC] pt-5">
                <div>
                  <h3 className="text-sm font-semibold text-[#2A2B28]">
                    2. Entrega o empresa de envío
                  </h3>
                  <p className="mt-0.5 text-xs text-[#66645E]">
                    Con las empresas de transporte de El Salvador puedes pagar el costo del envío
                    al recibir tu paquete.
                  </p>
                </div>

                <div className="space-y-2">
                  {activeCarriers.map((carrier) => {
                    const selected = carrier.id === selectedCarrier?.id;
                    return (
                      <label
                        key={carrier.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-[#53685A] bg-[#EAEEE9]/60'
                            : 'border-[#E4E2DC] bg-[#FFFFFF] hover:border-[#C8C5BC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="carrier"
                          checked={selected}
                          onChange={() => setCarrierId(carrier.id)}
                          className="mt-1 accent-[#53685A]"
                        />
                        <div className="flex-1 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-[#2A2B28]">{carrier.name}</span>
                            <span className="text-xs text-[#66645E]">
                              {carrier.isPickup
                                ? 'Gratis en local'
                                : carrier.payShippingOnDelivery
                                ? 'Envío se paga al recibir'
                                : carrier.estimatedTime}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#66645E]">{carrier.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {!selectedCarrier?.isPickup && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <label className="block text-sm sm:col-span-2">
                      <span className="mb-1 block text-xs text-[#66645E]">
                        Dirección exacta o sucursal de retiro
                      </span>
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Colonia, calle, número de casa o agencia del transportista"
                        className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
                      />
                    </label>

                    <label className="block text-sm sm:col-span-2">
                      <span className="mb-1 block text-xs text-[#66645E]">
                        Punto de referencia (opcional)
                      </span>
                      <input
                        type="text"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        placeholder="Ej. Frente a farmacia, portón verde"
                        className="h-10 w-full rounded-lg border border-[#D8D5CD] bg-[#FFFFFF] px-3 text-sm text-[#2A2B28] focus:border-[#53685A] focus:outline-none focus:ring-1 focus:ring-[#53685A]"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Step 3: Bank Transfer ONLY (Transfer365) */}
              <div className="space-y-3 border-t border-[#E4E2DC] pt-5">
                <h3 className="text-sm font-semibold text-[#2A2B28]">
                  3. Transferencia por banco
                </h3>

                <div className="rounded-xl border border-[#53685A] bg-[#EAEEE9]/60 p-4 text-sm">
                  <p className="font-medium text-[#2A2B28]">Transferencia por banco</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#66645E]">
                    Al confirmar tu pedido te enviaremos los números de cuenta por WhatsApp para
                    realizar tu transferencia. No importa desde qué banco de El Salvador transfieras:
                    es gratis mediante <strong>Transfer365</strong>.
                  </p>
                </div>
              </div>

              {/* Order summary */}
              <div className="rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-4">
                <ul className="space-y-1.5 text-sm">
                  {entries.map(({ item, product }) => (
                    <li key={product.id} className="flex justify-between gap-2 text-[#66645E]">
                      <span>
                        {item.quantity}× {product.name}
                      </span>
                      <span className="tabular-nums text-[#2A2B28]">
                        {formatCurrency(product.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between border-t border-[#E4E2DC] pt-3">
                  <span className="text-sm font-medium text-[#2A2B28]">
                    Total a transferir
                  </span>
                  <span className="tabular-nums text-lg font-semibold text-[#53685A]">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                {!selectedCarrier?.isPickup && (
                  <p className="mt-1 text-xs text-[#66645E]">
                    El envío por {selectedCarrier?.name} se paga al recibir el paquete.
                  </p>
                )}
              </div>

              {error && (
                <p className="rounded-lg border border-[#D9B8B0] bg-[#FBF1EE] px-3 py-2 text-sm text-[#7D3A2D]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#53685A] px-5 text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449] disabled:opacity-60"
              >
                {submitting
                  ? 'Registrando pedido...'
                  : `Confirmar pedido · ${formatCurrency(subtotal)}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
