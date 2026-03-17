const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  // Also accept token from query param (for PDF downloads in new tab)
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : req.query.token || null;

  if (!token) return res.status(401).json({ success: false, message: 'No token provided.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'fallback_dev_secret');
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Token expired.' : 'Invalid token.';
    return res.status(401).json({ success: false, message: msg });
  }
};

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin')
    return res.status(403).json({ success: false, message: 'Admin access required.' });
  next();
};

module.exports = { authenticate, adminOnly };