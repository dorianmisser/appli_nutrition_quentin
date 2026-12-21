import { Schema, model, Document, Types } from 'mongoose';

/**
 * Sous-ensemble des champs Open Food Facts retenus pour Planchette.
 * Voir nutrition_bdd_data_fields.txt pour la définition complète des champs source.
 */
export interface INutriments {
  energyKcal100g?: number;   // energy-kcal_100g
  proteins100g?: number;     // proteins_100g
  carbohydrates100g?: number;// carbohydrates_100g
  sugars100g?: number;       // sugars_100g
  fat100g?: number;          // fat_100g
  sodium100g?: number;       // sodium_100g
  caffeine100g?: number;     // caffeine_100g (en g)
}

/** Valeurs par portion telles qu'indiquées par la marque (plus fiables que le calcul depuis 100 g). */
export interface IServingNutriments {
  carbohydrates?: number;    // carbohydrates_serving (g)
  sodium?: number;           // sodium_serving (g)
  caffeine?: number;         // caffeine_serving (g)
  proteins?: number;         // proteins_serving (g)
}

export interface IProduct extends Document {
  _id: Types.ObjectId;
  code: string;              // code (barcode) — clé métier unique
  productName?: string;      // product_name
  brands?: string[];         // brands_tags, au format slug (minuscules, tirets)
  brandName?: string;        // nom de marque affiché (« Maurten », « SIS »)
  productType?: string;      // gel, drink, bar, chew, food, electrolyte, recovery (déduit à l'import)
  categoriesTags: string[];  // categories_tags — utilisé pour le filtre sportif à l'import
  nutritionGradeFr?: string; // nutrition_grade_fr ('a' à 'e')
  servingSize?: string;      // serving_size (texte brut, ex: "500 ml")
  imageUrl?: string;         // image_url
  nutriments: INutriments;
  servingNutriments?: IServingNutriments;
  createdAt: Date;
  updatedAt: Date;
}

const NutrimentsSchema = new Schema<INutriments>(
  {
    energyKcal100g: { type: Number, min: 0 },
    proteins100g: { type: Number, min: 0 },
    carbohydrates100g: { type: Number, min: 0 },
    sugars100g: { type: Number, min: 0 },
    fat100g: { type: Number, min: 0 },
    sodium100g: { type: Number, min: 0 },
    caffeine100g: { type: Number, min: 0 },
  },
  { _id: false }
);

const ServingNutrimentsSchema = new Schema<IServingNutriments>(
  {
    carbohydrates: { type: Number, min: 0 },
    sodium: { type: Number, min: 0 },
    caffeine: { type: Number, min: 0 },
    proteins: { type: Number, min: 0 },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    code: { type: String, required: true, unique: true, trim: true },
    productName: { type: String, trim: true },
    brands: { type: [String], default: [], index: true },
    brandName: { type: String, trim: true },
    productType: { type: String },
    categoriesTags: { type: [String], default: [], index: true },
    nutritionGradeFr: { type: String, enum: ['a', 'b', 'c', 'd', 'e'], index: true },
    servingSize: { type: String },
    imageUrl: { type: String },
    nutriments: { type: NutrimentsSchema, default: () => ({}) },
    servingNutriments: { type: ServingNutrimentsSchema },
  },
  { timestamps: true }
);

// Recherche texte simple sur le nom produit (utile pour une future route /products/search)
ProductSchema.index({ productName: 'text' });

export const Product = model<IProduct>('Product', ProductSchema);
