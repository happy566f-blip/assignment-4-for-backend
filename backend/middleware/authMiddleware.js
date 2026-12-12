const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Extract JWT from Authorization Bearer header or Cookie header.
 */
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  if (req.headers.cookie) {
    const cookies = req.headers.cookie.split(';');
    for (const cookie of cookies) {
      const [key, ...valueParts] = cookie.trim().split('=');
      if (key === 'token') {
        return decodeURIComponent(valueParts.join('='));
      }
    }
  }

  return null;
};

/**
 * Verify JWT and attach authenticated user to req.user.
 * Returns 401 if no token is provided, 403 if token is invalid/expired or user not found.
 */
const protect = async (req, res, next) => {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(403).json({ message: 'Invalid token or user no longer exists' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

module.exports = { protect };
