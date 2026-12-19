const express = require("express");
const { body } = require("express-validator");
const {
  getAttendance,
  getAttendanceById,
  markAttendance,
  updateAttendance,
  deleteAttendance,
} = require("../controllers/attendanceController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin, isAdminOrTeacher } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getAttendance);
router.get("/:id", getAttendanceById);

router.post(
  "/",
  isAdminOrTeacher,
  [
    body("date").trim().notEmpty().withMessage("Date is required."),
    body("className").trim().notEmpty().withMessage("Class name is required."),
    body("records").isArray({ min: 1 }).withMessage("At least one attendance record is required."),
  ],
  validate,
  markAttendance
);

router.patch("/:id", isAdminOrTeacher, updateAttendance);
router.put("/:id", isAdminOrTeacher, updateAttendance);
router.delete("/:id", isAdmin, deleteAttendance);

module.exports = router;
