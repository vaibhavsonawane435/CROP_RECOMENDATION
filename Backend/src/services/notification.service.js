const Notification = require("../models/Notification");
const { publish, getUserSocket } = require("./redis.service");

/**
 * Create a notification in DB and push it to the user via WebSocket
 * @param {object} io - Socket.IO server instance
 * @param {object} payload - { recipient, type, title, message, data }
 */
const sendNotification = async (io, payload) => {
  try {
    const notification = await Notification.create(payload);

    // Try to push via WebSocket if user is connected
    if (io) {
      const socketId = await getUserSocket(payload.recipient.toString());
      if (socketId) {
        io.of("/notification").to(socketId).emit("notification:new", notification);
      }
    }

    return notification;
  } catch (err) {
    console.error("[NotificationService] sendNotification error:", err.message);
  }
};

/**
 * Broadcast a notification to all users in a state/district
 * Used for weather alerts and government scheme announcements
 */
const broadcastToRegion = async (io, { state, district, type, title, message, data }) => {
  const User = require("../models/user.model");
  const query = { isActive: true };
  if (state) query.state = new RegExp(state, "i");
  if (district) query.district = new RegExp(district, "i");

  const users = await User.find(query).select("_id");

  const notifications = users.map((u) => ({
    recipient: u._id, type, title, message, data: data || {},
  }));

  await Notification.insertMany(notifications);

  // Push to connected sockets
  if (io) {
    for (const user of users) {
      const socketId = await getUserSocket(user._id.toString());
      if (socketId) {
        io.of("/notification").to(socketId).emit("notification:new", { type, title, message });
      }
    }
  }

  console.log(`[NotificationService] Broadcasted "${title}" to ${users.length} users in ${district || state}`);
};

module.exports = { sendNotification, broadcastToRegion };
