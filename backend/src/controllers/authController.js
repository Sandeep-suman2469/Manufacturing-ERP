import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

const JWT_SECRET = process.env.JWT_SECRET || 'manufacturing_erp_secret_key_2026_super_secure!';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'manufacturing_erp_refresh_secret_key_2026!';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

export async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const user = await User.findOne({ email });

  if (!user || !user.is_active) {
    return res.status(401).json({ success: false, message: 'Invalid credentials or account is inactive' });
  }

  const isPasswordValid = bcrypt.compareSync(password, user.password_hash);
  if (!isPasswordValid) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const payload = { id: user._id, name: user.name, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const refreshToken = jwt.sign({ id: user._id }, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshToken.create({ user_id: user._id, token: refreshToken, expires_at: expiresAt });

  await createAuditLog(user._id, user.name, 'USER_LOGIN', `User ${user.email} logged in successfully`, req.ip);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }
  });
}

export async function refreshToken(req, res) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ success: false, message: 'Refresh token is required' });
  }

  const storedToken = await RefreshToken.findOne({ token: refreshToken });
  if (!storedToken) {
    return res.status(403).json({ success: false, message: 'Invalid refresh token' });
  }

  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('name email role is_active');

    if (!user || !user.is_active) {
      return res.status(403).json({ success: false, message: 'User inactive or not found' });
    }

    const newAccessToken = jwt.sign(
      { id: user._id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      data: {
        accessToken: newAccessToken
      }
    });
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Expired or invalid refresh token' });
  }
}

export async function me(req, res) {
  res.json({
    success: true,
    data: req.user
  });
}

export async function logout(req, res) {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await RefreshToken.deleteOne({ token: refreshToken });
  }
  await createAuditLog(req.user?._id, req.user?.name, 'USER_LOGOUT', 'User logged out', req.ip);
  res.json({ success: true, message: 'Logged out successfully' });
}
