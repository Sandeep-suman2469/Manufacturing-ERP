import express from 'express';
import { getCustomers, getCustomerById, createCustomer, updateCustomer, toggleCustomerStatus } from '../controllers/customerController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getCustomers);
router.get('/:id', authorizeRoles('Sales Executive', 'Inventory Manager', 'Production Manager', 'Quality Inspector', 'Dispatch Manager'), getCustomerById);
router.post('/', authorizeRoles('Sales Executive'), createCustomer);
router.put('/:id', authorizeRoles('Sales Executive'), updateCustomer);
router.patch('/:id/status', authorizeRoles('Sales Executive'), toggleCustomerStatus);

export default router;
