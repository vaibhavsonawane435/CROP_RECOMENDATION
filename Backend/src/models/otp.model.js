const mongoose = require("mongoose");
const crypto = require("crypto");

const OTP_EXPIRY_SECONDS = 5 * 60;             // OTP lives 5 minutes
const VERIFIED_TOKEN_EXPIRY_SECONDS = 15 * 60; // verificationToken lives 15 minutes

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    lowercase: true,
    trim: true,
    default: null,
  },

  phone: {
    type: String,
    trim: true,
    default: null,
  },

  otp: {
    type: String,
    required: true,
  },

  purpose: {
    type: String,
    enum: [
      "phone_verification", // Step 1 of registration
      "email_verification",
      "login",
      "password_reset",
    ],
    required: true,
  },

  isUsed: {
    type: Boolean,
    default: false,
  },

  attempts: {
    type: Number,
    default: 0,
  },

  // ── Proof-of-verification token ───────────────────────────────────────────
  // Generated AFTER OTP is verified successfully.
  // Returned to the client so they can complete registration
  // without ever re-sending the OTP.
  verificationToken: {
    type: String,
    default: null,
  },

  verificationTokenExpires: {
    type: Date,
    default: null,
  },

  isVerified: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
    // MongoDB TTL: auto-deletes the document 15 min after creation
    expires: VERIFIED_TOKEN_EXPIRY_SECONDS,
  },
});

// ─── Indexes ───────────────────────────────────────────────────────────────
otpSchema.index({ phone: 1, purpose: 1 });
otpSchema.index({ email: 1, purpose: 1 });
otpSchema.index({ verificationToken: 1 });

// ─── Static: find the latest un-used OTP for a contact ────────────────────
otpSchema.statics.findValidOTP = async function (contact, contactType, purpose) {
  const query = { purpose, isUsed: false };
  query[contactType] = contact;
  return this.findOne(query).sort({ createdAt: -1 });
};

// ─── Static: invalidate all existing OTPs for a contact + purpose ─────────
otpSchema.statics.invalidatePrevious = async function (contact, contactType, purpose) {
  const query = { purpose, isUsed: false };
  query[contactType] = contact;
  return this.updateMany(query, { $set: { isUsed: true } });
};

// ─── Static: find a verified record by its verificationToken ──────────────
otpSchema.statics.findByVerificationToken = async function (token) {
  return this.findOne({
    verificationToken: token,
    isVerified: true,
    verificationTokenExpires: { $gt: new Date() },
  });
};

// ─── Instance: mark OTP verified + generate verificationToken ─────────────
otpSchema.methods.markVerified = async function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.isUsed = true;
  this.isVerified = true;
  this.verificationToken = token;
  this.verificationTokenExpires = new Date(Date.now() + VERIFIED_TOKEN_EXPIRY_SECONDS * 1000);
  await this.save();
  return token; // returned to client
};

const OTP = mongoose.model("OTP", otpSchema);
module.exports = OTP;
