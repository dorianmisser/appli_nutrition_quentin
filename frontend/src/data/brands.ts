/**
 * Marques de nutrition sportive proposées quand la base produits ne répond pas (même liste que src/config/brands.ts de l'API).
 * `slug` suit le format des brands_tags d'Open Food Facts (minuscules, tirets), utilisé pour filtrer l'API.
 * L'athlète peut ajouter une marque absente de la liste.
 */
export interface Brand {
  slug: string;
  label: string;
}

export const BRANDS: Brand[] = [
  { slug: 'overstims', label: 'Overstims' },
  { slug: 'maurten', label: 'Maurten' },
  { slug: 'isostar', label: 'Isostar' },
  { slug: 'powerbar', label: 'PowerBar' },
  { slug: 'aptonia', label: 'Aptonia' },
  { slug: 'baouw', label: 'Baouw' },
  { slug: 'naak', label: 'Näak' },
  { slug: 'science-in-sport', label: 'SIS' },
  { slug: 'gu-energy', label: 'GU' },
  { slug: 'high5', label: 'High5' },
  { slug: 'ta-energy', label: 'TA Energy' },
  { slug: 'mulebar', label: 'Mulebar' },
  { slug: 'meltonic', label: 'Meltonic' },
  { slug: 'punch-power', label: 'Punch Power' },
  { slug: 'stimium', label: 'Stimium' },
  { slug: 'apurna', label: 'Apurna' },
];

/** « Näak » → « naak », « TA Energy » → « ta-energy ». */
export function brandSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function brandLabel(slug: string): string {
  return BRANDS.find((b) => b.slug === slug)?.label ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
