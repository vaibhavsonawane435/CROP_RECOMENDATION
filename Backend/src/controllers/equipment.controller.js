const { Equipment, EquipmentBooking } = require("../models/Equipment");
const Notification = require("../models/Notification");
const { paginate } = require("../utils/paginateQuery");

// ─── EQUIPMENT ─────────────────────────────────────────────────────────────

// GET /api/equipment — browse available equipment
const getEquipment = async (req, res) => {
  try {
    const { type, longitude, latitude, radius = 50, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };
    if (type) query.type = type;

    if (longitude && latitude) {
      query.location = {
        $near: {
          $geometry: { type: "Point", coordinates: [parseFloat(longitude), parseFloat(latitude)] },
          $maxDistance: parseFloat(radius) * 1000,
        },
      };
    }

    const result = await paginate(Equipment, query, {
      page, limit,
      sort: { rating: -1, createdAt: -1 },
      populate: { path: "owner", select: "name phone district state" },
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error("getEquipment:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/equipment/:id
const getEquipmentById = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id)
      .populate("owner", "name phone district state profilePic");
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not found" });
    return res.status(200).json({ success: true, equipment });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/equipment — list your equipment
const listEquipment = async (req, res) => {
  try {
    const { name, type, brand, model, yearOfManufacture, pricePerDay, pricePerHour,
      description, images, location, address, requiresOperator, operatorChargePerDay } = req.body;
    if (!name || !type || !pricePerDay)
      return res.status(400).json({ success: false, message: "name, type, pricePerDay required" });

    const equipment = await Equipment.create({
      owner: req.user._id, name, type, brand, model, yearOfManufacture,
      pricePerDay, pricePerHour, description, images, location, address,
      requiresOperator, operatorChargePerDay,
    });
    return res.status(201).json({ success: true, message: "Equipment listed", equipment });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/equipment/:id
const updateEquipment = async (req, res) => {
  try {
    const allowed = ["name", "pricePerDay", "pricePerHour", "description", "images",
      "location", "address", "isAvailable", "requiresOperator", "operatorChargePerDay"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const equipment = await Equipment.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: updates },
      { new: true }
    );
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not found" });
    return res.status(200).json({ success: true, equipment });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/equipment/:id
const deleteEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { isActive: false }
    );
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not found" });
    return res.status(200).json({ success: true, message: "Equipment removed" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── BOOKINGS ─────────────────────────────────────────────────────────────

// POST /api/equipment/:id/book
const bookEquipment = async (req, res) => {
  try {
    const { fromDate, toDate, includesOperator } = req.body;
    if (!fromDate || !toDate)
      return res.status(400).json({ success: false, message: "fromDate and toDate required" });

    const equipment = await Equipment.findOne({ _id: req.params.id, isActive: true, isAvailable: true });
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not available" });
    if (equipment.owner.toString() === req.user._id.toString())
      return res.status(400).json({ success: false, message: "Cannot book your own equipment" });

    // Check for date conflicts
    const conflict = await EquipmentBooking.findOne({
      equipment: equipment._id,
      status: { $in: ["confirmed", "in_use"] },
      $or: [
        { fromDate: { $lte: new Date(toDate) }, toDate: { $gte: new Date(fromDate) } },
      ],
    });
    if (conflict)
      return res.status(409).json({ success: false, message: "Equipment already booked for these dates" });

    const from = new Date(fromDate);
    const to = new Date(toDate);
    const days = Math.max(1, Math.ceil((to - from) / (1000 * 60 * 60 * 24)));
    let totalCost = equipment.pricePerDay * days;
    if (includesOperator && equipment.requiresOperator)
      totalCost += equipment.operatorChargePerDay * days;

    const booking = await EquipmentBooking.create({
      equipment: equipment._id,
      renter: req.user._id,
      owner: equipment.owner,
      fromDate: from,
      toDate: to,
      days,
      totalCost,
      includesOperator: includesOperator || false,
    });

    await Notification.create({
      recipient: equipment.owner,
      type: "booking_request",
      title: "New booking request",
      message: `${req.user.name} wants to book your ${equipment.name} for ${days} day(s)`,
      data: { bookingId: booking._id, equipmentId: equipment._id },
    });

    return res.status(201).json({ success: true, message: "Booking request sent to owner", booking });
  } catch (err) {
    console.error("bookEquipment:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/equipment/bookings/my — renter's bookings
const getMyBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { renter: req.user._id };
    if (status) query.status = status;
    const result = await paginate(EquipmentBooking, query, {
      page, limit,
      sort: { createdAt: -1 },
      populate: [
        { path: "equipment", select: "name type brand pricePerDay images" },
        { path: "owner", select: "name phone" },
      ],
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/equipment/bookings/received — owner's incoming bookings
const getReceivedBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { owner: req.user._id };
    if (status) query.status = status;
    const result = await paginate(EquipmentBooking, query, {
      page, limit,
      sort: { createdAt: -1 },
      populate: [
        { path: "equipment", select: "name type" },
        { path: "renter", select: "name phone district" },
      ],
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/equipment/bookings/:id/confirm
const confirmBooking = async (req, res) => {
  try {
    const booking = await EquipmentBooking.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id, status: "pending" },
      { status: "confirmed" },
      { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    await Equipment.findByIdAndUpdate(booking.equipment, { isAvailable: false });
    await Notification.create({
      recipient: booking.renter,
      type: "booking_confirmed",
      title: "Booking confirmed!",
      message: `Your equipment booking has been confirmed.`,
      data: { bookingId: booking._id },
    });

    return res.status(200).json({ success: true, message: "Booking confirmed", booking });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/equipment/bookings/:id/cancel
const cancelBooking = async (req, res) => {
  try {
    const { reason } = req.body;
    const query = { _id: req.params.id, status: { $in: ["pending", "confirmed"] } };
    // Either owner or renter can cancel
    if (req.user.role !== "admin") {
      query.$or = [{ renter: req.user._id }, { owner: req.user._id }];
    }

    const booking = await EquipmentBooking.findOneAndUpdate(
      query,
      { status: "cancelled", cancelReason: reason || null },
      { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    // Make equipment available again
    await Equipment.findByIdAndUpdate(booking.equipment, { isAvailable: true });

    const notifyId = booking.renter.toString() === req.user._id.toString() ? booking.owner : booking.renter;
    await Notification.create({
      recipient: notifyId,
      type: "booking_cancelled",
      title: "Booking cancelled",
      message: reason || "Booking was cancelled",
      data: { bookingId: booking._id },
    });

    return res.status(200).json({ success: true, message: "Booking cancelled", booking });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/equipment/bookings/:id/complete + rate
const completeBooking = async (req, res) => {
  try {
    const { rating, review } = req.body;
    const booking = await EquipmentBooking.findOneAndUpdate(
      { _id: req.params.id, renter: req.user._id, status: "in_use" },
      { status: "completed", renterRating: rating || null, renterReview: review || null },
      { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });

    // Update equipment rating
    if (rating) {
      const equipment = await Equipment.findById(booking.equipment);
      const newTotal = equipment.totalRatings + 1;
      const newRating = ((equipment.rating * equipment.totalRatings) + rating) / newTotal;
      await Equipment.findByIdAndUpdate(booking.equipment, {
        isAvailable: true,
        rating: Math.round(newRating * 10) / 10,
        totalRatings: newTotal,
      });
    } else {
      await Equipment.findByIdAndUpdate(booking.equipment, { isAvailable: true });
    }

    return res.status(200).json({ success: true, message: "Booking marked complete", booking });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  getEquipment, getEquipmentById, listEquipment, updateEquipment, deleteEquipment,
  bookEquipment, getMyBookings, getReceivedBookings, confirmBooking, cancelBooking, completeBooking,
};
