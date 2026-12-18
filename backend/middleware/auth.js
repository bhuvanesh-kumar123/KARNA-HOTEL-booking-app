const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/jwt');

// Verifies the Bearer JWT and attaches the current user to req.user.
const protect = asyncHandler(async (req, res, next) => {
  let token = null;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) token = header.slice(7);
  if (!token && req.cookies && req.cookies.token) token = req.cookies.token;

  if (!token) throw new ApiError(401, 'Not authenticated. Please log in.');

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired session. Please log in again.');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Account no longer exists');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated');

  req.user = user;
  next();
});

// Optionally attaches req.user when a valid token is present (never rejects).
const optionalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return next();
  try {
    const decoded = verifyToken(header.slice(7));
    const user = await User.findById(decoded.id);
    if (user && user.isActive) req.user = user;
  } catch (err) {
    // ignore invalid token for optional auth
  }
  return next();
});

// Restricts a route to one or more roles.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Not authenticated'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }
  return next();
};

// Allows either the owner of the resource or an admin/super_admin.
const ownerOrAdmin = (getOwnerId) => (req, res, next) => {
  const ownerId = getOwnerId(req);
  const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
  if (isAdmin || String(ownerId) === String(req.user._id)) return next();
  return next(new ApiError(403, 'You do not have access to this resource'));
};

module.exports = { protect, optionalAuth, authorize, ownerOrAdmin };
