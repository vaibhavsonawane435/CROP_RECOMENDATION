const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const { paginate } = require("../utils/paginateQuery");

// GET /api/community/posts
const getPosts = async (req, res) => {
  try {
    const { category, tag, search, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };
    if (category) query.category = category;
    if (tag) query.tags = tag.toLowerCase();
    if (search) query.content = new RegExp(search, "i");

    const result = await paginate(Post, query, {
      page, limit,
      sort: { createdAt: -1 },
      populate: { path: "author", select: "name profilePic district state" },
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error("getPosts:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/community/posts/:id
const getPostById = async (req, res) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, isActive: true })
      .populate("author", "name profilePic district state");
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const comments = await Comment.find({ post: post._id, isActive: true })
      .populate("author", "name profilePic")
      .sort({ createdAt: 1 });

    return res.status(200).json({ success: true, post, comments });
  } catch (err) {
    console.error("getPostById:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/community/posts
const createPost = async (req, res) => {
  try {
    const { content, category, tags, images } = req.body;
    if (!content || content.trim().length === 0)
      return res.status(400).json({ success: false, message: "Content is required" });

    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      category: category || "general",
      tags: tags || [],
      images: images || [],
    });
    await post.populate("author", "name profilePic district state");
    return res.status(201).json({ success: true, message: "Post created", post });
  } catch (err) {
    console.error("createPost:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/community/posts/:id
const updatePost = async (req, res) => {
  try {
    const allowed = ["content", "category", "tags", "images"];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const post = await Post.findOneAndUpdate(
      { _id: req.params.id, author: req.user._id },
      { $set: updates },
      { new: true }
    );
    if (!post) return res.status(404).json({ success: false, message: "Post not found or unauthorized" });
    return res.status(200).json({ success: true, post });
  } catch (err) {
    console.error("updatePost:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/community/posts/:id
const deletePost = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    // Admin can delete any post; farmer can only delete own
    if (req.user.role !== "admin") query.author = req.user._id;

    const post = await Post.findOneAndUpdate(query, { isActive: false }, { new: true });
    if (!post) return res.status(404).json({ success: false, message: "Post not found or unauthorized" });
    return res.status(200).json({ success: true, message: "Post removed" });
  } catch (err) {
    console.error("deletePost:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/community/posts/:id/like — toggle like
const toggleLike = async (req, res) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, isActive: true });
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const userId = req.user._id;
    const alreadyLiked = post.likes.some((id) => id.toString() === userId.toString());

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
      // Notify post author (skip self-likes)
      if (post.author.toString() !== userId.toString()) {
        await Notification.create({
          recipient: post.author,
          type: "community_like",
          title: "New like on your post",
          message: `${req.user.name} liked your post`,
          data: { postId: post._id },
        });
      }
    }
    await post.save();
    return res.status(200).json({ success: true, liked: !alreadyLiked, likesCount: post.likes.length });
  } catch (err) {
    console.error("toggleLike:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/community/posts/:id/comments
const addComment = async (req, res) => {
  try {
    const { content, parentComment } = req.body;
    if (!content) return res.status(400).json({ success: false, message: "Comment content required" });

    const post = await Post.findOne({ _id: req.params.id, isActive: true });
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const comment = await Comment.create({
      post: post._id,
      author: req.user._id,
      content: content.trim(),
      parentComment: parentComment || null,
    });

    await Post.findByIdAndUpdate(post._id, { $inc: { commentsCount: 1 } });

    // Notify post author
    if (post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author,
        type: "community_comment",
        title: "New comment on your post",
        message: `${req.user.name} commented: "${content.substring(0, 60)}"`,
        data: { postId: post._id, commentId: comment._id },
      });
    }

    await comment.populate("author", "name profilePic");
    return res.status(201).json({ success: true, comment });
  } catch (err) {
    console.error("addComment:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/community/comments/:id
const deleteComment = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") query.author = req.user._id;

    const comment = await Comment.findOneAndUpdate(query, { isActive: false });
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found or unauthorized" });

    await Post.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -1 } });
    return res.status(200).json({ success: true, message: "Comment removed" });
  } catch (err) {
    console.error("deleteComment:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getPosts, getPostById, createPost, updatePost, deletePost, toggleLike, addComment, deleteComment };
