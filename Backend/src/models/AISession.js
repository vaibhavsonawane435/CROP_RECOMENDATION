const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    imageUrl: { type: String, default: null },
  },
  { _id: false, timestamps: true }
);

const aiSessionSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", default: null },
    title: { type: String, default: "New Conversation" },
    messages: [messageSchema],
    isActive: { type: Boolean, default: true },
    tokenCount: { type: Number, default: 0 }, // track OpenAI token usage
  },
  { timestamps: true }
);

aiSessionSchema.index({ farmer: 1, createdAt: -1 });

module.exports = mongoose.model("AISession", aiSessionSchema);
