import express from 'express';
import { getQCInspections, createQCInspection } from '../controllers/qcController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/inspections', authorizeRoles('Quality Inspector', 'Production Manager'), getQCInspections);
router.post('/inspections', authorizeRoles('Quality Inspector'), createQCInspection);

export default router;
