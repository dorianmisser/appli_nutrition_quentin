/**
 * Marques de nutrition sportive importées par défaut (npm run import:marques).
 * `slug` est la marque au format Open Food Facts (minuscules, tirets), `label` son nom affiché.
 * « gu » désigne aussi des desserts dans Open Food Facts : la marque sportive est « gu-energy ».
 */
export const SPORT_BRANDS: { slug: string; label: string }[] = [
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

/** « Science in Sport » → « science-in-sport », « Näak » → « naak ». */
export function brandSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function brandLabel(slug: string, fallback?: string): string {
  return SPORT_BRANDS.find((b) => b.slug === slug)?.label ?? fallback ?? slug;
}
