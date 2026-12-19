const express = require("express");
const { getReports } = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");
const { isAdminOrTeacher } = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", isAdminOrTeacher, getReports);

module.exports = router;
