const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password +mainRoleManager');
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized, token invalid or expired' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this route`,
      });
    }
    next();
  };
};

const restrictRoleManager = (req, res, next) => {
  if (req.user.role === 'role_manager' && !req.user.mainRoleManager) {
    return res.status(403).json({
      success: false,
      message: 'This role manager account is not authorized to access this resource.',
    });
  }
  next();
};

const requireMainRoleManager = (req, res, next) => {
  if (req.user.role !== 'role_manager' || !req.user.mainRoleManager) {
    return res.status(403).json({
      success: false,
      message: 'Only the main admin can access monitoring and misuse reports.',
    });
  }
  next();
};

const restrictNonMainRoleManager = (req, res, next) => {
  if (req.user.role === 'role_manager' && !req.user.mainRoleManager) {
    return res.status(403).json({
      success: false,
      message: 'This role manager account is not authorized to manage roles.',
    });
  }
  next();
};

module.exports = {
  protect,
  authorize,
  restrictRoleManager,
  requireMainRoleManager,
  restrictNonMainRoleManager,
};
