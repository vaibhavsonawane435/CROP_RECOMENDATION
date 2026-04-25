// upload.service.js — Cloudinary integration stub
// Install: npm install cloudinary multer-storage-cloudinary

const multer = require("multer");
const path = require("path");

// Local disk storage for development
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Only images (JPEG, PNG, WebP) and PDFs are allowed"), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// In production: swap storage with cloudinary
// const { CloudinaryStorage } = require("multer-storage-cloudinary")
// const cloudinary = require("cloudinary").v2
// cloudinary.config({ cloud_name, api_key, api_secret })
// const storage = new CloudinaryStorage({ cloudinary, params: { folder: "farmer-connect" } })

module.exports = { upload };
