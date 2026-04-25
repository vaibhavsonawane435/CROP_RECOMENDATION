const Notification = require("../models/Notification");
const { setUserSocket, removeUserSocket } = require("../services/redis.service");

/**
 * /notification namespace — authenticated
 *
 * Server events:
 *   notification:new      { notification doc }
 *   notification:unread_count  { count }
 *   notification:history  [notifications]
 *
 * Client events:
 *   notification:read   { notificationId }
 *   notification:read_all
 */
module.exports = (notificationNS) => {
  notificationNS.on("connection", async (socket) => {
    const user = socket.user;

    // Register socket ID → userId mapping in Redis
    await setUserSocket(user._id.toString(), socket.id);
    socket.join(`user:${user._id}`);

    console.log(`[Notification] ${user.name} connected (${socket.id})`);

    // Send unread count on connect
    try {
      const unreadCount = await Notification.countDocuments({
        recipient: user._id,
        isRead: false,
      });
      socket.emit("notification:unread_count", { count: unreadCount });

      // Send last 10 unread notifications
      const notifications = await Notification.find({
        recipient: user._id,
        isRead: false,
      })
        .sort({ createdAt: -1 })
        .limit(10);

      if (notifications.length > 0) {
        socket.emit("notification:history", notifications);
      }
    } catch (err) {
      console.error("[Notification] load error:", err.message);
    }

    // Mark single notification as read
    socket.on("notification:read", async ({ notificationId }) => {
      try {
        await Notification.findOneAndUpdate(
          { _id: notificationId, recipient: user._id },
          { isRead: true, readAt: new Date() }
        );
        const count = await Notification.countDocuments({ recipient: user._id, isRead: false });
        socket.emit("notification:unread_count", { count });
      } catch (err) {
        console.error("[Notification] mark read error:", err.message);
      }
    });

    // Mark all as read
    socket.on("notification:read_all", async () => {
      try {
        await Notification.updateMany(
          { recipient: user._id, isRead: false },
          { isRead: true, readAt: new Date() }
        );
        socket.emit("notification:unread_count", { count: 0 });
      } catch (err) {
        console.error("[Notification] mark all read error:", err.message);
      }
    });

    socket.on("disconnect", async () => {
      await removeUserSocket(user._id.toString());
      console.log(`[Notification] ${user.name} disconnected`);
    });
  });
};
