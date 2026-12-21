import { describe, expect, it } from 'vitest';
import { detectProductType } from '../config/productTypes';
import { dedupe, mapOffProduct, type OffProduct } from '../lib/offMapping';

/** Extraits réels de l'API Open Food Facts (décembre 2026), raccourcis aux champs utilisés. */
const maurten: OffProduct[] = [
  { code: '73193753', product_name: 'Solid C 160', brands: 'Maurten', brands_tags: ['Maurten'], serving_size: '55 g',
    nutriments: { carbohydrates_100g: 72.73, carbohydrates_serving: 40, sodium_100g: 1.127, sodium_serving: 0.62 } },
  { code: '73204008', product_name: 'Solid C160', brands: 'Maurten', brands_tags: ['Maurten'], serving_size: '1 sachet (55 g)',
    nutriments: { carbohydrates_100g: 76.73, carbohydrates_serving: 42.2, sodium_100g: 0.4545, sodium_serving: 0.25, proteins_100g: 4.7 } },
  { code: '7350008410329', product_name: 'Drink mix 320', brands: 'Maurten', brands_tags: ['Maurten'], serving_size: '83 g',
    nutriments: { carbohydrates_100g: 94, carbohydrates_serving: 78, sodium_100g: 0.295, sodium_serving: 0.245 } },
  { code: '73160748', product_name: 'Maurten Gel 100 Caf 100', brands: 'Maurten', brands_tags: ['Maurten'], categories_tags: ['de:Energiegel'],
    serving_size: '1 portion (40 g)', nutriments: { carbohydrates_100g: 62.5, carbohydrates_serving: 25, caffeine_100g: 0.25, caffeine_serving: 0.1 } },
  { code: '7350008410220', product_name: 'Caf 100', brands: 'Maurten', brands_tags: ['Maurten'], serving_size: '1 sachet (40 g)',
    nutriments: { carbohydrates_100g: 62.5, carbohydrates_serving: 25 } },
  { code: '73204084', product_name: 'Maurten Gel 100', brands: 'Maurten', brands_tags: ['Maurten'], nutriments: {} },
];

const sis: OffProduct[] = [
  { code: '5025324009664', product_name: 'Beta Fuel', brands: 'Science in sport', brands_tags: ['Science in sport'], serving_size: '60 ml',
    nutriments: { carbohydrates_100g: 66.67, carbohydrates_serving: 40 } },
  { code: '5025324014736', product_name: 'Electrolyte beta Fuel Geo', brands: 'Science In Sport', brands_tags: ['Science In Sport'],
    serving_size: '1 portion (60 ml)', nutriments: { carbohydrates_100g: 66.67, carbohydrates_serving: 40, sodium_serving: 0.2 } },
  { code: '5061001210428', product_name: 'Dual Source Energy Chews', brands: 'Science In Sport', brands_tags: ['Science In Sport'],
    serving_size: '1 portion (60 g)', nutriments: { carbohydrates_100g: 76.67, carbohydrates_serving: 46 } },
  { code: '5025324012473', product_name: 'Rego Rapid Recovery', brands: 'Science In Sport', brands_tags: ['Science In Sport'],
    serving_size: '50 g serving (50 g)', nutriments: { carbohydrates_100g: 46, proteins_100g: 42 } },
  { code: '0816435025453', product_name: 'SIS Blueberry Oat Bar', brands: 'Science in Sport', brands_tags: ['Science in Sport'],
    serving_size: '1 bar (70 g)', nutriments: { carbohydrates_100g: 57.1, carbohydrates_serving: 40 } },
];

describe('import des marques Open Food Facts', () => {
  it('écarte les fiches sans glucides et harmonise la marque', () => {
    const docs = maurten.map((p) => mapOffProduct(p, 'maurten'));
    expect(docs.at(-1)).toBeNull();
    expect(docs[0]?.brands).toEqual(['maurten']);
    expect(docs[0]?.brandName).toBe('Maurten');
    const s = mapOffProduct(sis[0]!, 'science-in-sport');
    expect(s?.brands).toEqual(['science-in-sport']);
    expect(s?.brandName).toBe('SIS');
  });

  it('garde les valeurs par portion, caféine comprise', () => {
    const caf = mapOffProduct(maurten[3]!, 'maurten')!;
    expect(caf.servingNutriments).toEqual({ carbohydrates: 25, caffeine: 0.1 });
    expect(caf.nutriments.caffeine100g).toBe(0.25);
  });

  it('reconnaît le type de produit', () => {
    const types = Object.fromEntries(
      [...maurten.map((p) => mapOffProduct(p, 'maurten')), ...sis.map((p) => mapOffProduct(p, 'science-in-sport'))]
        .filter((d) => d)
        .map((d) => [d!.productName, d!.productType]),
    );
    expect(types).toMatchObject({
      'Solid C 160': 'bar',
      'Drink mix 320': 'drink',
      'Maurten Gel 100 Caf 100': 'gel',
      'Caf 100': 'gel',
      'Beta Fuel': 'gel',
      'Electrolyte beta Fuel Geo': 'gel',
      'Dual Source Energy Chews': 'chew',
      'Rego Rapid Recovery': 'recovery',
      'SIS Blueberry Oat Bar': 'bar',
    });
    expect(detectProductType('Pastille électrolytes')).toBe('electrolyte');
  });

  it('ne garde qu\'une fiche par produit, la plus complète', () => {
    const docs = maurten.map((p) => mapOffProduct(p, 'maurten')).filter((d) => d !== null);
    const unique = dedupe(docs);
    const solids = unique.filter((d) => d.productName.replace(/\s/g, '') === 'SolidC160');
    expect(solids).toHaveLength(1);
    expect(solids[0]?.code).toBe('73204008');
    expect(unique).toHaveLength(4);
  });
});
