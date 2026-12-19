const express = require("express");
const { body } = require("express-validator");
const {
  getNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
} = require("../controllers/noticeController");
const { protect } = require("../middleware/authMiddleware");
const { isAdminOrTeacher } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getNotices);
router.get("/:id", getNoticeById);

router.post(
  "/",
  isAdminOrTeacher,
  [
    body("title").trim().notEmpty().withMessage("Notice title is required."),
    body("content").trim().notEmpty().withMessage("Notice content is required."),
  ],
  validate,
  createNotice
);

router.patch("/:id", isAdminOrTeacher, updateNotice);
router.put("/:id", isAdminOrTeacher, updateNotice);
router.delete("/:id", isAdminOrTeacher, deleteNotice);

module.exports = router;
