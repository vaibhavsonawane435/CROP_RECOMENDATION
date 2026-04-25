const ChatMessage = require("../models/ChatMessage");
const { setUserSocket, removeUserSocket } = require("../services/redis.service");

/**
 * /chat namespace
 *
 * Client events:
 *   chat:join   { room }            — join a chat room
 *   chat:leave  { room }            — leave a chat room
 *   chat:send   { room, message, attachmentUrl? }  — send a message
 *   chat:typing { room }            — broadcast typing indicator
 *
 * Server events emitted:
 *   chat:message   { message doc }
 *   chat:typing    { userId, name }
 *   chat:history   [messages]
 *   chat:error     { message }
 */
module.exports = (chatNS) => {
  chatNS.on("connection", async (socket) => {
    const user = socket.user;
    await setUserSocket(user._id.toString(), socket.id);
    console.log(`[Chat] ${user.name} connected (${socket.id})`);

    // ── Join room ────────────────────────────────────────────────────
    socket.on("chat:join", async ({ room }) => {
      if (!room) return;
      socket.join(room);

      // Send last 30 messages as history
      const history = await ChatMessage.find({ room, isDeleted: false })
        .sort({ createdAt: -1 })
        .limit(30)
        .populate("sender", "name profilePic")
        .then((msgs) => msgs.reverse());

      socket.emit("chat:history", history);
      console.log(`[Chat] ${user.name} joined room: ${room}`);
    });

    // ── Leave room ───────────────────────────────────────────────────
    socket.on("chat:leave", ({ room }) => {
      socket.leave(room);
    });

    // ── Send message ─────────────────────────────────────────────────
    socket.on("chat:send", async ({ room, message, attachmentUrl, attachmentType }) => {
      if (!room || (!message && !attachmentUrl)) {
        socket.emit("chat:error", { message: "Room and message/attachment are required" });
        return;
      }

      try {
        const msg = await ChatMessage.create({
          room,
          sender: user._id,
          message: message?.trim(),
          attachmentUrl: attachmentUrl || null,
          attachmentType: attachmentType || null,
        });
        await msg.populate("sender", "name profilePic");

        // Broadcast to everyone in room (including sender)
        chatNS.to(room).emit("chat:message", msg);
      } catch (err) {
        console.error("[Chat] send error:", err.message);
        socket.emit("chat:error", { message: "Failed to send message" });
      }
    });

    // ── Typing indicator ─────────────────────────────────────────────
    socket.on("chat:typing", ({ room }) => {
      socket.to(room).emit("chat:typing", { userId: user._id, name: user.name });
    });

    // ── Disconnect ───────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      await removeUserSocket(user._id.toString());
      console.log(`[Chat] ${user.name} disconnected`);
    });
  });
};
