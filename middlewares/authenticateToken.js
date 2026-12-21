const jwt = require("jsonwebtoken");

/**
 * Middleware to verify JWT Bearer token and attach decoded user payload to req.user.
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  // Accept strictly "Authorization: Bearer <token>"
  if (!authHeader || typeof authHeader !== "string") {
    return res.status(401).json({
      success: false,
      message: "Access Denied: No Token Provided",
    });
  }

  const parts = authHeader.trim().split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1].trim()) {
    return res.status(401).json({
      success: false,
      message: "Access Denied: Invalid Authorization header format",
    });
  }

  const token = parts[1].trim();

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not configured in environment variables");
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.id || !decoded.role) {
      return res.status(403).json({
        success: false,
        message: "Invalid Token",
      });
    }

    // Attach verified identity from token only (never trust role/id from req.body)
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      studentId: decoded.studentId,
    };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(403).json({
        success: false,
        message: "Token Expired",
      });
    }
    return res.status(403).json({
      success: false,
      message: "Invalid Token",
    });
  }
};

module.exports = authenticateToken;
