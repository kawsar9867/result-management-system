const express = require("express");
const { body } = require("express-validator");
const {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  getAllUsers,
  updateUserRole,
  createUserByAdmin,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { authLimiter } = require("../middleware/rateLimitMiddleware");

const router = express.Router();

router.post(
  "/register",
  authLimiter,
  [
    body("email").trim().isEmail().withMessage("Please provide a valid email address."),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long."),
    body().custom((val) => {
      const name = String(val.fullName || val.name || "").trim();
      if (!name) throw new Error("Full name is required.");
      return true;
    }),
  ],
  validate,
  register
);

router.post(
  "/login",
  authLimiter,
  [
    body("email").trim().isEmail().withMessage("Please provide a valid email address."),
    body("password").notEmpty().withMessage("Password is required."),
  ],
  validate,
  login
);

router.post("/logout", logout);
router.get("/me", protect, getMe);
router.patch("/update-profile", protect, updateProfile);
router.put("/update-profile", protect, updateProfile);

const changePasswordValidators = [
  body("currentPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword")
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters long."),
];
router.patch("/change-password", protect, changePasswordValidators, validate, changePassword);
router.post("/change-password", protect, changePasswordValidators, validate, changePassword);

router.post("/forgot-password", authLimiter, forgotPassword);

// Admin-only user & role management
router.get("/users", protect, isAdmin, getAllUsers);
router.post(
  "/users",
  protect,
  isAdmin,
  [
    body("email").trim().isEmail().withMessage("Valid email is required."),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters."),
    body().custom((val) => {
      const name = String(val.fullName || val.name || "").trim();
      if (!name) throw new Error("Full name is required.");
      return true;
    }),
  ],
  validate,
  createUserByAdmin
);
router.patch("/users/:id/role", protect, isAdmin, updateUserRole);

module.exports = router;
