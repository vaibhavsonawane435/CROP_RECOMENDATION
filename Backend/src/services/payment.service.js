// payment.service.js — Razorpay integration
const Razorpay = require("razorpay");
const crypto = require("crypto");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * Create a Razorpay order
 * @param {number} amountInRupees
 * @param {string} receipt  - internal reference (bookingId etc.)
 */
const createOrder = async (amountInRupees, receipt) => {
  return razorpay.orders.create({
    amount: Math.round(amountInRupees * 100), // Razorpay needs paise
    currency: "INR",
    receipt,
  });
};

/**
 * Verify Razorpay webhook/callback signature
 */
const verifySignature = (orderId, paymentId, signature) => {
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");
  return expected === signature;
};

module.exports = { createOrder, verifySignature };
