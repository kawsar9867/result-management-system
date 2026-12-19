const { sendError } = require("../utils/apiResponse");

/**
 * Restricts route access to users whose authoritative database role is in `allowedRoles`.
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, "Authentication required.");
    }
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Access denied. Role '${req.user.role}' is not authorized to perform this action.`
      );
    }
    next();
  };
}

const isAdmin = authorize("Super Admin", "Admin");
const isAdminOrTeacher = authorize("Super Admin", "Admin", "Teacher");

module.exports = {
  authorize,
  isAdmin,
  isAdminOrTeacher,
};
