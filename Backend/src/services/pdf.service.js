const PDFDocument = require("pdfkit");

/**
 * Generate a P&L PDF report for a farmer
 * @param {object} res       - Express response (stream directly)
 * @param {object} farmer    - { name, phone, state }
 * @param {object} summary   - { totalIncome, totalExpense, netProfit }
 * @param {Array}  transactions
 */
const generateFinanceReport = (res, farmer, summary, transactions) => {
  const doc = new PDFDocument({ margin: 40 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="finance-report-${Date.now()}.pdf"`);
  doc.pipe(res);

  // Header
  doc.fontSize(20).font("Helvetica-Bold").text("Farmer Connect", { align: "center" });
  doc.fontSize(14).font("Helvetica").text("Finance Report", { align: "center" });
  doc.moveDown(0.5);
  doc.fontSize(10).text(`Farmer: ${farmer.name}  |  Phone: ${farmer.phone}  |  State: ${farmer.state || "—"}`, { align: "center" });
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, { align: "center" });
  doc.moveDown(1);

  // Summary box
  doc.fontSize(12).font("Helvetica-Bold").text("Summary");
  doc.moveTo(40, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown(0.3);
  doc.font("Helvetica").fontSize(11);
  doc.text(`Total Income:   ₹${summary.totalIncome?.toLocaleString("en-IN") || 0}`, { continued: false });
  doc.text(`Total Expense:  ₹${summary.totalExpense?.toLocaleString("en-IN") || 0}`);
  doc
    .font("Helvetica-Bold")
    .fillColor(summary.netProfit >= 0 ? "green" : "red")
    .text(`Net Profit/Loss: ₹${summary.netProfit?.toLocaleString("en-IN") || 0}`)
    .fillColor("black");

  doc.moveDown(1);

  // Transaction table
  doc.font("Helvetica-Bold").fontSize(12).text("Transaction Details");
  doc.moveTo(40, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown(0.3);

  const colX = [40, 120, 230, 310, 410, 490];
  doc.font("Helvetica-Bold").fontSize(9);
  ["Date", "Type", "Category", "Amount (₹)", "Method", "Note"].forEach((h, i) => {
    doc.text(h, colX[i], doc.y, { width: colX[i + 1] - colX[i] - 5, lineBreak: false });
  });
  doc.moveDown(0.5);
  doc.moveTo(40, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown(0.3);

  doc.font("Helvetica").fontSize(8);
  transactions.slice(0, 100).forEach((t, idx) => {
    const y = doc.y;
    if (y > 700) { doc.addPage(); }
    const row = [
      new Date(t.date).toLocaleDateString("en-IN"),
      t.type,
      t.category.replace(/_/g, " "),
      `₹${t.amount.toLocaleString("en-IN")}`,
      t.paymentMethod || "—",
      (t.description || "").substring(0, 20),
    ];
    row.forEach((val, i) => {
      doc.text(val, colX[i], doc.y, { width: colX[i + 1] ? colX[i + 1] - colX[i] - 5 : 80, lineBreak: false });
    });
    doc.moveDown(0.6);
    if (idx % 2 === 0) {
      doc.rect(40, doc.y - 14, 520, 14).fillOpacity(0.05).fill("gray").fillOpacity(1).stroke("white");
    }
  });

  doc.end();
};

module.exports = { generateFinanceReport };
