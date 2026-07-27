import express from 'express';
import {
  getProductionPlans,
  createProductionPlan,
  updateProductionStage,
  logProductionExecution,
  checkOrderMRP
} from '../controllers/productionController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/plans', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getProductionPlans);
router.post('/plans', authorizeRoles('Production Manager'), createProductionPlan);
router.put('/plans/:id/stage', authorizeRoles('Production Manager'), updateProductionStage);
router.post('/plans/:id/logs', authorizeRoles('Production Manager'), logProductionExecution);
router.get('/mrp-check/:orderId', authorizeRoles('Production Manager', 'Inventory Manager'), checkOrderMRP);

export default router;
