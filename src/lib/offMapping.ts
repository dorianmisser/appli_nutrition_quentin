import { brandLabel, brandSlug } from '../config/brands';
import { detectProductType, parseServing, refineType } from '../config/productTypes';

/** Produit tel que renvoyé par l'API de recherche d'Open Food Facts (v2). */
export interface OffProduct {
  code?: string;
  product_name?: string;
  brands?: string;
  brands_tags?: string[];
  categories_tags?: string[];
  serving_size?: string;
  image_url?: string;
  nutrition_grade_fr?: string;
  nutriments?: Record<string, number | string | undefined>;
}

export interface ProductDoc {
  code: string;
  productName: string;
  brands: string[];
  brandName: string;
  productType: string;
  categoriesTags: string[];
  nutritionGradeFr?: string;
  servingSize?: string;
  imageUrl?: string;
  nutriments: Record<string, number>;
  servingNutriments: Record<string, number>;
}

const num = (value: unknown): number | undefined => {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
};

const compact = (obj: Record<string, number | undefined>) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Record<string, number>;

/**
 * Convertit un produit Open Food Facts en document de la collection products.
 * Renvoie null si le produit n'a ni nom ni glucides : inutilisable pour un plan.
 */
export function mapOffProduct(raw: OffProduct, queriedBrand: string): ProductDoc | null {
  const name = raw.product_name?.trim();
  const n = raw.nutriments ?? {};
  const carbs100 = num(n.carbohydrates_100g);
  if (!raw.code || !name || carbs100 === undefined) return null;

  const tagSlugs = (raw.brands_tags ?? []).map(brandSlug);
  const textSlugs = (raw.brands ?? '').split(',').map(brandSlug);
  const brands = [...new Set([queriedBrand, ...tagSlugs, ...textSlugs].filter(Boolean))];
  const categories = (raw.categories_tags ?? []).map((c) => c.toLowerCase());
  const serving = parseServing(raw.serving_size);
  const grade = raw.nutrition_grade_fr && /^[a-e]$/.test(raw.nutrition_grade_fr) ? raw.nutrition_grade_fr : undefined;

  return {
    code: raw.code,
    productName: name,
    brands,
    brandName: brandLabel(queriedBrand, raw.brands?.split(',')[0]?.trim()),
    productType: refineType(detectProductType(name, categories), serving, carbs100),
    categoriesTags: categories,
    nutritionGradeFr: grade,
    servingSize: raw.serving_size,
    imageUrl: raw.image_url,
    nutriments: compact({
      energyKcal100g: num(n['energy-kcal_100g']),
      proteins100g: num(n.proteins_100g),
      carbohydrates100g: carbs100,
      sugars100g: num(n.sugars_100g),
      fat100g: num(n.fat_100g),
      sodium100g: num(n.sodium_100g),
      caffeine100g: num(n.caffeine_100g),
    }),
    servingNutriments: compact({
      carbohydrates: num(n.carbohydrates_serving),
      sodium: num(n.sodium_serving),
      caffeine: num(n.caffeine_serving),
      proteins: num(n.proteins_serving),
    }),
  };
}

/**
 * Open Food Facts contient souvent plusieurs fiches pour un même produit (codes-barres différents).
 * On garde une fiche par nom et par marque : celle qui a le plus de valeurs renseignées.
 */
export function dedupe(products: ProductDoc[]): ProductDoc[] {
  const score = (p: ProductDoc) =>
    Object.keys(p.nutriments).length + Object.keys(p.servingNutriments).length * 2 + (p.servingSize ? 1 : 0) + (p.imageUrl ? 1 : 0);
  const best = new Map<string, ProductDoc>();
  for (const p of products) {
    const key = `${p.brands[0]}|${p.productName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
    const current = best.get(key);
    if (!current || score(p) > score(current)) best.set(key, p);
  }
  return [...best.values()];
}
