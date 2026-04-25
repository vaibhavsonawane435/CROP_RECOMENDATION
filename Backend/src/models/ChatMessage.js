const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
  {
    room: { type: String, required: true, trim: true }, // e.g. "general", "wheat-farmers-mh", userId pair
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, trim: true, maxlength: 1000 },
    attachmentUrl: { type: String, default: null },
    attachmentType: { type: String, enum: ["image", "document", null], default: null },
    isDeleted: { type: Boolean, default: false },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

chatMessageSchema.index({ room: 1, createdAt: -1 });
chatMessageSchema.index({ sender: 1 });

module.exports = mongoose.model("ChatMessage", chatMessageSchema);
