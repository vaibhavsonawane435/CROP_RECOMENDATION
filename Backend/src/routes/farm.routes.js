const express = require("express");
const router = express.Router();
const { body, query, param, validationResult } = require("express-validator");

const {
  getMyFarm,
  createMyFarm,
  updateMyFarm,
  manageCrops,
  updateFarmLocation,
  listFarms,
  getNearbyFarms,
  getFarmById,
  adminListFarms,
  verifyFarm,
  adminDeleteFarm,
  getFarmStats,
} = require("../controllers/farm.controller");

const { protect } = require("../middleware/auth.middleware");
const {
  farmerOnly,
  adminOnly,
  requirePhoneVerified,
} = require("../middleware/role.middleware");

const validate = (validations) => async (req, res, next) => {
  await Promise.all(validations.map((v) => v.run(req)));
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  next();
};

const farmBodyValidators = [
  body("farmName")
    .optional()
    .trim()
    .isLength({ max: 150 })
    .withMessage("Farm name too long"),
  body("landSize.value")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Land size must be non-negative"),
  body("landSize.unit")
    .optional()
    .isIn(["acres", "hectares", "bigha", "guntha", "square_feet"])
    .withMessage("Invalid unit"),
  body("soilType")
    .optional()
    .isIn([
      "alluvial",
      "black_cotton",
      "red_laterite",
      "arid_desert",
      "mountain",
      "saline",
      "peaty",
      "forest",
      "other",
    ])
    .withMessage("Invalid soil type"),
  body("irrigationType")
    .optional()
    .isIn(["rain_fed", "canal", "borewell", "drip", "sprinkler", "none"])
    .withMessage("Invalid irrigation type"),
  body("cropType")
    .optional()
    .isArray()
    .withMessage("cropType must be an array"),
  body("notes")
    .optional()
    .isLength({ max: 500 })
    .withMessage("Notes max 500 chars"),
];

// ── IMPORTANT: Named/static routes MUST come before /:id ──────────────────
// If /my, /nearby, /stats/summary, /admin/all are placed after /:id,
// Express will treat "my", "nearby" etc. as MongoDB ObjectIds → CastError

// Admin routes (static paths first)
router.get("/stats/summary", protect, adminOnly, getFarmStats);
router.get(
  "/admin/all",
  protect,
  adminOnly,
  validate([
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("isVerified").optional().isBoolean(),
  ]),
  adminListFarms,
);
router.patch(
  "/admin/:id/verify",
  protect,
  adminOnly,
  validate([param("id").isMongoId()]),
  verifyFarm,
);
router.delete(
  "/admin/:id",
  protect,
  adminOnly,
  validate([param("id").isMongoId()]),
  adminDeleteFarm,
);

// Farmer — own farm (static paths before /:id)
router.get("/my", protect, farmerOnly, getMyFarm);
router.post(
  "/my",
  protect,
  farmerOnly,
  requirePhoneVerified,
  validate([
    body("landSize.value")
      .notEmpty()
      .withMessage("Land size value is required")
      .isFloat({ min: 0 }),
    ...farmBodyValidators,
  ]),
  createMyFarm,
);
router.patch(
  "/my",
  protect,
  farmerOnly,
  validate(farmBodyValidators),
  updateMyFarm,
);
router.patch(
  "/my/crops",
  protect,
  farmerOnly,
  validate([
    body("action")
      .isIn(["add", "remove"])
      .withMessage("action must be add or remove"),
    body("crops")
      .isArray({ min: 1 })
      .withMessage("crops must be non-empty array"),
  ]),
  manageCrops,
);
router.patch(
  "/my/location",
  protect,
  farmerOnly,
  validate([
    body("longitude").notEmpty().isFloat({ min: -180, max: 180 }),
    body("latitude").notEmpty().isFloat({ min: -90, max: 90 }),
  ]),
  updateFarmLocation,
);

// Public routes
router.get(
  "/nearby",
  validate([
    query("longitude").notEmpty().isFloat({ min: -180, max: 180 }),
    query("latitude").notEmpty().isFloat({ min: -90, max: 90 }),
    query("radius").optional().isFloat({ min: 1, max: 500 }),
  ]),
  getNearbyFarms,
);

router.get(
  "/",
  validate([
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ]),
  listFarms,
);

// Dynamic /:id MUST be last
router.get(
  "/:id",
  validate([param("id").isMongoId().withMessage("Invalid farm ID")]),
  getFarmById,
);

module.exports = router;
