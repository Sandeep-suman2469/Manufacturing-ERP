import express from 'express';
import {
  getRawMaterials,
  addRawMaterial,
  updateRawMaterialStock,
  getFinishedGoods,
  addFinishedGoods,
  getTransactions,
  getLowStockMaterials
} from '../controllers/inventoryController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/raw-materials', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getRawMaterials);
router.post('/raw-materials', authorizeRoles('Inventory Manager'), addRawMaterial);
router.post('/raw-materials/:id/stock', authorizeRoles('Inventory Manager'), updateRawMaterialStock);

router.get('/finished-goods', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getFinishedGoods);
router.post('/finished-goods', authorizeRoles('Inventory Manager'), addFinishedGoods);

router.get('/transactions', authorizeRoles('Inventory Manager', 'Production Manager'), getTransactions);
router.get('/low-stock', authorizeRoles('Inventory Manager', 'Production Manager'), getLowStockMaterials);

export default router;
