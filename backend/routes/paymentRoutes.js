const express = require("express");
const { body } = require("express-validator");
const {
  getPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
} = require("../controllers/paymentController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getPayments);
router.get("/:id", getPaymentById);

router.post(
  "/",
  isAdmin,
  [body("amount").isFloat({ gt: 0 }).withMessage("Fee amount must be greater than zero.")],
  validate,
  createPayment
);

router.patch("/:id", isAdmin, updatePayment);
router.put("/:id", isAdmin, updatePayment);
router.delete("/:id", isAdmin, deletePayment);

module.exports = router;
