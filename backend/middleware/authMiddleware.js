const jwt = require('jsonwebtoken');

// Checks that the request carries a valid login token
exports.verifyToken = (req, res, next) => {
  const header = req.headers.authorization;   // looks like: "Bearer <token>"
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please log in first' });
  }
  try {
    const token = header.split(' ')[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);  // { id, role }
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Allows only certain roles, e.g. requireRole('employer')
exports.requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Unauthorized access' });
  }
  next();
};