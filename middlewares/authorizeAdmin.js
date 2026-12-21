/**
 * Middleware to restrict access to users with the "admin" role.
 */
const authorizeAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res
      .status(403)
      .json({ message: "Access Denied: Admin privileges required" });
  }

  return next();
};

module.exports = authorizeAdmin;
