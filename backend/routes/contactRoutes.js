const express = require("express");
const { body } = require("express-validator");
const {
  submitContactMessage,
  getContactMessages,
  deleteContactMessage,
} = require("../controllers/contactController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { authLimiter } = require("../middleware/rateLimitMiddleware");

const router = express.Router();

router.post(
  "/",
  authLimiter,
  [
    body("name").trim().notEmpty().withMessage("Please enter your name."),
    body("email").isEmail().withMessage("Please enter a valid email address."),
    body("subject").trim().notEmpty().withMessage("Please enter a subject."),
    body("message")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Please enter a message (at least 10 characters)."),
  ],
  validate,
  submitContactMessage
);

router.get("/", protect, isAdmin, getContactMessages);
router.delete("/:id", protect, isAdmin, deleteContactMessage);

module.exports = router;
