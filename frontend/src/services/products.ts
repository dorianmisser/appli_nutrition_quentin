import { brandLabel } from '../data/brands';
import { CATALOGUE } from '../data/catalogue';
import type { Product, ProductType } from '../domain/types';

/** Forme d'un produit renvoyé par GET /api/products (modèle Mongoose src/models/Product.ts). */
interface ApiProduct {
  code: string;
  productName?: string;
  brands?: string[];
  brandName?: string;
  productType?: string;
  categoriesTags?: string[];
  servingSize?: string;
  imageUrl?: string;
  nutriments?: {
    carbohydrates100g?: number;
    sodium100g?: number;
    proteins100g?: number;
    caffeine100g?: number;
  };
  /** Valeurs par portion indiquées par la marque (en g), prioritaires sur le calcul depuis 100 g. */
  servingNutriments?: { carbohydrates?: number; sodium?: number; caffeine?: number; proteins?: number };
}

export interface BrandSummary {
  slug: string;
  label: string;
  count: number;
}

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

const TYPE_BY_TAG: [RegExp, ProductType][] = [
  [/gel/, 'gel'],
  [/recovery|recuperation|protein|proteine/, 'recovery'],
  [/drink|boisson|isotoni/, 'drink'],
  [/bar|barre/, 'bar'],
  [/salt|electrolyt|sel/, 'electrolyte'],
];

const DEFAULT_SERVING: Record<ProductType, { amount: number; unit: 'g' | 'ml' }> = {
  gel: { amount: 40, unit: 'g' },
  bar: { amount: 50, unit: 'g' },
  chew: { amount: 30, unit: 'g' },
  drink: { amount: 500, unit: 'ml' },
  food: { amount: 50, unit: 'g' },
  electrolyte: { amount: 1, unit: 'g' },
  recovery: { amount: 50, unit: 'g' },
};

export function productTypeFromTags(tags: string[] = []): ProductType {
  for (const [pattern, type] of TYPE_BY_TAG) if (tags.some((t) => pattern.test(t))) return type;
  return 'food';
}

/** Lit « 500 ml », « 40g », « 2 x 25 cl »… et renvoie une quantité en g ou ml. */
export function parseServing(text: string | undefined): { amount: number; unit: 'g' | 'ml' } | null {
  if (!text) return null;
  const match = text.toLowerCase().replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2];
  if (unit === 'kg') return { amount: value * 1000, unit: 'g' };
  if (unit === 'g') return { amount: value, unit: 'g' };
  if (unit === 'cl') return { amount: value * 10, unit: 'ml' };
  if (unit === 'l') return { amount: value * 1000, unit: 'ml' };
  return { amount: value, unit: 'ml' };
}

const PRODUCT_TYPES: ProductType[] = ['gel', 'bar', 'chew', 'drink', 'food', 'electrolyte', 'recovery'];

export function fromApi(api: ApiProduct): Product {
  const type = PRODUCT_TYPES.includes(api.productType as ProductType)
    ? (api.productType as ProductType)
    : productTypeFromTags(api.categoriesTags);
  const serving = parseServing(api.servingSize) ?? DEFAULT_SERVING[type];
  const per100 = (value?: number) => ((value ?? 0) * serving.amount) / 100;
  const perServing = (servingValue: number | undefined, value100: number | undefined) => servingValue ?? per100(value100);
  const n = api.nutriments ?? {};
  const s = api.servingNutriments ?? {};
  return {
    id: `off-${api.code}`,
    name: api.productName?.trim() || `Produit ${api.code}`,
    brand: api.brandName ?? (api.brands?.[0] ? brandLabel(api.brands[0]) : undefined),
    brandSlug: api.brands?.[0],
    type,
    servingLabel: `${Math.round(serving.amount * 10) / 10} ${serving.unit}`,
    carbsG: Math.round(perServing(s.carbohydrates, n.carbohydrates100g)),
    sodiumMg: Math.round(perServing(s.sodium, n.sodium100g) * 1000),
    caffeineMg: Math.round(perServing(s.caffeine, n.caffeine100g) * 1000),
    // Boisson en poudre (portion en grammes) : on compte un bidon de 500 ml par portion.
    fluidMl: type === 'drink' ? (serving.unit === 'ml' ? serving.amount : 500) : 0,
    proteinG: Math.round(perServing(s.proteins, n.proteins100g)),
    tastes: [],
    source: 'api',
    imageUrl: api.imageUrl,
  };
}

/** Marques présentes dans la base produits, les plus fournies d'abord. null si l'API ne répond pas. */
export async function fetchBrands(signal?: AbortSignal): Promise<BrandSummary[] | null> {
  try {
    const response = await fetch(`${API_BASE}/api/products/brands`, { signal });
    if (!response.ok) return null;
    return ((await response.json()) as { brands: BrandSummary[] }).brands;
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    return null;
  }
}

/** Tous les produits d'une marque (100 au plus), triés par nom. null si l'API ne répond pas. */
export async function fetchBrandProducts(slug: string, signal?: AbortSignal): Promise<Product[] | null> {
  try {
    const response = await fetch(`${API_BASE}/api/products?brand=${encodeURIComponent(slug)}&limit=100`, { signal });
    if (!response.ok) return null;
    const body = (await response.json()) as { results: ApiProduct[] };
    const products = body.results.map(fromApi);
    products.forEach(rememberProduct);
    return products;
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    return null;
  }
}

export interface ProductSearch {
  products: Product[];
  apiAvailable: boolean;
}

function searchCatalogue(query: string, type?: ProductType): Product[] {
  const q = query.trim().toLowerCase();
  return CATALOGUE.filter((p) => (!type || p.type === type) && (!q || p.name.toLowerCase().includes(q)));
}

export async function searchProducts(
  query: string,
  type?: ProductType,
  signal?: AbortSignal,
  brands: string[] = [],
): Promise<ProductSearch> {
  // Le catalogue générique n'a pas de marque : il n'apparaît pas quand on filtre par marque.
  const local = brands.length ? [] : searchCatalogue(query, type);
  try {
    const params = new URLSearchParams({ limit: '40' });
    if (query.trim()) params.set('q', query.trim());
    if (brands.length) params.set('brand', brands.join(','));
    const response = await fetch(`${API_BASE}/api/products?${params}`, { signal });
    if (!response.ok) throw new Error(String(response.status));
    const body = (await response.json()) as { results: ApiProduct[] };
    const remote = body.results
      .map(fromApi)
      .filter((p) => !type || p.type === type)
      // Si l'API ne connaît pas encore le paramètre brand, on filtre ici.
      .filter((p) => !brands.length || (p.brandSlug !== undefined && brands.includes(p.brandSlug)));
    remote.forEach(rememberProduct);
    return { products: [...local, ...remote], apiAvailable: true };
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    return { products: local, apiAvailable: false };
  }
}

// Les produits de l'API mis en favoris sont gardés en local pour construire un plan hors ligne.
const CACHE_KEY = 'chtri:product-cache';

function readCache(): Record<string, Product> {
  try {
    return JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? '{}') as Record<string, Product>;
  } catch {
    return {};
  }
}

export function rememberProduct(product: Product): void {
  if (product.source !== 'api') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ ...readCache(), [product.id]: product }));
  } catch {
    /* stockage indisponible */
  }
}

export function resolveProducts(ids: string[]): Product[] {
  const cache = readCache();
  return ids
    .map((id) => CATALOGUE.find((p) => p.id === id) ?? cache[id])
    .filter((p): p is Product => Boolean(p));
}

export function findProduct(id: string): Product | undefined {
  return resolveProducts([id])[0];
}
