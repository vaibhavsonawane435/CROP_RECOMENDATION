const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    type: { type: String, enum: ["income", "expense"], required: true },

    category: {
      type: String,
      enum: [
        // income
        "crop_sale",
        "equipment_rent_income",
        "subsidy",
        "loan_received",
        "other_income",
        // expense
        "seed",
        "fertilizer",
        "pesticide",
        "labor",
        "irrigation",
        "equipment_rent_expense",
        "machinery",
        "transport",
        "loan_repayment",
        "other_expense",
      ],
      required: true,
    },

    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true, default: Date.now },
    description: { type: String, trim: true, maxlength: 500 },

    // Optional links
    crop: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", default: null },
    attachmentUrl: { type: String, default: null }, // bill/receipt scan

    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "upi", "cheque", "other"],
      default: "cash",
    },

    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

transactionSchema.index({ farmer: 1, date: -1 });
transactionSchema.index({ farmer: 1, type: 1, category: 1 });

module.exports = mongoose.model("Transaction", transactionSchema);
