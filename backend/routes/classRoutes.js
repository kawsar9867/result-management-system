const express = require("express");
const { body } = require("express-validator");
const {
  getClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
} = require("../controllers/classController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getClasses);
router.get("/:id", getClassById);

router.post(
  "/",
  isAdmin,
  [body("name").trim().notEmpty().withMessage("Class name is required.")],
  validate,
  createClass
);

router.patch("/:id", isAdmin, updateClass);
router.put("/:id", isAdmin, updateClass);
router.delete("/:id", isAdmin, deleteClass);

module.exports = router;
