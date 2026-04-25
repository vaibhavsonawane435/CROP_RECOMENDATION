const Loan = require("../models/Loan");
const { paginate } = require("../utils/paginateQuery");

// GET /api/loans
const getLoans = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = { farmer: req.user._id };
    if (status) query.status = status;
    const result = await paginate(Loan, query, { page, limit, sort: { createdAt: -1 } });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/loans
const addLoan = async (req, res) => {
  try {
    const { lenderType, lenderName, principal, interestRate, tenure, disbursedDate, dueDate, emiAmount, purpose, notes } = req.body;
    const loan = await Loan.create({
      farmer: req.user._id,
      lenderType, lenderName, principal, interestRate, tenure,
      disbursedDate, dueDate, emiAmount, purpose, notes,
    });
    return res.status(201).json({ success: true, message: "Loan added", loan });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/loans/:id
const getLoanById = async (req, res) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, farmer: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: "Loan not found" });
    return res.status(200).json({ success: true, loan });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/loans/:id
const updateLoan = async (req, res) => {
  try {
    const allowed = ["lenderName", "status", "dueDate", "notes", "documentUrls"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    const loan = await Loan.findOneAndUpdate(
      { _id: req.params.id, farmer: req.user._id },
      { $set: updates },
      { new: true }
    );
    if (!loan) return res.status(404).json({ success: false, message: "Loan not found" });
    return res.status(200).json({ success: true, loan });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/loans/:id/repayment — add a repayment entry
const addRepayment = async (req, res) => {
  try {
    const { amount, date, method, note } = req.body;
    if (!amount || !date)
      return res.status(400).json({ success: false, message: "Amount and date required" });

    const loan = await Loan.findOne({ _id: req.params.id, farmer: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: "Loan not found" });

    loan.repayments.push({ amount, date, method, note });

    // Auto-close if fully repaid
    if (loan.outstanding <= 0) loan.status = "closed";

    await loan.save();
    return res.status(200).json({ success: true, message: "Repayment recorded", loan });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/loans/:id
const deleteLoan = async (req, res) => {
  try {
    const loan = await Loan.findOneAndDelete({ _id: req.params.id, farmer: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: "Loan not found" });
    return res.status(200).json({ success: true, message: "Loan deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getLoans, addLoan, getLoanById, updateLoan, addRepayment, deleteLoan };
