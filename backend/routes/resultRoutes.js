const express = require("express");
const { body } = require("express-validator");
const {
  getResults,
  getResultById,
  getResultSheet,
  saveResult,
  updateResult,
  togglePublishResult,
  deleteResult,
} = require("../controllers/resultController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin, isAdminOrTeacher } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getResults);
router.get("/:id/sheet", getResultSheet);
router.get("/:id", getResultById);

router.post(
  "/",
  isAdminOrTeacher,
  [
    body("examId").trim().notEmpty().withMessage("Examination ID is required."),
    body("studentId").trim().notEmpty().withMessage("Student ID is required."),
    body("marks").isArray({ min: 1 }).withMessage("Subject marks array is required."),
  ],
  validate,
  saveResult
);

router.patch("/:id/publish", isAdmin, togglePublishResult);
router.patch("/:id", isAdminOrTeacher, updateResult);
router.put("/:id", isAdminOrTeacher, updateResult);
router.delete("/:id", isAdmin, deleteResult);

module.exports = router;
