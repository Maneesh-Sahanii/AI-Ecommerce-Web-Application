import express from "express";
import {
    createOrUpdateReview,
    getProductReviews,
    deleteReview,
} from "../controllers/reviewController.js";
import { isAuthenticatedUser } from "../middlewares/auth.js";

const router = express.Router();

// Public - Get all reviews for a product
router.get("/:id/reviews", getProductReviews);

// Protected - Create or update a review for a product
router.post("/:id/reviews", isAuthenticatedUser, createOrUpdateReview);

// Protected - Delete a review
router.delete("/:id/reviews/:reviewId", isAuthenticatedUser, deleteReview);

export default router;
