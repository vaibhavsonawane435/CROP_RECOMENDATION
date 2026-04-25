const express = require("express");
const router = express.Router();
const {
  getNotifications, markNotificationRead, markAllRead, deleteNotification,
  getChatHistory, sendMessage, deleteMessage,
} = require("../controllers/notification.controller");
const { protect } = require("../middleware/auth.middleware");

// ─── Notifications ────────────────────────────────────────────────────────
router.get("/", protect, getNotifications);
router.patch("/read-all", protect, markAllRead);
router.patch("/:id/read", protect, markNotificationRead);
router.delete("/:id", protect, deleteNotification);

module.exports = router;
