const express = require("express");
const { body } = require("express-validator");
const {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
} = require("../controllers/subjectController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getSubjects);
router.get("/:id", getSubjectById);

router.post(
  "/",
  isAdmin,
  [
    body("code").trim().notEmpty().withMessage("Subject code is required."),
    body("name").trim().notEmpty().withMessage("Subject name is required."),
    body("className").trim().notEmpty().withMessage("Class name is required."),
  ],
  validate,
  createSubject
);

router.patch("/:id", isAdmin, updateSubject);
router.put("/:id", isAdmin, updateSubject);
router.delete("/:id", isAdmin, deleteSubject);

module.exports = router;
