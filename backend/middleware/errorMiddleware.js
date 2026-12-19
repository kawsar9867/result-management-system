const { sendError } = require("../utils/apiResponse");

function notFound(req, res) {
  return sendError(res, 404, `API endpoint not found: ${req.method} ${req.originalUrl}`);
}

function errorHandler(err, req, res, _next) {
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.message);

  // CORS origin blocked
  if (err.message === "Not allowed by CORS") {
    return sendError(res, 403, "Origin not allowed by CORS policy.");
  }

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    return sendError(res, 400, `Invalid identifier format for '${err.path}'.`);
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    const firstMsg = errors[0]?.message || "Validation failed.";
    return sendError(res, 400, firstMsg, errors);
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    const value = err.keyValue ? err.keyValue[field] : "";
    return sendError(
      res,
      409,
      `A record with this ${field}${value ? ` (${value})` : ""} already exists.`
    );
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return sendError(res, 401, "Invalid authentication token.");
  }
  if (err.name === "TokenExpiredError") {
    return sendError(res, 401, "Authentication token has expired.");
  }

  // Multer upload errors
  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(res, 400, "Uploaded file must be smaller than 2MB.");
    }
    return sendError(res, 400, err.message);
  }

  // Invalid JSON body
  if (err.type === "entity.parse.failed") {
    return sendError(res, 400, "Invalid JSON payload in request body.");
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === "production"
      ? "Internal server error."
      : err.message || "Internal server error.";

  return sendError(res, statusCode, message);
}

module.exports = {
  notFound,
  errorHandler,
};
