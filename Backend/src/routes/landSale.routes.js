const express = require("express");
const router = express.Router();
const { getListings, createListing, getListingById, negotiate, closeListing, withdrawListing } = require("../controllers/landSale.controller");
const { protect } = require("../middleware/auth.middleware");
const { optionalAuth } = require("../middleware/auth.middleware");
const { farmerOnly } = require("../middleware/role.middleware");

// Public
router.get("/", optionalAuth, getListings);
router.get("/:id", optionalAuth, getListingById);

// Authenticated
router.post("/", protect, farmerOnly, createListing);
router.post("/:id/negotiate", protect, negotiate);
router.patch("/:id/close", protect, farmerOnly, closeListing);
router.patch("/:id/withdraw", protect, farmerOnly, withdrawListing);

module.exports = router;
