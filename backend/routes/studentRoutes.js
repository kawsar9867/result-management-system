const express = require("express");
const { body } = require("express-validator");
const {
  getStudents,
  getMyStudentProfile,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/studentController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/profile", getMyStudentProfile);
router.get("/", getStudents);
router.get("/:id", getStudentById);

router.post(
  "/",
  isAdmin,
  [
    body("fullName").trim().notEmpty().withMessage("Full name is required."),
    body("email").isEmail().withMessage("Valid email is required."),
    body("phone").trim().notEmpty().withMessage("Phone number is required."),
    body("className").trim().notEmpty().withMessage("Class name is required."),
  ],
  validate,
  createStudent
);

router.patch("/:id", isAdmin, updateStudent);
router.put("/:id", isAdmin, updateStudent);
router.delete("/:id", isAdmin, deleteStudent);

module.exports = router;
