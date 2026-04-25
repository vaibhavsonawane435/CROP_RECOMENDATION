// ─── sms.service.js ───────────────────────────────────────────────────────
// Stub: replace with Twilio or MSG91

const sendSMS = async (phone, message) => {
  if (process.env.NODE_ENV === "development") {
    console.log(`[SMS STUB] To: ${phone} | Message: ${message}`);
    return { success: true };
  }
  // Production: use Twilio
  // const client = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_AUTH)
  // return client.messages.create({ body: message, from: process.env.TWILIO_NUMBER, to: `+91${phone}` })
};

const sendOTPSMS = async (phone, otp) => {
  return sendSMS(phone, `Your Farmer Connect OTP is ${otp}. Valid for 5 minutes. Do not share.`);
};

module.exports = { sendSMS, sendOTPSMS };
