import { Response } from "express";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { User } from "../models/User.js";
import { AuthedRequest } from "../middleware/auth.js";

export async function listPosts(req: AuthedRequest, res: Response) {
  const posts = await Post.find({ isHidden: { $ne: true } }).sort({ createdAt: -1 });
  const json = posts.map((p) => {
    const obj: any = p.toJSON();
    if (req.userId) {
      obj.isLikedByUser = p.likedBy.some((id) => id.toString() === req.userId);
    }
    return obj;
  });
  res.json(json);
}

export async function createPost(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const { title, content, destinationId, destinationName, tags } = req.body;
  const post = await Post.create({
    destinationId: destinationId || "general",
    destinationName: destinationName || "General",
    userId: user.id,
    userName: user.name,
    userUsername: user.username || null,
    userAvatar: user.avatar || "",
    userBadge: user.badges[0] || "Explorer",
    title,
    content,
    tags: tags || [],
  });
  res.status(201).json(post);
}

export async function likePost(req: AuthedRequest, res: Response) {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found" });

  const already = post.likedBy.some((id) => id.toString() === req.userId);
  if (already) {
    post.likedBy = post.likedBy.filter((id) => id.toString() !== req.userId);
    post.likes = Math.max(0, post.likes - 1);
  } else {
    post.likedBy.push(req.userId as any);
    post.likes += 1;
  }
  await post.save();

  const obj: any = post.toJSON();
  obj.isLikedByUser = !already;
  res.json(obj);
}

export async function listComments(req: AuthedRequest, res: Response) {
  const comments = await Comment.find({ postId: req.params.postId, isHidden: { $ne: true } }).sort({ createdAt: 1 });
  res.json(comments);
}

export async function addComment(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const post = await Post.findById(req.params.postId);
  if (!post) return res.status(404).json({ error: "Post not found" });

  const comment = await Comment.create({
    postId: post.id,
    userId: user.id,
    userName: user.name,
    userUsername: user.username || null,
    userAvatar: user.avatar || "",
    content: req.body.content,
  });

  post.commentsCount += 1;
  await post.save();

  res.status(201).json(comment);
}
