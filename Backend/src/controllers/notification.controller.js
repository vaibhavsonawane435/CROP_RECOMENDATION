const Notification = require("../models/Notification");
const ChatMessage = require("../models/ChatMessage");
const { paginate } = require("../utils/paginateQuery");

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────

const getNotifications = async (req, res) => {
  try {
    const { unreadOnly, page = 1, limit = 30 } = req.query;
    const query = { recipient: req.user._id };
    if (unreadOnly === "true") query.isRead = false;

    const result = await paginate(Notification, query, { page, limit, sort: { createdAt: -1 } });
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });

    return res.status(200).json({ success: true, unreadCount, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true, readAt: new Date() }
    );
    return res.status(200).json({ success: true, message: "Marked as read" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    return res.status(200).json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
    return res.status(200).json({ success: true, message: "Notification deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── CHAT ─────────────────────────────────────────────────────────────────

// GET /api/chat/:room — load message history
const getChatHistory = async (req, res) => {
  try {
    const { room } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const result = await paginate(ChatMessage, { room, isDeleted: false }, {
      page, limit,
      sort: { createdAt: -1 },
      populate: { path: "sender", select: "name profilePic" },
    });

    // Reverse so messages appear oldest-first in UI
    result.docs = result.docs.reverse();

    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/chat/:room — send a message (REST fallback — normally done via WebSocket)
const sendMessage = async (req, res) => {
  try {
    const { message, attachmentUrl, attachmentType } = req.body;
    if (!message && !attachmentUrl)
      return res.status(400).json({ success: false, message: "Message or attachment required" });

    const msg = await ChatMessage.create({
      room: req.params.room,
      sender: req.user._id,
      message: message?.trim(),
      attachmentUrl,
      attachmentType,
    });
    await msg.populate("sender", "name profilePic");

    return res.status(201).json({ success: true, message: msg });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/chat/messages/:id
const deleteMessage = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.sender = req.user._id;

    const msg = await ChatMessage.findOneAndUpdate(query, { isDeleted: true, message: "[Message deleted]" });
    if (!msg) return res.status(404).json({ success: false, message: "Message not found" });
    return res.status(200).json({ success: true, message: "Message deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  getNotifications, markNotificationRead, markAllRead, deleteNotification,
  getChatHistory, sendMessage, deleteMessage,
};
