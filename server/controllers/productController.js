import { v2 as cloudinary } from "cloudinary";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";
import database from "../database/db.js";

// Helper: upload one or more files (from express-fileupload) to Cloudinary
// and return an array of { public_id, url } objects to store in the
// products.images JSONB column.
const uploadImagesToCloudinary = async (files) => {
    const fileArray = Array.isArray(files) ? files : [files];
    const uploaded = [];

    for (const file of fileArray) {
        const result = await cloudinary.uploader.upload(file.tempFilePath, {
            folder: "PRODUCT_IMAGES",
        });
        uploaded.push({ public_id: result.public_id, url: result.secure_url });
    }
    return uploaded;
};

export const createProduct = catchAsyncErrors(async (req, res, next) => {
    const { name, description, price, category, stock } = req.body;

    if (!name || !description || !price || !category || stock === undefined) {
        return next(
            new ErrorHandler("Please provide name, description, price, category and stock", 400)
        );
    }

    let images = [];
    if (req.files && req.files.images) {
        images = await uploadImagesToCloudinary(req.files.images);
    }

    const result = await database.query(
        `INSERT INTO products (name, description, price, category, stock, images, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [name, description, price, category, stock, JSON.stringify(images), req.user.id]
    );

    res.status(201).json({
        success: true,
        product: result.rows[0],
    });
});

export const getAllProducts = catchAsyncErrors(async (req, res, next) => {
    const {
        keyword,
        category,
        price_min,
        price_max,
        page = 1,
        limit = 12,
    } = req.query;

    const conditions = [];
    const values = [];
    let idx = 1;

    if (keyword) {
        conditions.push(`name ILIKE $${idx++}`);
        values.push(`%${keyword}%`);
    }
    if (category) {
        conditions.push(`category = $${idx++}`);
        values.push(category);
    }
    if (price_min) {
        conditions.push(`price >= $${idx++}`);
        values.push(price_min);
    }
    if (price_max) {
        conditions.push(`price <= $${idx++}`);
        values.push(price_max);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (Number(page) - 1) * Number(limit);

    const countResult = await database.query(
        `SELECT COUNT(*) FROM products ${whereClause}`,
        values
    );
    const totalProducts = Number(countResult.rows[0].count);

    const productsResult = await database.query(
        `SELECT * FROM products ${whereClause} ORDER BY created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
        [...values, limit, offset]
    );

    res.status(200).json({
        success: true,
        count: productsResult.rows.length,
        totalProducts,
        totalPages: Math.ceil(totalProducts / Number(limit)),
        currentPage: Number(page),
        products: productsResult.rows,
    });
});

export const getSingleProduct = catchAsyncErrors(async (req, res, next) => {
    const { id } = req.params;

    const result = await database.query("SELECT * FROM products WHERE id = $1", [id]);
    if (result.rows.length === 0) {
        return next(new ErrorHandler("Product not found", 404));
    }

    res.status(200).json({
        success: true,
        product: result.rows[0],
    });
});

export const updateProduct = catchAsyncErrors(async (req, res, next) => {
    const { id } = req.params;
    const { name, description, price, category, stock } = req.body;

    const existing = await database.query("SELECT * FROM products WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
        return next(new ErrorHandler("Product not found", 404));
    }

    let images = existing.rows[0].images;

    // If new images were uploaded, replace the old ones (and clean up Cloudinary
    // so we don't leak storage on every edit).
    if (req.files && req.files.images) {
        for (const img of images) {
            if (img.public_id) {
                await cloudinary.uploader.destroy(img.public_id);
            }
        }
        images = await uploadImagesToCloudinary(req.files.images);
    }

    const result = await database.query(
        `UPDATE products
         SET name = $1, description = $2, price = $3, category = $4, stock = $5, images = $6
         WHERE id = $7 RETURNING *`,
        [
            name ?? existing.rows[0].name,
            description ?? existing.rows[0].description,
            price ?? existing.rows[0].price,
            category ?? existing.rows[0].category,
            stock ?? existing.rows[0].stock,
            JSON.stringify(images),
            id,
        ]
    );

    res.status(200).json({
        success: true,
        product: result.rows[0],
    });
});

export const deleteProduct = catchAsyncErrors(async (req, res, next) => {
    const { id } = req.params;

    const existing = await database.query("SELECT * FROM products WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
        return next(new ErrorHandler("Product not found", 404));
    }

    for (const img of existing.rows[0].images) {
        if (img.public_id) {
            await cloudinary.uploader.destroy(img.public_id);
        }
    }

    await database.query("DELETE FROM products WHERE id = $1", [id]);

    res.status(200).json({
        success: true,
        message: "Product deleted successfully",
    });
});
