const { validationResult } = require("express-validator");
const { sendError } = require("../utils/apiResponse");

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field: e.path || e.param,
      message: e.msg,
    }));
    return sendError(res, 400, errors[0].message, errors);
  }
  next();
}

module.exports = { validate };
