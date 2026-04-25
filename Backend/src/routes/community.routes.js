const express = require("express");
const router = express.Router();
const {
  getPosts, getPostById, createPost, updatePost, deletePost,
  toggleLike, addComment, deleteComment,
} = require("../controllers/community.controller");
const { protect, optionalAuth } = require("../middleware/auth.middleware");

// Public with optional auth (shows liked state if logged in)
router.get("/posts", optionalAuth, getPosts);
router.get("/posts/:id", optionalAuth, getPostById);

// Must be logged in
router.post("/posts", protect, createPost);
router.patch("/posts/:id", protect, updatePost);
router.delete("/posts/:id", protect, deletePost);
router.post("/posts/:id/like", protect, toggleLike);
router.post("/posts/:id/comments", protect, addComment);
router.delete("/comments/:id", protect, deleteComment);

module.exports = router;
