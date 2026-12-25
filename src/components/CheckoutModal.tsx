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
  onConfirmOrder,
}: CheckoutModalProps) {
  const activeCarriers = settings.carriers.filter((c) => c.active);
  const activeBanks = settings.bankAccounts.filter((b) => b.active);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [department, setDepartment] = useState('Santa Ana');
  const [municipality, setMunicipality] = useState('Metapán');
  const [address, setAddress] = useState('');
  const [reference, setReference] = useState('');
  const [carrierId, setCarrierId] = useState(activeCarriers[0]?.id ?? 'pickup');
  const [bankId, setBankId] = useState(activeBanks[0]?.id ?? '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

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
  const selectedBank = activeBanks.find((b) => b.id === bankId) ?? activeBanks[0];

  const handleCopyAccount = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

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
        bankName: selectedBank?.bankName ?? 'Transferencia bancaria',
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
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2B28]/45 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
      onClick={handleResetAndClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E2DC] bg-[#FBFAF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E2DC] px-5 py-4 sm:px-6">
          <h2
            id="checkout-title"
            className="font-display text-2xl font-semibold text-[#2A2B28]"
          >
            {confirmedOrder ? 'Pedido registrado' : 'Finalizar pedido'}
          </h2>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#66645E] hover:bg-[#ECEAE3] hover:text-[#2A2B28]"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {confirmedOrder ? (
            <div className="mx-auto flex max-w-lg flex-col items-center py-4 text-center">
              <CheckCircle2 className="h-12 w-12 text-[#53685A]" aria-hidden="true" />
              <h3 className="mt-3 font-display text-3xl font-semibold text-[#2A2B28]">
                Gracias, {confirmedOrder.customerName.split(' ')[0]}
              </h3>
              <p className="mt-1.5 text-sm text-[#66645E]">
                Tu pedido{' '}
                <strong className="tabular-nums text-[#2A2B28]">
                  {confirmedOrder.orderNumber}
                </strong>{' '}
                ha sido guardado.
              </p>

              <div className="mt-6 w-full rounded-xl border border-[#E4E2DC] bg-[#F6F5F1] p-4 text-left text-sm">
                <div className="flex justify-between border-b border-[#E4E2DC] pb-2">
                  <span className="text-[#66645E]">Subtotal de artesanías</span>
                  <span className="tabular-nums font-semibold text-[#2A2B28]">
                    {formatCurrency(confirmedOrder.subtotal)}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-[#66645E]">
                  <p>
                    <strong className="font-medium text-[#2A2B28]">Pago:</strong> Transferencia
                    bancaria ({confirmedOrder.bankName})
                  </p>
                  <p>
                    <strong className="font-medium text-[#2A2B28]">Entrega:</strong>{' '}
                    {confirmedOrder.carrierName}
                  </p>
                  <p className="text-xs">{confirmedOrder.shippingNote}</p>
                </div>
              </div>

              <a
                href={buildWhatsappUrl(
                  settings.whatsapp,
                  buildOrderWhatsappMessage(confirmedOrder)
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#53685A] px-5 text-sm font-medium text-[#FBFAF7] transition-colors hover:bg-[#435449]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Enviar pedido y comprobante por WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="mt-3 inline-flex h-10 items-center justify-center px-4 text-sm font-medium text-[#66645E] hover:text-[#2A2B28]"
              >
                Volver a la tienda
              </button>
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

              {/* Step 3: Bank Transfer ONLY */}
              <div className="space-y-3 border-t border-[#E4E2DC] pt-5">
                <div>
                  <h3 className="text-sm font-semibold text-[#2A2B28]">
                    3. Pago por transferencia bancaria
                  </h3>
                  <p className="mt-0.5 text-xs text-[#66645E]">{settings.transferNote}</p>
                </div>

                <div className="space-y-2">
                  {activeBanks.map((bank) => {
                    const selected = bank.id === selectedBank?.id;
                    const isCopied = copiedId === bank.id;
                    return (
                      <div
                        key={bank.id}
                        onClick={() => setBankId(bank.id)}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-[#53685A] bg-[#EAEEE9]/60'
                            : 'border-[#E4E2DC] bg-[#FFFFFF] hover:border-[#C8C5BC]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="bank"
                            checked={selected}
                            onChange={() => setBankId(bank.id)}
                            className="mt-1 accent-[#53685A]"
                          />
                          <div className="text-sm">
                            <p className="font-medium text-[#2A2B28]">
                              {bank.bankName} · Cuenta de {bank.accountType.toLowerCase()}
                            </p>
                            <p className="tabular-nums text-xs text-[#66645E]">
                              {bank.accountNumber} · {bank.holderName}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleCopyAccount(bank.id, bank.accountNumber);
                          }}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#D8D5CD] bg-[#FBFAF7] px-2.5 text-xs font-medium text-[#2A2B28] hover:border-[#53685A]"
                          aria-label={`Copiar número de cuenta de ${bank.bankName}`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#53685A]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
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
