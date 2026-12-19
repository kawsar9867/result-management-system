const express = require("express");
const { body } = require("express-validator");
const {
  getGradingScales,
  createGradingScale,
  updateGradingScale,
  setDefaultGradingScale,
  deleteGradingScale,
} = require("../controllers/gradeController");
const { protect } = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getGradingScales);

router.post(
  "/",
  isAdmin,
  [
    body("name").trim().notEmpty().withMessage("Grading scale name is required."),
    body("rules").isArray({ min: 1 }).withMessage("At least one grading rule is required."),
  ],
  validate,
  createGradingScale
);

router.patch("/:id/default", isAdmin, setDefaultGradingScale);
router.patch("/:id", isAdmin, updateGradingScale);
router.put("/:id", isAdmin, updateGradingScale);
router.delete("/:id", isAdmin, deleteGradingScale);

module.exports = router;
