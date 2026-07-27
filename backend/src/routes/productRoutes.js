import express from 'express';
import { getProducts, getProductById, createProduct, updateProduct } from '../controllers/productController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getProducts);
router.get('/:id', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getProductById);
router.post('/', authorizeRoles('Inventory Manager'), createProduct);
router.put('/:id', authorizeRoles('Inventory Manager'), updateProduct);

export default router;
