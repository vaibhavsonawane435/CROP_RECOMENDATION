const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    images: [{ url: String, uploadedAt: { type: Date, default: Date.now } }],
    tags: [{ type: String, trim: true, lowercase: true }],
    category: {
      type: String,
      enum: ["general", "crop_tips", "weather", "market", "equipment", "question", "news"],
      default: "general",
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    commentsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

postSchema.virtual("likesCount").get(function () {
  return this.likes.length;
});

postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
