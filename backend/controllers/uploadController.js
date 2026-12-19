const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const multer = require("multer");
const { sendSuccess, sendError } = require("../utils/apiResponse");

// On Vercel serverless functions only /tmp is writable
const uploadDir = process.env.VERCEL
  ? path.join("/tmp", "eduflow-uploads")
  : path.join(__dirname, "..", "uploads");

try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (err) {
  console.warn("Upload directory warning:", err.message);
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || ".png").toLowerCase() || ".png";
    const safeExt = [".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext) ? ext : ".png";
    cb(null, `avatar-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
  if (!allowed.includes(file.mimetype)) {
    const err = new Error("Only PNG, JPG, WEBP, or GIF images are allowed.");
    err.statusCode = 400;
    return cb(err);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
});

function handleUpload(req, res) {
  if (!req.file) {
    return sendError(res, 400, "No image file provided.");
  }
  const url = `/uploads/${req.file.filename}`;
  return sendSuccess(res, 201, "Image uploaded successfully", { url }, { url });
}

module.exports = {
  upload,
  handleUpload,
  uploadDir,
};
