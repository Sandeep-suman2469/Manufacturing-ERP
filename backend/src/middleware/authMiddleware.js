import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'manufacturing_erp_secret_key_2026_super_secure!');
    
    // Check if user is active in DB
    const user = await User.findById(decoded.id).select('name email role is_active');

    if (!user || !user.is_active) {
      return res.status(403).json({ success: false, message: 'User account is inactive or no longer exists' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, message: 'Invalid or expired token', error: error.message });
  }
}
