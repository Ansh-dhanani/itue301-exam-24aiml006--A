const jwt = require("jsonwebtoken");

// authGuard: runs before protected routes.
// Checks the "Authorization: Bearer <token>" header, verifies the JWT
// and attaches the logged-in user as req.user = { id, role }.
// Missing / invalid / expired token -> 401.
const authGuard = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Token is missing.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Token is invalid or expired.",
    });
  }
};

module.exports = authGuard;
