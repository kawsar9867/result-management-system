const express = require("express");
const { body } = require("express-validator");
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
} = require("../controllers/courseController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getCourses);
router.get("/:id", getCourseById);

router.post(
  "/",
  isAdmin,
  [
    body("courseCode").trim().notEmpty().withMessage("Course code is required."),
    body("title").trim().notEmpty().withMessage("Course title is required."),
    body("className").trim().notEmpty().withMessage("Class name is required."),
  ],
  validate,
  createCourse
);

router.patch("/:id", isAdmin, updateCourse);
router.put("/:id", isAdmin, updateCourse);
router.delete("/:id", isAdmin, deleteCourse);

module.exports = router;
