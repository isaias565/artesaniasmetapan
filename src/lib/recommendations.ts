import type { Product } from '../types/store';

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Returns deterministic, relevant in-stock product suggestions.
 * Prioritizes items from preferredCategories first, then adds variety from other categories.
 */
export function getSuggestedProducts(
  allProducts: Product[],
  excludeIds: Iterable<string>,
  preferredCategories: string[],
  limit = 4
): Product[] {
  const excluded = new Set(excludeIds);
  const preferred = new Set(preferredCategories);
  const seedKey = Array.from(excluded).sort().join('|');
  const seed = hashSeed(seedKey || 'default');

  const candidates = allProducts.filter(
    (product) => product.active && product.stock > 0 && !excluded.has(product.id)
  );

  if (candidates.length <= limit) {
    return candidates;
  }

  const sameCategory = candidates.filter((p) => preferred.has(p.category));
  const otherCategories = candidates.filter((p) => !preferred.has(p.category));

  const rotate = (list: Product[], offset: number): Product[] => {
    if (list.length <= 1) return list;
    const idx = offset % list.length;
    return [...list.slice(idx), ...list.slice(0, idx)];
  };

  const orderedSame = rotate(sameCategory, seed);
  const orderedOther = rotate(otherCategories, seed + 7);

  // Balance: up to 3 from same category + at least 1 complementary from another category when possible
  const result: Product[] = [];
  const maxSame = orderedOther.length > 0 && limit >= 4 ? Math.max(1, limit - 1) : limit;

  for (const item of orderedSame) {
    if (result.length >= maxSame) break;
    result.push(item);
  }
  for (const item of orderedOther) {
    if (result.length >= limit) break;
    result.push(item);
  }
  for (const item of orderedSame) {
    if (result.length >= limit) break;
    if (!result.some((existing) => existing.id === item.id)) {
      result.push(item);
    }
  }

  return result;
}
