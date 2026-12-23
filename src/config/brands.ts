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
  { slug: 'tâ-energy', label: 'TA Energy' },
  { slug: 'mulebar', label: 'Mulebar' },
  { slug: 'meltonic', label: 'Meltonic' },
  { slug: 'punch-power', label: 'Punch Power' },
  { slug: 'stimium', label: 'Stimium' },
  { slug: 'apurna', label: 'Apurna' },
  { slug: 'nutrimuscle', label: 'Nutrimuscle' },
  { slug: 'eafit', label: 'EAFIT' },
  { slug: 'eric-favre', label: 'Eric Favre' },
  { slug: 'stc-nutrition', label: 'STC Nutrition' },
  { slug: 'krc-nutrition', label: 'KRC Nutrition' },
  { slug: 'biotech-usa', label: 'BioTech USA' },
  { slug: 'scitec-nutrition', label: 'Scitec Nutrition' },
  { slug: 'olimp-sport-nutrition', label: 'Olimp Sport Nutrition' },
  { slug: 'qnt', label: 'QNT' },
  { slug: 'ostrovit', label: 'OstroVit' },
  { slug: 'applied-nutrition', label: 'Applied Nutrition' },
  { slug: 'apurna', label: 'Apurna' },
  { slug: 'clif', label: 'Clif' },
  { slug: 'enervit', label: 'Enervit' },
  { slug: '6d-sports-nutrition', label: '6D Sports Nutrition' },
  { slug: 'atlet', label: 'Atlet' }, 
  { slug: 'barebells', label: 'Barebells' },
  { slug: 'grenade', label: 'Grenade' },
  { slug: 'quest-nutrition', label: 'Quest Nutrition' },
  { slug: 'lenny-larrys', label: 'Lenny & Larry\'s' },
  { slug: 'mars', label: 'Mars' }, 
  { slug: 'hydratis', label: 'Hydratis' },
  { slug: 'bolero-drink', label: 'Bolero Drink' },
  { slug: 'nocco', label: 'Nocco' },
  { slug: 'celsius', label: 'Celsius' },
  { slug: 'powerade', label: 'Powerade' },
  { slug: 'red-bull', label: 'Red Bull' },
  { slug: 'monster-energy', label: 'Monster Energy' },
  { slug: 'coca-cola', label: 'Coca-Cola' }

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
