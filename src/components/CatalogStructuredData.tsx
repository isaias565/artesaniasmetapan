import { useEffect } from 'react';
import type { CategoryItem, Product, StoreSettings } from '../types/store';

interface CatalogStructuredDataProps {
  products: Product[];
  categories: CategoryItem[];
  settings: StoreSettings;
}

const SCRIPT_ID = 'catalog-jsonld-structured-data';

function toAbsoluteUrl(rawUrl: string, origin: string): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
    return rawUrl;
  }
  if (rawUrl.startsWith('data:')) {
    return '';
  }
  return `${origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
}

export function CatalogStructuredData({
  products,
  categories,
  settings,
}: CatalogStructuredDataProps) {
  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${window.location.pathname}`;

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;

    const activeProducts = products.filter((p) => p.active);
    const activeCategories = categories.filter((c) => c.active);

    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${settings.storeName} — Catálogo Lipita`,
      description:
        'Catálogo de productos y estilos artesanales hechos en Metapán, El Salvador. Envíos por Cargo Expreso, Forza Delivery y C807 Express.',
      url: canonicalUrl,
      numberOfItems: activeProducts.length,
      about: {
        '@type': 'Store',
        name: settings.storeName,
        alternateName: 'Catálogo Lipita',
        telephone: `+${settings.whatsapp.replace(/\D/g, '')}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: settings.location,
          addressLocality: 'Metapán',
          addressRegion: 'Santa Ana',
          addressCountry: 'SV',
        },
        knowsAbout: activeCategories.map((c) => c.name),
      },
      itemListElement: activeProducts.map((product, index) => {
        const absImage = toAbsoluteUrl(product.imageUrl, origin);
        return {
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Product',
            name: product.name,
            description: product.description,
            category: product.category,
            ...(product.materials ? { material: product.materials } : {}),
            ...(absImage ? { image: absImage } : {}),
            sku: product.id,
            brand: {
              '@type': 'Brand',
              name: settings.storeName,
            },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'USD',
              price: product.price.toFixed(2),
              availability:
                product.stock > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              url: canonicalUrl,
              seller: {
                '@type': 'Organization',
                name: settings.storeName,
              },
              areaServed: {
                '@type': 'Country',
                name: 'El Salvador',
              },
            },
          },
        };
      }),
    };

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData);

    return () => {
      const existing = document.getElementById(SCRIPT_ID);
      if (existing) existing.remove();
    };
  }, [products, categories, settings]);

  return null;
}
