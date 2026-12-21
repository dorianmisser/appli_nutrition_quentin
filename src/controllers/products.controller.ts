import { Request, Response } from 'express';
import { brandLabel } from '../config/brands';
import { Product } from '../models/Product';

/**
 * GET /api/products/:code
 * Récupère un produit sportif par son code-barres.
 */
export async function getProductByCode(req: Request, res: Response): Promise<void> {
  const { code } = req.params;

  const product = await Product.findOne({ code }).lean();
  if (!product) {
    res.status(404).json({ message: `Aucun produit trouvé pour le code ${code}.` });
    return;
  }

  res.json(product);
}

/**
 * GET /api/products?q=texte&category=en:sports-drinks&brand=overstims,maurten&limit=20
 * Recherche parmi les produits déjà filtrés "sport" à l'import.
 * brand : une ou plusieurs marques séparées par des virgules, au format des brands_tags OFF (minuscules, tirets).
 */
export async function searchProducts(req: Request, res: Response): Promise<void> {
  const { q, category, brand } = req.query;
  const limit = Math.min(Number(req.query.limit) || 20, 100);

  const filter: Record<string, unknown> = {};

  if (typeof q === 'string' && q.trim()) {
    filter.$text = { $search: q.trim() };
  }
  if (typeof category === 'string' && category.trim()) {
    filter.categoriesTags = category.trim();
  }

  if (typeof brand === 'string' && brand.trim()) {
    const brands = brand.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean);
    if (brands.length) filter.brands = { $in: brands };
  }

  const products = await Product.find(filter).sort({ productName: 1 }).limit(limit).lean();
  res.json({ count: products.length, results: products });
}

/**
 * GET /api/products/brands
 * Marques présentes dans la base, avec leur nombre de produits (les 80 plus fournies).
 */
export async function listBrands(_req: Request, res: Response): Promise<void> {
  const rows = await Product.aggregate<{ _id: string; count: number; name?: string }>([
    { $project: { brand: { $arrayElemAt: ['$brands', 0] }, brandName: 1 } },
    { $match: { brand: { $type: 'string', $ne: '' } } },
    { $group: { _id: '$brand', count: { $sum: 1 }, name: { $first: '$brandName' } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 80 },
  ]);
  res.json({ brands: rows.map((r) => ({ slug: r._id, label: brandLabel(r._id, r.name), count: r.count })) });
}
