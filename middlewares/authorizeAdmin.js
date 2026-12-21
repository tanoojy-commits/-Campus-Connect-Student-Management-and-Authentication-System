/**
 * Middleware to restrict access to authenticated users with the "admin" role.
 */
const authorizeAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Access Denied: Authentication required",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access Denied: Admin privileges required",
    });
  }

  return next();
};

module.exports = authorizeAdmin;
