import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth, optionalAuth } from "../middleware/auth.js";
import { listPosts, createPost, likePost, listComments, addComment } from "../controllers/posts.controller.js";

const router = Router();

// Reading the community feed doesn't require login, but we peek at the token
// (if present) so we can flag which posts the current user has liked.
router.get("/", optionalAuth, asyncHandler(listPosts));
router.get("/:postId/comments", asyncHandler(listComments));

// Writing requires a logged-in user
router.post("/", requireAuth, asyncHandler(createPost));
router.post("/:id/like", requireAuth, asyncHandler(likePost));
router.post("/:postId/comments", requireAuth, asyncHandler(addComment));

export default router;
