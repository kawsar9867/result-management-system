const express = require("express");
const { upload, handleUpload } = require("../controllers/uploadController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.post("/", upload.single("file"), handleUpload);

module.exports = router;
