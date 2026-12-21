import { Router } from 'express';
import { getProductByCode, listBrands, searchProducts } from '../controllers/products.controller';
import { asyncHandler } from '../lib/asyncHandler';

const router = Router();

router.get('/', asyncHandler(searchProducts));
// Avant /:code, sinon « brands » serait lu comme un code-barres.
router.get('/brands', asyncHandler(listBrands));
router.get('/:code', asyncHandler(getProductByCode));

export default router;
