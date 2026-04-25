const express = require("express");
const router = express.Router();
const {
  getMyLands, getLandById, createLand, updateLand, deleteLand, verifyLand,
} = require("../controllers/land.controller");
const { protect } = require("../middleware/auth.middleware");
const { farmerOnly, adminOnly, requirePhoneVerified } = require("../middleware/role.middleware");

// Static routes before /:id
router.get("/my", protect, farmerOnly, getMyLands);

// Authenticated CRUD
router.post("/",   protect, farmerOnly, requirePhoneVerified, createLand);

// Dynamic /:id routes last
router.get("/:id",    protect, getLandById);
router.patch("/:id",  protect, farmerOnly, updateLand);
router.delete("/:id", protect, farmerOnly, deleteLand);

// Admin
router.patch("/:id/verify", protect, adminOnly, verifyLand);

module.exports = router;
