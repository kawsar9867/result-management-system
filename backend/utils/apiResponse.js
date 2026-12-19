function sendSuccess(res, statusCode, message, data = {}, extras = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...extras,
  });
}

function sendError(res, statusCode, message, errors = undefined) {
  const payload = {
    success: false,
    message,
    error: message,
  };
  if (errors && errors.length > 0) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sanitizeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  sendSuccess,
  sendError,
  AppError,
  sanitizeRegex,
  asyncHandler,
};
