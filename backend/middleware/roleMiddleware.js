/**
 * Restrict route access to users with one of the allowed roles.
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied: requires ${allowedRoles.join(' or ')} role`,
      });
    }

    next();
  };
};

module.exports = { authorizeRoles };
