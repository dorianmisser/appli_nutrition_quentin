/**
 * Import des produits de marques de nutrition sportive depuis l'API d'Open Food Facts vers MongoDB.
 * Plus léger que l'import du fichier complet : seules les marques demandées sont récupérées.
 *
 * Usage (à la racine, MONGODB_URI lu dans .env) :
 *   npm run import:marques                      → toutes les marques de src/config/brands.ts
 *   npm run import:marques -- maurten overstims → seulement ces marques
 *
 * Open Food Facts limite la recherche à environ 10 requêtes par minute : le script attend entre
 * deux requêtes et réessaie quand le service répond « trop de demandes ». Comptez 2 à 5 minutes.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { SPORT_BRANDS, brandSlug } from '../src/config/brands';
import { dedupe, mapOffProduct, type OffProduct, type ProductDoc } from '../src/lib/offMapping';
import { Product } from '../src/models/Product';

const API = 'https://world.openfoodfacts.org/api/v2/search';
const FIELDS = 'code,product_name,brands,brands_tags,categories_tags,serving_size,image_url,nutrition_grade_fr,nutriments';
const PAGE_SIZE = 100;
const PAUSE_MS = 7000;
const USER_AGENT = 'CHTRI-Coaching/0.1 (https://github.com/dorianmisser/appli_nutrition_quentin)';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchPage(brand: string, page: number): Promise<{ count: number; products: OffProduct[] }> {
  const url = `${API}?brands_tags=${encodeURIComponent(brand)}&fields=${FIELDS}&page_size=${PAGE_SIZE}&page=${page}`;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.ok) return (await response.json()) as { count: number; products: OffProduct[] };
    if (response.status === 429 || response.status >= 500) {
      const wait = 15000 * attempt;
      console.log(`  Open Food Facts est saturé (${response.status}), nouvel essai dans ${wait / 1000} s…`);
      await sleep(wait);
      continue;
    }
    throw new Error(`Réponse ${response.status} pour la marque ${brand}`);
  }
  throw new Error(`Open Food Facts ne répond pas pour la marque ${brand}. Relancez l'import plus tard.`);
}

async function importBrand(brand: string): Promise<number> {
  const collected: ProductDoc[] = [];
  let page = 1;
  let total = 0;
  do {
    const result = await fetchPage(brand, page);
    total = result.count;
    for (const raw of result.products) {
      const doc = mapOffProduct(raw, brand);
      if (doc) collected.push(doc);
    }
    page += 1;
    await sleep(PAUSE_MS);
  } while ((page - 1) * PAGE_SIZE < total);

  const products = dedupe(collected);
  if (products.length) {
    await Product.bulkWrite(
      products.map((p) => ({ updateOne: { filter: { code: p.code }, update: { $set: p }, upsert: true } })),
      { ordered: false },
    );
  }
  console.log(`${brand} : ${total} fiches dans Open Food Facts, ${products.length} produits enregistrés.`);
  return products.length;
}

async function main(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI manquant : renseignez-le dans le fichier .env à la racine.');
  const requested = process.argv.slice(2).map(brandSlug).filter(Boolean);
  const brands = requested.length ? requested : SPORT_BRANDS.map((b) => b.slug);

  await mongoose.connect(uri);
  console.log(`Import de ${brands.length} marque(s) vers ${mongoose.connection.name}…`);
  let total = 0;
  const empty: string[] = [];
  for (const brand of brands) {
    try {
      const count = await importBrand(brand);
      total += count;
      if (count === 0) empty.push(brand);
    } catch (error) {
      console.error(`${brand} : ${(error as Error).message}`);
      empty.push(brand);
    }
  }
  console.log(`Terminé : ${total} produits enregistrés.`);
  if (empty.length) console.log(`Sans produit importé : ${empty.join(', ')}. Vérifiez l'orthographe ou relancez plus tard.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Échec de l\'import :', error);
  await mongoose.disconnect();
  process.exit(1);
});
