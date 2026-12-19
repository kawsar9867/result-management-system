const express = require("express");
const { body } = require("express-validator");
const {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
} = require("../controllers/teacherController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin, isAdminOrTeacher } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", isAdminOrTeacher, getTeachers);
router.get("/:id", isAdminOrTeacher, getTeacherById);

router.post(
  "/",
  isAdmin,
  [
    body("fullName").trim().notEmpty().withMessage("Full name is required."),
    body("email").isEmail().withMessage("Valid email is required."),
    body("phone").trim().notEmpty().withMessage("Phone number is required."),
  ],
  validate,
  createTeacher
);

router.patch("/:id", isAdmin, updateTeacher);
router.put("/:id", isAdmin, updateTeacher);
router.delete("/:id", isAdmin, deleteTeacher);

module.exports = router;
