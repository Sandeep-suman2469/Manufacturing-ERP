import express from 'express';
import { login, refreshToken, me, logout } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
router.post('/refresh', refreshToken);
router.get('/me', authenticateToken, me);
router.post('/logout', authenticateToken, logout);

export default router;
