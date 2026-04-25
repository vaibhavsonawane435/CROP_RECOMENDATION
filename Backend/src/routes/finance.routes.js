const express = require("express");
const router = express.Router();
const { getTransactions, addTransaction, updateTransaction, deleteTransaction, getSummary } = require("../controllers/finance.controller");
const { getLoans, addLoan, getLoanById, updateLoan, addRepayment, deleteLoan } = require("../controllers/loan.controller");
const { streamFinanceReportPDF } = require("../services/finance.service");
const { protect } = require("../middleware/auth.middleware");
const { farmerOnly } = require("../middleware/role.middleware");
const { body, validationResult } = require("express-validator");

router.use(protect, farmerOnly);

const validate = (rules) => async (req, res, next) => {
  await Promise.all(rules.map((r) => r.run(req)));
  const errs = validationResult(req);
  if (!errs.isEmpty())
    return res.status(422).json({
      success: false,
      errors: errs.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  next();
};

// ─── PDF Report (must be before /transactions to avoid conflict) ──────────
router.get("/report/pdf", streamFinanceReportPDF);

// ─── Summary ──────────────────────────────────────────────────────────────
router.get("/summary", getSummary);

// ─── Transactions ─────────────────────────────────────────────────────────
router.get("/transactions", getTransactions);
router.post(
  "/transactions",
  validate([
    body("type").isIn(["income", "expense"]).withMessage("type must be income or expense"),
    body("amount").isFloat({ min: 0 }).withMessage("amount must be a positive number"),
    body("category").notEmpty().withMessage("category is required"),
  ]),
  addTransaction
);
router.patch("/transactions/:id", updateTransaction);
router.delete("/transactions/:id", deleteTransaction);

// ─── Loans ────────────────────────────────────────────────────────────────
router.get("/loans", getLoans);
router.post(
  "/loans",
  validate([
    body("lenderType")
      .isIn(["bank", "microfinance", "government", "private", "cooperative"])
      .withMessage("Invalid lender type"),
    body("lenderName").notEmpty().withMessage("Lender name required"),
    body("principal").isFloat({ min: 1 }).withMessage("principal must be > 0"),
    body("interestRate").isFloat({ min: 0 }).withMessage("interestRate must be >= 0"),
    body("tenure").isInt({ min: 1 }).withMessage("tenure must be >= 1 month"),
    body("disbursedDate").isISO8601().withMessage("Invalid disbursed date"),
    body("dueDate").isISO8601().withMessage("Invalid due date"),
  ]),
  addLoan
);
router.get("/loans/:id", getLoanById);
router.patch("/loans/:id", updateLoan);
router.post(
  "/loans/:id/repayment",
  validate([
    body("amount").isFloat({ min: 1 }).withMessage("Repayment amount must be > 0"),
    body("date").isISO8601().withMessage("Invalid date"),
  ]),
  addRepayment
);
router.delete("/loans/:id", deleteLoan);

module.exports = router;
