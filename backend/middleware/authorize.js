// authorize(...roles): role-check middleware factory.
// Usage: authorize("doctor") or authorize("patient", "admin")
// Must run AFTER authGuard, because it reads req.user.role.
// Wrong role -> 403 Forbidden.
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to perform this action.",
      });
    }
    next();
  };
};

module.exports = authorize;
