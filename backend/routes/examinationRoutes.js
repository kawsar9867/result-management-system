const express = require("express");
const { body } = require("express-validator");
const {
  getExaminations,
  getExaminationById,
  createExamination,
  updateExamination,
  deleteExamination,
} = require("../controllers/examinationController");
const { protect } = require("../middleware/authMiddleware");
const { isAdminOrTeacher } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getExaminations);
router.get("/:id", getExaminationById);

router.post(
  "/",
  isAdminOrTeacher,
  [
    body("title").trim().notEmpty().withMessage("Examination title is required."),
    body("className").trim().notEmpty().withMessage("Class name is required."),
    body("startDate").trim().notEmpty().withMessage("Start date is required."),
    body("endDate").trim().notEmpty().withMessage("End date is required."),
  ],
  validate,
  createExamination
);

router.patch("/:id", isAdminOrTeacher, updateExamination);
router.put("/:id", isAdminOrTeacher, updateExamination);
router.delete("/:id", isAdminOrTeacher, deleteExamination);

module.exports = router;
