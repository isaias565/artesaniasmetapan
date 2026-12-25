export type UserRole = 'owner' | 'seller' | 'none';

export interface CategoryItem {
  id: string;
  name: string;
  order: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  categoryId?: string;
  price: number;
  stock: number;
  active: boolean;
  description: string;
  materials: string;
  dimensions: string;
  imageUrl: string;
  imageFocus?: 'center' | 'top' | 'bottom';
  createdAt: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type OrderStatus =
  | 'Pendiente'
  | 'Confirmado'
  | 'Enviado'
  | 'Entregado'
  | 'Cancelado';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt?: string;
  updatedBy?: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  department: string;
  municipality: string;
  address: string;
  reference: string;
  carrierId: string;
  carrierName: string;
  shippingNote: string;
  paymentMethod: 'Transferencia bancaria';
  bankName: string;
  subtotal: number;
  items: OrderItem[];
  trackingNumber?: string;
  notes?: string;
}

export interface Carrier {
  id: string;
  name: string;
  description: string;
  payShippingOnDelivery: boolean;
  active: boolean;
  estimatedTime: string;
  isPickup?: boolean;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountType: 'Ahorro' | 'Corriente';
  accountNumber: string;
  holderName: string;
  active: boolean;
}

export interface StoreSettings {
  storeName: string;
  location: string;
  schedule: string;
  whatsapp: string;
  developerName: string;
  developerWhatsapp: string;
  transferNote: string;
  carriers: Carrier[];
  bankAccounts: BankAccount[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface StaffMember {
  id: string;
  email: string;
  displayName: string;
  role: 'owner' | 'seller';
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}
