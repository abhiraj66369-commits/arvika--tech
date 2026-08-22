const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'arvika_secret_2026';

function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch(err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function isCEO(req, res, next) {
  if (req.user?.role !== 'CEO') {
    return res.status(403).json({ error: 'CEO access required' });
  }
  next();
}

module.exports = { auth, isCEO };
