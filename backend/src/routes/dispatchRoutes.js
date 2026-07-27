import express from 'express';
import { getReadyOrders, getDispatches, createDispatch, markDelivered } from '../controllers/dispatchController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/ready-orders', authorizeRoles('Dispatch Manager', 'Sales Executive'), getReadyOrders);
router.get('/', authorizeRoles('Dispatch Manager', 'Sales Executive'), getDispatches);
router.post('/', authorizeRoles('Dispatch Manager'), createDispatch);
router.put('/:id/deliver', authorizeRoles('Dispatch Manager'), markDelivered);

export default router;
