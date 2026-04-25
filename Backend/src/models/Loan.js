const mongoose = require("mongoose");

const repaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    date: { type: Date, required: true },
    method: { type: String, enum: ["cash", "bank", "upi"], default: "cash" },
    note: String,
  },
  { _id: true, timestamps: true }
);

const loanSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    lenderType: {
      type: String,
      enum: ["bank", "microfinance", "government", "private", "cooperative"],
      required: true,
    },
    lenderName: { type: String, required: true, trim: true },

    principal: { type: Number, required: true, min: 1 },
    interestRate: { type: Number, required: true, min: 0 }, // annual %
    tenure: { type: Number, required: true }, // months
    disbursedDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },

    emiAmount: { type: Number },
    purpose: { type: String, trim: true },

    status: {
      type: String,
      enum: ["active", "closed", "overdue", "restructured"],
      default: "active",
    },

    repayments: [repaymentSchema],

    documentUrls: [String],
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

// Virtual: total repaid
loanSchema.virtual("totalRepaid").get(function () {
  return this.repayments.reduce((sum, r) => sum + r.amount, 0);
});

// Virtual: outstanding balance (simple)
loanSchema.virtual("outstanding").get(function () {
  return Math.max(0, this.principal - this.totalRepaid);
});

loanSchema.set("toJSON", { virtuals: true });
loanSchema.index({ farmer: 1, status: 1 });

module.exports = mongoose.model("Loan", loanSchema);
