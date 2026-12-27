const jwt = require("jsonwebtoken");
const Student = require("../models/Student");

/**
 * Middleware to verify JWT Bearer token, confirm the account still exists
 * in MongoDB, and attach verified user details to req.user.
 */
const authenticateToken = async (req, res, next) => {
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

    // Confirm the user still exists in MongoDB (rejects old tokens of deleted accounts)
    const currentUser = await Student.findById(decoded.id).select(
      "email role studentId"
    );

    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: "Access Denied: Account no longer exists",
      });
    }

    // Attach verified database identity (never trust role/id from req.body)
    req.user = {
      id: String(currentUser._id),
      email: currentUser.email,
      role: currentUser.role,
      studentId: currentUser.studentId,
    };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(403).json({
        success: false,
        message: "Token Expired",
      });
    }
    if (error.name === "JsonWebTokenError" || error.name === "CastError") {
      return res.status(403).json({
        success: false,
        message: "Invalid Token",
      });
    }
    return next(error);
  }
};

module.exports = authenticateToken;
