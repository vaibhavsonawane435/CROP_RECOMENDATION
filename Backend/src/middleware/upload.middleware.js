// middleware/upload.middleware.js
const multer = require("multer");
const path   = require("path");
const fs     = require("fs");

// ── Ensure temp upload dir exists ─────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, "../uploads/temp");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ── Storage ───────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});

// ── File filter ───────────────────────────────────────────────────────────
const fileFilter = (_req, file, cb) => {
  const ALLOWED_IMAGES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const ALLOWED_DOCS   = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "text/csv",
  ];

  if ([...ALLOWED_IMAGES, ...ALLOWED_DOCS].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
  }
};

// ── Upload instance ───────────────────────────────────────────────────────
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize:  10 * 1024 * 1024, // 10 MB per file
    files: 5,                     // max 5 files per request
  },
});

// ── Exported middleware: accepts field name "files" ───────────────────────
const uploadAIFiles = upload.array("files", 5);

// ── Error handler wrapper ─────────────────────────────────────────────────
const handleUpload = (req, res, next) => {
  uploadAIFiles(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE")
        return res.status(400).json({ success: false, message: "File too large. Max 10MB per file." });
      if (err.code === "LIMIT_FILE_COUNT")
        return res.status(400).json({ success: false, message: "Too many files. Max 5 files." });
    }
    return res.status(400).json({ success: false, message: err.message });
  });
};

module.exports = { handleUpload };
