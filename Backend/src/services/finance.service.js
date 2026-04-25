const Transaction = require("../models/Transaction");
const { generateFinanceReport } = require("./pdf.service");

/**
 * Stream a PDF finance report to the response
 */
const streamFinanceReportPDF = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;
    const farmer = req.user;

    const query = { farmer: farmer._id };
    if (month) {
      query.date = {
        $gte: new Date(year, month - 1, 1),
        $lte: new Date(year, month, 0, 23, 59, 59),
      };
    } else {
      query.date = {
        $gte: new Date(`${year}-01-01`),
        $lte: new Date(`${year}-12-31T23:59:59`),
      };
    }

    const transactions = await Transaction.find(query).sort({ date: -1 });

    const [summary] = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalIncome:  { $sum: { $cond: [{ $eq: ["$type", "income"]  }, "$amount", 0] } },
          totalExpense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
        },
      },
      {
        $project: {
          _id: 0,
          totalIncome: 1,
          totalExpense: 1,
          netProfit: { $subtract: ["$totalIncome", "$totalExpense"] },
        },
      },
    ]);

    generateFinanceReport(
      res,
      { name: farmer.name, phone: farmer.phone, state: farmer.state },
      summary || { totalIncome: 0, totalExpense: 0, netProfit: 0 },
      transactions
    );
  } catch (err) {
    console.error("streamFinanceReportPDF:", err);
    res.status(500).json({ success: false, message: "Could not generate report" });
  }
};

module.exports = { streamFinanceReportPDF };
