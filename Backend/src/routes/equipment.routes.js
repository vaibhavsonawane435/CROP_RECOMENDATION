const express = require("express");
const router = express.Router();
const {
  getEquipment, getEquipmentById, listEquipment, updateEquipment, deleteEquipment,
  bookEquipment, getMyBookings, getReceivedBookings, confirmBooking, cancelBooking, completeBooking,
} = require("../controllers/equipment.controller");
const { protect, optionalAuth } = require("../middleware/auth.middleware");
const { requirePhoneVerified } = require("../middleware/role.middleware");

// ── Booking routes MUST come before /:id — otherwise Express treats
//    "bookings" as a Mongo ObjectId and crashes with a CastError
router.get("/bookings/my",       protect, getMyBookings);
router.get("/bookings/received", protect, getReceivedBookings);
router.patch("/bookings/:id/confirm",  protect, confirmBooking);
router.patch("/bookings/:id/cancel",   protect, cancelBooking);
router.patch("/bookings/:id/complete", protect, completeBooking);

// Public — browse equipment
router.get("/",    optionalAuth, getEquipment);
router.get("/:id", optionalAuth, getEquipmentById);

// Authenticated — own equipment
router.post("/",    protect, requirePhoneVerified, listEquipment);
router.patch("/:id", protect, updateEquipment);
router.delete("/:id", protect, deleteEquipment);

// Book a specific equipment item
router.post("/:id/book", protect, requirePhoneVerified, bookEquipment);

module.exports = router;
