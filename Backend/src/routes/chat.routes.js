const express = require("express");
const router = express.Router();
const { getChatHistory, sendMessage, deleteMessage } = require("../controllers/notification.controller");
const { protect } = require("../middleware/auth.middleware");

router.get("/:room", protect, getChatHistory);
router.post("/:room", protect, sendMessage);
router.delete("/messages/:id", protect, deleteMessage);

module.exports = router;
