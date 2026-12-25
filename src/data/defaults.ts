import type { Product, StoreSettings, Order } from '../types/store';

export const BRAND_SLOGAN = 'Catálogo Lipita';

export const BRAND_ASSETS = {
  logo: '/src/assets/images/artesanias_lipita_logo_1797834955692.jpg',
  hero: '/assets/aistudio/image_9ec5638e.png',
};

export const CATEGORIES: string[] = [
  'Cerámica',
  'Textiles',
  'Cestería',
  'Madera',
  'Recuerdos',
  'Decoración',
];

export const EL_SALVADOR_DEPARTMENTS: string[] = [
  'Ahuachapán',
  'Cabañas',
  'Chalatenango',
  'Cuscatlán',
  'La Libertad',
  'La Paz',
  'La Unión',
  'Morazán',
  'San Miguel',
  'San Salvador',
  'San Vicente',
  'Santa Ana',
  'Sonsonate',
  'Usulután',
];

export const NEW_UPLOADED_PRODUCTS: Product[] = [
  {
    id: 'prod-metapan-1',
    name: 'Vestidos típicos bordados de niña',
    category: 'Textiles',
    price: 15,
    stock: 3,
    active: true,
    description:
      'Vestidos típicos bordados "El Salvador" con encaje y detalles florales en colores amarillo, azul y blanco. (Borrador: edita precio, tallas y stock en Admin).',
    materials: 'Tela fresca de algodón, encaje y bordado',
    dimensions: 'Editar tallas disponibles',
    imageUrl: '/assets/aistudio/image_f6ad04ed.png',
    imageFocus: 'center',
    createdAt: '2026-12-25T12:37:01.000Z',
  },
  {
    id: 'prod-metapan-2',
    name: 'Tazas de barro pintadas a mano',
    category: 'Cerámica',
    price: 5,
    stock: 6,
    active: true,
    description:
      'Tazas y pocillos de cerámica artesanal pintados a mano en relieve con diseños en azul, celeste, naranja y rosado. (Borrador: edita precio y stock en Admin).',
    materials: 'Barro horneado y pintura artesanal',
    dimensions: 'Editar capacidad / medidas',
    imageUrl: '/assets/aistudio/image_e7711e41.png',
    imageFocus: 'center',
    createdAt: '2026-12-25T12:37:02.000Z',
  },
  {
    id: 'prod-metapan-3',
    name: 'Vestido negro bordado de girasoles',
    category: 'Textiles',
    price: 25,
    stock: 2,
    active: true,
    description:
      'Vestido típico negro con bordado de girasoles y leyenda "El Salvador" en el escote y ruedo. (Borrador: edita precio, tallas y stock en Admin).',
    materials: 'Tela de algodón con bordado artesanal',
    dimensions: 'Editar tallas disponibles',
    imageUrl: '/assets/aistudio/image_30af8333.png',
    imageFocus: 'top',
    createdAt: '2026-12-25T12:37:03.000Z',
  },
  {
    id: 'prod-metapan-4',
    name: 'Llaveros artesanales de tamal',
    category: 'Recuerdos',
    price: 2.5,
    stock: 10,
    active: true,
    description:
      'Llaveros típicos salvadoreños en miniatura con forma de tamal envuelto y amarrado a mano. (Borrador: edita precio y stock en Admin).',
    materials: 'Pasta moldeada, pintura brillante, amarre y argolla metálica',
    dimensions: 'Editar medida aproximada',
    imageUrl: '/assets/aistudio/image_4fc05a7a.png',
    imageFocus: 'center',
    createdAt: '2026-12-25T12:37:04.000Z',
  },
  {
    id: 'prod-metapan-5',
    name: 'Vestido típico amarillo bordado',
    category: 'Textiles',
    price: 18,
    stock: 3,
    active: true,
    description:
      'Vestido típico en tono amarillo con encajes, lazo en la cintura y flores bordadas en colores vivos con la leyenda "El Salvador". (Borrador: edita precio, tallas y stock en Admin).',
    materials: 'Tela fresca de algodón, encaje, cinta y bordado',
    dimensions: 'Editar tallas disponibles',
    imageUrl: '/assets/aistudio/image_40fbd3ba.png',
    imageFocus: 'top',
    createdAt: '2026-12-25T12:38:45.000Z',
  },
  {
    id: 'prod-metapan-6',
    name: 'Llaveros de cuero tipo sandalia',
    category: 'Recuerdos',
    price: 3,
    stock: 12,
    active: true,
    description:
      'Llaveros artesanales en miniatura grabados "EL SALVADOR" con correas de cuero en varios colores y remache metálico. (Borrador: edita precio y stock en Admin).',
    materials: 'Cuero grabado, remache y argolla metálica',
    dimensions: 'Editar medida aproximada',
    imageUrl: '/assets/aistudio/image_8ca13ada.png',
    imageFocus: 'center',
    createdAt: '2026-12-25T12:38:46.000Z',
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  ...NEW_UPLOADED_PRODUCTS,
  {
    id: 'prod-1',
    name: 'Jarra y cuenco de barro alisado',
    category: 'Cerámica',
    price: 28,
    stock: 6,
    active: true,
    description:
      'Conjunto moldeado a mano en barro natural con baño mate en tono hueso. Ideal para servir agua fresca o café, o como pieza serena para la mesa.',
    materials: 'Barro natural y esmalte mineral mate',
    dimensions: 'Jarra 17 cm · Cuenco 11 cm diámetro',
    imageUrl: '/src/assets/images/prod_ceramica_barro_1797834959320.jpg',
    imageFocus: 'center',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'prod-2',
    name: 'Camino de mesa en telar de añil',
    category: 'Textiles',
    price: 34,
    stock: 5,
    active: true,
    description:
      'Tejido en telar tradicional de algodón con franjas teñidas en añil suave y crudo natural. Terminado con flecos anudados a mano.',
    materials: 'Algodón hilado y tinte natural de añil',
    dimensions: '180 × 35 cm',
    imageUrl: '/src/assets/images/prod_textil_anil_1797834959545.jpg',
    imageFocus: 'center',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'prod-3',
    name: 'Cesta tejida de palma y tule',
    category: 'Cestería',
    price: 18,
    stock: 9,
    active: true,
    description:
      'Cesta artesanal con tejido en espiga de fibras naturales secadas al sol. Práctica para organizar el hogar, panera o centro de mesa.',
    materials: 'Palma natural y tule trenzado',
    dimensions: '22 cm diámetro × 13 cm alto',
    imageUrl: '/src/assets/images/prod_cesteria_palma_1797834959064.jpg',
    imageFocus: 'center',
    createdAt: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 'prod-4',
    name: 'Cuenco tallado en madera de cedro',
    category: 'Madera',
    price: 24,
    stock: 4,
    active: true,
    description:
      'Tallado a mano en madera de cedro salvadoreño con acabado natural al aceite vegetal. Incluye cuchara del mismo tono.',
    materials: 'Madera de cedro y aceite mineral natural',
    dimensions: '16 cm diámetro · Cuchara 19 cm',
    imageUrl: '/src/assets/images/prod_madera_tallada_1797834959317.jpg',
    imageFocus: 'center',
    createdAt: '2026-12-04T10:00:00.000Z',
  },
];

export const INITIAL_SETTINGS: StoreSettings = {
  storeName: 'Artesanías de Metapán, El Salvador',
  location: 'Mercado Central de la Ciudad de Metapán, Santa Ana, El Salvador',
  schedule: 'Lunes a domingo · 8:00 a. m. a 5:00 p. m.',
  whatsapp: '50378926336',
  developerName: 'worldwebconnect',
  developerWhatsapp: '50370963727',
  transferNote:
    'Transferencia por banco: luego de confirmar tu pedido te enviaremos los números de cuenta por WhatsApp. No importa el banco, en El Salvador es gratis por medio de Transfer365.',
  carriers: [
    {
      id: 'pickup',
      name: 'Retiro en tienda (Metapán)',
      description: 'Recoge tu pedido sin costo en el Mercado Central de Metapán.',
      payShippingOnDelivery: false,
      active: true,
      estimatedTime: 'Disponible el mismo día tras confirmar',
      isPickup: true,
    },
    {
      id: 'envio-nacional',
      name: 'Envío a nivel nacional',
      description:
        'Envío por medio de empresas locales (Cargo Expreso, Forza Delivery o C807 Express). Pagas el transporte al recibir el producto.',
      payShippingOnDelivery: true,
      active: true,
      estimatedTime: '1 a 3 días hábiles',
    },
  ],
  bankAccounts: [
    {
      id: 'bank-1',
      bankName: 'Banco Agrícola',
      accountType: 'Ahorro',
      accountNumber: 'Configurar número en Admin',
      holderName: 'Artesanías de Metapán, El Salvador',
      active: true,
    },
    {
      id: 'bank-2',
      bankName: 'Banco Cuscatlán',
      accountType: 'Ahorro',
      accountNumber: 'Configurar número en Admin',
      holderName: 'Artesanías de Metapán, El Salvador',
      active: true,
    },
  ],
};

export const INITIAL_ORDERS: Order[] = [];
