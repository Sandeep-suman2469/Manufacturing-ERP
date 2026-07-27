import express from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  approveOrder,
  cancelOrder
} from '../controllers/orderController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getOrders);
router.get('/:id', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getOrderById);
router.post('/', authorizeRoles('Sales Executive'), createOrder);
router.put('/:id', authorizeRoles('Sales Executive'), updateOrder);
router.put('/:id/approve', authorizeRoles('Sales Executive'), approveOrder);
router.post('/:id/cancel', authorizeRoles('Sales Executive'), cancelOrder);

export default router;
