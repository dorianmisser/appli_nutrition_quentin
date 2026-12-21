/**
 * Type d'un produit (gel, boisson, barre…), déduit à l'import de ses catégories puis de son nom :
 * dans Open Food Facts, les produits de marques sportives ont souvent des catégories vides.
 */
export type ProductType = 'gel' | 'bar' | 'chew' | 'drink' | 'food' | 'electrolyte' | 'recovery';

const RULES: [RegExp, ProductType][] = [
  [/r[ée]cup|recovery|\brego\b|whey|prot[ée]in|protéiné/i, 'recovery'],
  [/[ée]lectrolyt|elektrolyt|hydration tab|powertabs|pastille|comprim[ée]|\btabs?\b|\bsel\b|\bsalt\b|bicarb/i, 'electrolyte'],
  [/\bgels?\b|(^|\s)caf \d+|energiegel|sportgel|pur[ée]e|compote|fruit pulp|\bp[âa]te de fruit/i, 'gel'],
  [/chews?|gommes?|gummies|\bblocks?\b|bonbon/i, 'chew'],
  [/boisson|drink|\bmix\b|isotoni|hydrixir|poudre|powder|sports-drinks|boissons/i, 'drink'],
  [/barres?\b|\bbars?\b|riegel|nougat|\bsolid\b|g[âa]teau|cake|energy-bars|barras?/i, 'bar'],
];

export function detectProductType(name: string, categories: string[] = []): ProductType {
  const haystack = `${categories.join(' ')} ${name}`;
  for (const [pattern, type] of RULES) if (pattern.test(haystack)) return type;
  return 'food';
}

/**
 * Corrige les cas que le nom ne suffit pas à trancher : un petit volume liquide très sucré
 * (60 ml) est un gel isotonique, pas une boisson.
 */
export function refineType(type: ProductType, serving: { amount: number; unit: 'g' | 'ml' } | null, carbs100: number): ProductType {
  const smallSweetLiquid = serving?.unit === 'ml' && serving.amount <= 100 && carbs100 >= 25;
  if (smallSweetLiquid && (type === 'food' || type === 'drink' || type === 'electrolyte')) return 'gel';
  return type;
}

/** Lit « 1 sachet (40 g) », « 60.0g », « 2 x 25 cl »… et renvoie une quantité en g ou ml. */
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
