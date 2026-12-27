/**
 * Centralized Express error-handling middleware.
 * Logs full error details on the server and sends clean JSON responses to clients
 * without exposing stack traces, credentials, or internal database details.
 */
const errorHandler = (err, _req, res, _next) => {
  console.error("Server error:", err);

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

  // Invalid MongoDB ObjectId cast error
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid student ID",
    });
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.length > 0 ? messages.join(", ") : "Invalid input data",
    });
  }

  // MongoDB duplicate key error (unique email or studentId)
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: "Email or Student ID already exists",
    });
  }

  // JWT expiration / invalid token errors
  if (err.name === "TokenExpiredError") {
    return res.status(403).json({
      success: false,
      message: "Token Expired",
    });
  }
  if (err.name === "JsonWebTokenError") {
    return res.status(403).json({
      success: false,
      message: "Invalid Token",
    });
  }

  // Explicit client errors (such as CORS origin rejection)
  if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Fallback for unexpected errors (never leak stack trace or DB internals)
  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};

module.exports = errorHandler;
