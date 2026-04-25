const express = require("express");
const router = express.Router();
const { body, query, param, validationResult } = require("express-validator");

const {
  getMyProfile, updateMyProfile, deactivateMyAccount,
  listFarmers, getFarmerById,
  getAllUsers, getUserById, adminUpdateUser, adminDeleteUser,
  toggleUserActive, getUserStats,
} = require("../controllers/user.controller");

const { protect } = require("../middleware/auth.middleware");
const { adminOnly } = require("../middleware/role.middleware");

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

// ── Static/named routes MUST come before /:id ─────────────────────────────

// Public
router.get("/farmers",
  validate([
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ]),
  listFarmers
);

// Own profile (static "me" before /:id)
router.get("/me",    protect, getMyProfile);
router.patch("/me",  protect,
  validate([
    body("name").optional().trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2–100 chars"),
    body("email").optional().isEmail().normalizeEmail(),
    body("lang").optional().isIn(["en","hi","mr","pa","gu","te","ta","kn","bn","or"]),
    body("profilePic").optional().isURL(),
  ]),
  updateMyProfile
);
router.delete("/me", protect, deactivateMyAccount);

// Admin — stats (static before /:id)
router.get("/stats/summary", protect, adminOnly, getUserStats);

// Admin — list all users
router.get("/", protect, adminOnly,
  validate([
    query("role").optional().isIn(["farmer","buyer","admin"]),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("order").optional().isIn(["asc","desc"]),
  ]),
  getAllUsers
);

// Public — single farmer profile (after /farmers to avoid conflict)
router.get("/farmers/:id",
  validate([param("id").isMongoId().withMessage("Invalid farmer ID")]),
  getFarmerById
);

// Admin — manage specific user (/:id must be LAST)
router.get("/:id",    protect, adminOnly, validate([param("id").isMongoId()]), getUserById);
router.patch("/:id/toggle-active", protect, adminOnly, validate([param("id").isMongoId()]), toggleUserActive);
router.patch("/:id",  protect, adminOnly,
  validate([
    param("id").isMongoId(),
    body("role").optional().isIn(["farmer","buyer","admin"]),
    body("isActive").optional().isBoolean(),
  ]),
  adminUpdateUser
);
router.delete("/:id", protect, adminOnly, validate([param("id").isMongoId()]), adminDeleteUser);

module.exports = router;
