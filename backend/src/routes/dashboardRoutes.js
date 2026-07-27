import express from 'express';
import { getDashboardStats, getReports } from '../controllers/dashboardController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/stats', getDashboardStats);
router.get('/reports/:type', getReports);

export default router;
