// loanReminder.job.js
// Sends EMI reminders 3 days before due date — runs daily at 8 AM
const Loan = require("../models/Loan");
const Notification = require("../models/Notification");
const { getUserSocket } = require("../services/redis.service");

const runLoanReminders = async (io) => {
  try {
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Loans with due date in next 3 days that are still active
    const loans = await Loan.find({
      status: "active",
      dueDate: {
        $gte: new Date(),
        $lte: threeDaysFromNow,
      },
    }).populate("farmer", "name _id");

    console.log(`[LoanJob] Sending reminders for ${loans.length} loans`);

    for (const loan of loans) {
      const daysLeft = Math.ceil((new Date(loan.dueDate) - new Date()) / (1000 * 60 * 60 * 24));

      const notification = await Notification.create({
        recipient: loan.farmer._id,
        type: "loan_reminder",
        title: "EMI Due Soon",
        message: `Your ${loan.lenderType} loan EMI of ₹${loan.emiAmount?.toLocaleString("en-IN") || loan.principal.toLocaleString("en-IN")} is due in ${daysLeft} day(s). Lender: ${loan.lenderName}`,
        data: { loanId: loan._id, dueDate: loan.dueDate },
      });

      // Push via WebSocket if user is online
      if (io) {
        const socketId = await getUserSocket(loan.farmer._id.toString());
        if (socketId) {
          io.of("/notification").to(socketId).emit("notification:new", notification);
        }
      }
    }

    // Also flag overdue loans
    await Loan.updateMany(
      { status: "active", dueDate: { $lt: new Date() } },
      { $set: { status: "overdue" } }
    );

    console.log("[LoanJob] Reminder job complete");
  } catch (err) {
    console.error("[LoanJob] error:", err.message);
  }
};

module.exports = { runLoanReminders };
