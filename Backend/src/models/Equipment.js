const mongoose = require("mongoose");

const equipmentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["tractor", "harvester", "plough", "seeder", "sprayer", "thresher", "pump", "drone", "other"],
      required: true,
    },
    brand: { type: String, trim: true },
    model: { type: String, trim: true },
    yearOfManufacture: { type: Number },
    pricePerDay: { type: Number, required: true, min: 0 },
    pricePerHour: { type: Number, default: null },
    description: { type: String, maxlength: 500 },
    images: [String],
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },
    address: {
      village: String,
      district: String,
      state: String,
    },
    isAvailable: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalRatings: { type: Number, default: 0 },
    requiresOperator: { type: Boolean, default: false },
    operatorChargePerDay: { type: Number, default: 0 },
  },
  { timestamps: true }
);

equipmentSchema.index({ location: "2dsphere" });
equipmentSchema.index({ owner: 1 });
equipmentSchema.index({ type: 1, isAvailable: 1 });

const Equipment = mongoose.model("Equipment", equipmentSchema);

// ─── EquipmentBooking ─────────────────────────────────────────────────────
const equipmentBookingSchema = new mongoose.Schema(
  {
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "Equipment", required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    days: { type: Number },
    totalCost: { type: Number, required: true },
    includesOperator: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "confirmed", "in_use", "completed", "cancelled", "rejected"],
      default: "pending",
    },
    paymentId: { type: String, default: null },         // Razorpay payment id
    paymentOrderId: { type: String, default: null },    // Razorpay order id
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded", "failed"],
      default: "pending",
    },
    renterRating: { type: Number, min: 1, max: 5, default: null },
    renterReview: { type: String, default: null },
    cancelReason: { type: String, default: null },
  },
  { timestamps: true }
);

equipmentBookingSchema.index({ renter: 1, status: 1 });
equipmentBookingSchema.index({ equipment: 1, fromDate: 1, toDate: 1 });
equipmentBookingSchema.index({ owner: 1, status: 1 });

const EquipmentBooking = mongoose.model("EquipmentBooking", equipmentBookingSchema);

module.exports = { Equipment, EquipmentBooking };
