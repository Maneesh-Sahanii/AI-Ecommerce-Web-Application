import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";
import database from "../database/db.js";

// Helper function to recalculate and update product ratings and review count
const updateProductRatings = async (productId) => {
    try {
        // Get average rating and review count
        const result = await database.query(
            `SELECT AVG(rating) as avg_rating, COUNT(*) as review_count 
             FROM reviews WHERE product_id = $1`,
            [productId]
        );

        const avgRating = result.rows[0].avg_rating ? parseFloat(result.rows[0].avg_rating) : 0;
        const reviewCount = parseInt(result.rows[0].review_count) || 0;

        // Update the products table with new ratings and review count
        await database.query(
            `UPDATE products SET ratings = $1, num_reviews = $2 WHERE id = $3`,
            [avgRating, reviewCount, productId]
        );
    } catch (error) {
        console.error("Error updating product ratings:", error);
        throw error;
    }
};

export const createOrUpdateReview = catchAsyncErrors(async (req, res, next) => {
    const { id: productId } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user.id;

    // Validate input
    if (rating === undefined || rating === null || !comment) {
        return next(new ErrorHandler("Please provide rating and comment", 400));
    }

    if (rating < 0 || rating > 5) {
        return next(new ErrorHandler("Rating must be between 0 and 5", 400));
    }

    // Check if product exists
    const productResult = await database.query(
        "SELECT id FROM products WHERE id = $1",
        [productId]
    );

    if (productResult.rows.length === 0) {
        return next(new ErrorHandler("Product not found", 404));
    }

    // Check if review already exists for this product + user combination
    const existingReview = await database.query(
        `SELECT id FROM reviews WHERE product_id = $1 AND user_id = $2`,
        [productId, userId]
    );

    let updatedReview;
    let isUpdate = false;

    if (existingReview.rows.length > 0) {
        // UPDATE existing review
        const reviewId = existingReview.rows[0].id;
        const updateResult = await database.query(
            `UPDATE reviews SET rating = $1, comment = $2 
             WHERE id = $3 RETURNING *`,
            [rating, comment, reviewId]
        );
        updatedReview = updateResult.rows[0];
        isUpdate = true;
    } else {
        // INSERT new review
        const insertResult = await database.query(
            `INSERT INTO reviews (product_id, user_id, rating, comment, created_at)
             VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP) RETURNING *`,
            [productId, userId, rating, comment]
        );
        updatedReview = insertResult.rows[0];
    }

    // Recalculate product ratings and review count
    await updateProductRatings(productId);

    // Get the updated product
    const product = await database.query(
        "SELECT * FROM products WHERE id = $1",
        [productId]
    );

    res.status(isUpdate ? 200 : 201).json({
        success: true,
        message: isUpdate ? "Review updated successfully" : "Review created successfully",
        review: updatedReview,
        product: product.rows[0],
    });
});

export const getProductReviews = catchAsyncErrors(async (req, res, next) => {
    const { id: productId } = req.params;

    // Verify product exists
    const productCheck = await database.query(
        "SELECT id FROM products WHERE id = $1",
        [productId]
    );

    if (productCheck.rows.length === 0) {
        return next(new ErrorHandler("Product not found", 404));
    }

    // Get all reviews for the product with user names
    const result = await database.query(
        `SELECT 
            r.id,
            r.product_id,
            r.user_id,
            r.rating,
            r.comment,
            r.created_at,
            u.name as user_name
         FROM reviews r
         JOIN users u ON r.user_id = u.id
         WHERE r.product_id = $1
         ORDER BY r.created_at DESC`,
        [productId]
    );

    res.status(200).json({
        success: true,
        count: result.rows.length,
        reviews: result.rows,
    });
});

export const deleteReview = catchAsyncErrors(async (req, res, next) => {
    const { reviewId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Get the review to verify it exists and get product_id
    const reviewResult = await database.query(
        "SELECT * FROM reviews WHERE id = $1",
        [reviewId]
    );

    if (reviewResult.rows.length === 0) {
        return next(new ErrorHandler("Review not found", 404));
    }

    const review = reviewResult.rows[0];

    // Check authorization: only review owner or admin can delete
    if (review.user_id !== userId && userRole !== "admin") {
        return next(new ErrorHandler("You are not authorized to delete this review", 403));
    }

    const productId = review.product_id;

    // Delete the review
    await database.query(
        "DELETE FROM reviews WHERE id = $1",
        [reviewId]
    );

    // Recalculate product ratings and review count
    await updateProductRatings(productId);

    // Get the updated product
    const product = await database.query(
        "SELECT * FROM products WHERE id = $1",
        [productId]
    );

    res.status(200).json({
        success: true,
        message: "Review deleted successfully",
        product: product.rows[0],
    });
});
