const Transaction = require("../models/Transaction");
const { paginate } = require("../utils/paginateQuery");

// GET /api/finance/transactions
const getTransactions = async (req, res) => {
  try {
    const { type, category, cropId, from, to, page = 1, limit = 20 } = req.query;
    const query = { farmer: req.user._id };
    if (type) query.type = type;
    if (category) query.category = category;
    if (cropId) query.crop = cropId;
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = new Date(from);
      if (to) query.date.$lte = new Date(to);
    }

    const result = await paginate(Transaction, query, {
      page, limit,
      sort: { date: -1 },
      populate: { path: "crop", select: "cropName variety" },
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error("getTransactions:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/finance/transactions
const addTransaction = async (req, res) => {
  try {
    const { type, category, amount, date, description, crop, paymentMethod, tags, attachmentUrl } = req.body;
    const transaction = await Transaction.create({
      farmer: req.user._id,
      type, category, amount, description, paymentMethod, tags, attachmentUrl,
      date: date || new Date(),
      crop: crop || null,
    });
    return res.status(201).json({ success: true, message: "Transaction added", transaction });
  } catch (err) {
    console.error("addTransaction:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/finance/transactions/:id
const updateTransaction = async (req, res) => {
  try {
    const allowed = ["type", "category", "amount", "date", "description", "paymentMethod", "tags", "attachmentUrl"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, farmer: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!transaction) return res.status(404).json({ success: false, message: "Transaction not found" });
    return res.status(200).json({ success: true, message: "Updated", transaction });
  } catch (err) {
    console.error("updateTransaction:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/finance/transactions/:id
const deleteTransaction = async (req, res) => {
  try {
    const t = await Transaction.findOneAndDelete({ _id: req.params.id, farmer: req.user._id });
    if (!t) return res.status(404).json({ success: false, message: "Transaction not found" });
    return res.status(200).json({ success: true, message: "Transaction deleted" });
  } catch (err) {
    console.error("deleteTransaction:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/finance/summary — monthly P&L
const getSummary = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;

    const matchStage = { farmer: req.user._id };
    if (month) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59);
      matchStage.date = { $gte: start, $lte: end };
    } else {
      matchStage.date = {
        $gte: new Date(`${year}-01-01`),
        $lte: new Date(`${year}-12-31T23:59:59`),
      };
    }

    const [summary] = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
          totalExpense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          totalIncome: 1,
          totalExpense: 1,
          netProfit: { $subtract: ["$totalIncome", "$totalExpense"] },
          count: 1,
        },
      },
    ]);

    // Category breakdown
    const categoryBreakdown = await Transaction.aggregate([
      { $match: matchStage },
      { $group: { _id: { type: "$type", category: "$category" }, total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]);

    // Monthly trend (only when no month filter)
    let monthlyTrend = [];
    if (!month) {
      monthlyTrend = await Transaction.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { month: { $month: "$date" }, type: "$type" },
            total: { $sum: "$amount" },
          },
        },
        { $sort: { "_id.month": 1 } },
      ]);
    }

    return res.status(200).json({
      success: true,
      period: { year, month: month || "all" },
      summary: summary || { totalIncome: 0, totalExpense: 0, netProfit: 0, count: 0 },
      categoryBreakdown,
      monthlyTrend,
    });
  } catch (err) {
    console.error("getSummary:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getTransactions, addTransaction, updateTransaction, deleteTransaction, getSummary };
