// const express = require("express");
// const router = express.Router();
// const { askAI,  getSeasonalTips } = require("../controllers/ai.controller");
// const { protect } = require("../middleware/auth.middleware");
// const { farmerOnly } = require("../middleware/role.middleware");

// router.use(protect, farmerOnly);

// // @route  POST /api/ai/ask
// // @desc   Ask AI crop advisor a question
// router.post("/ask", askAI);

// // @route  GET /api/ai/sessions
// // @desc   List all AI chat sessions
// // router.get("/sessions", getSessions);

// // // @route  GET /api/ai/sessions/:id
// // // @desc   Get a single session with full message history
// // router.get("/sessions/:id", getSession);

// // // @route  DELETE /api/ai/sessions/:id
// // // @desc   Delete an AI session
// // router.delete("/sessions/:id", deleteSession);

// // // @route  GET /api/ai/history
// // // @desc   Get saved advice history
// // router.get("/history", getAdviceHistory);

// // // @route  PATCH /api/ai/advice/:id/rate
// // // @desc   Rate a piece of AI advice (1-5)
// // router.patch("/advice/:id/rate", rateAdvice);

// // @route  GET /api/ai/seasonal-tips
// // @desc   Get seasonal tips based on farmer's location
// router.get("/seasonal-tips", getSeasonalTips);

// module.exports = router;

// routes/ai.routes.js
const express               = require("express");
const router                = express.Router();
const { askAI, getSeasonalTips } = require("../controllers/ai.controller");
const { protect }           = require("../middleware/auth.middleware");
const { handleUpload }      = require("../middleware/upload.middleware");

// POST /api/ai/ask
// multipart/form-data: { question, sessionId?, cropId?, language?, files? }
router.post("/ask", protect, handleUpload, askAI);

// GET /api/ai/seasonal-tips?language=hi
router.get("/seasonal-tips", protect, getSeasonalTips);

module.exports = router;
