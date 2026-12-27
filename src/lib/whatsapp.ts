import type { Order, Product } from '../types/store';

function cleanPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 8) {
    return `503${digits}`;
  }
  return digits;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const cleaned = cleanPhone(phone);
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryMessage(product: Product): string {
  return `Hola, Artesanías de Metapán, El Salvador (Catálogo Lipita). Me interesa el producto "${product.name}" (${formatCurrency(
    product.price
  )}). ¿Sigue disponible?`;
}

export function buildOrderWhatsappMessage(order: Order): string {
  const lines = order.items.map(
    (item) => `- ${item.quantity}x ${item.name} (${formatCurrency(item.price * item.quantity)})`
  );

  const shippingLine = order.carrierName.toLowerCase().includes('retiro')
    ? `Entrega: ${order.carrierName} (Gratis)`
    : `Envío por: ${order.carrierName} (${order.shippingNote})`;

  return [
    `Hola, Artesanías de Metapán, El Salvador (Catálogo Lipita). Acabo de registrar el pedido ${order.orderNumber}:`,
    '',
    ...lines,
    '',
    `Subtotal de artesanías: ${formatCurrency(order.subtotal)}`,
    'Pago de productos: Transferencia por banco (Transfer365)',
    shippingLine,
    '',
    `Cliente: ${order.customerName}`,
    `Teléfono: ${order.customerPhone}`,
    `Destino: ${order.municipality}, ${order.department}`,
    `Dirección: ${order.address}`,
    order.reference ? `Referencia: ${order.reference}` : '',
    '',
    'Por favor compárteme los números de cuenta para realizar la transferencia y enviar el comprobante.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCustomerUpdateMessage(order: Order): string {
  const tracking = order.trackingNumber
    ? `\nNúmero de guía (${order.carrierName}): ${order.trackingNumber}`
    : '';
  return `Hola ${order.customerName}, te escribimos de Artesanías de Metapán, El Salvador (Catálogo Lipita) sobre tu pedido ${order.orderNumber}. Estado actual: ${order.status}.${tracking}`;
}
