import crypto from "crypto";
import pool from "../database/db.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";

const isAdmin = (req) => req.user?.role === "admin";

const ensureAdmin = (req, next) => {
    if (!isAdmin(req)) {
        next(new ErrorHandler("Only admins can access this resource", 403));
        return false;
    }
    return true;
};

export const placeOrder = catchAsyncErrors(async (req, res, next) => {
    const {
        items,
        shippingInfo,
        taxPrice,
        shippingPrice,
        totalPrice,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
    } = req.body;
    const buyerId = req.user.id;

    const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

    if (expectedSignature !== razorpaySignature) {
        return next(new ErrorHandler("Payment verification failed", 400));
    }

    if (!Array.isArray(items) || items.length === 0) {
        return next(new ErrorHandler("Order items are required", 400));
    }

    let client;
    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const orderResult = await client.query(
            `INSERT INTO orders (buyer_id, total_price, tax_price, shipping_price)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [buyerId, totalPrice, taxPrice, shippingPrice]
        );
        const orderId = orderResult.rows[0].id;

        for (const item of items) {
            const stockResult = await client.query(
                "SELECT stock FROM products WHERE id = $1 FOR UPDATE",
                [item.productId]
            );

            if (stockResult.rows.length === 0) {
                throw new Error(`Product ${item.productId} not found`);
            }

            const availableStock = stockResult.rows[0].stock;
            if (availableStock < item.quantity) {
                throw new Error(
                    `Insufficient stock for product ${item.productId}. Available stock: ${availableStock}`
                );
            }

            await client.query(
                `INSERT INTO order_items
                    (order_id, product_id, quantity, price, image, title)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [orderId, item.productId, item.quantity, item.price, item.image, item.title]
            );

            await client.query(
                "UPDATE products SET stock = stock - $1 WHERE id = $2",
                [item.quantity, item.productId]
            );
        }

        await client.query(
            `INSERT INTO shipping_info
                (order_id, full_name, state, city, country, address, pincode, phone)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                orderId,
                shippingInfo.fullName,
                shippingInfo.state,
                shippingInfo.city,
                shippingInfo.country,
                shippingInfo.address,
                shippingInfo.pincode,
                shippingInfo.phone,
            ]
        );

        await client.query(
            `INSERT INTO payments
                (order_id, payment_type, payment_status, payment_intent_id)
             VALUES ($1, $2, $3, $4)`,
            [orderId, "Online", "Paid", razorpayPaymentId]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            orderId,
            message: "Order placed successfully",
        });
    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }
        return next(new ErrorHandler(error.message, 400));
    } finally {
        if (client) {
            client.release();
        }
    }
});

export const getMyOrders = catchAsyncErrors(async (req, res, next) => {
    const result = await pool.query(
        `SELECT
            o.*,
            COALESCE(
                json_agg(oi ORDER BY oi.created_at) FILTER (WHERE oi.id IS NOT NULL),
                '[]'::json
            ) AS order_items
         FROM orders o
         LEFT JOIN order_items oi ON oi.order_id = o.id
         WHERE o.buyer_id = $1
         GROUP BY o.id
         ORDER BY o.created_at DESC`,
        [req.user.id]
    );

    res.status(200).json({
        success: true,
        orders: result.rows,
    });
});

export const getSingleOrder = catchAsyncErrors(async (req, res, next) => {
    const { id } = req.params;
    const query = isAdmin(req)
        ? `SELECT
                o.*,
                COALESCE(
                    json_agg(oi ORDER BY oi.created_at) FILTER (WHERE oi.id IS NOT NULL),
                    '[]'::json
                ) AS order_items,
                row_to_json(si) AS shipping_info
           FROM orders o
           LEFT JOIN order_items oi ON oi.order_id = o.id
           LEFT JOIN shipping_info si ON si.order_id = o.id
           WHERE o.id = $1
           GROUP BY o.id, si.id`
        : `SELECT
                o.*,
                COALESCE(
                    json_agg(oi ORDER BY oi.created_at) FILTER (WHERE oi.id IS NOT NULL),
                    '[]'::json
                ) AS order_items,
                row_to_json(si) AS shipping_info
           FROM orders o
           LEFT JOIN order_items oi ON oi.order_id = o.id
           LEFT JOIN shipping_info si ON si.order_id = o.id
           WHERE o.id = $1 AND o.buyer_id = $2
           GROUP BY o.id, si.id`;
    const values = isAdmin(req) ? [id] : [id, req.user.id];
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
        return next(new ErrorHandler("Order not found", 404));
    }

    res.status(200).json({
        success: true,
        order: result.rows[0],
    });
});

export const getAllOrders = catchAsyncErrors(async (req, res, next) => {
    if (!ensureAdmin(req, next)) return;

    const result = await pool.query(
        `SELECT
            o.*,
            COALESCE(
                json_agg(oi ORDER BY oi.created_at) FILTER (WHERE oi.id IS NOT NULL),
                '[]'::json
            ) AS order_items
         FROM orders o
         LEFT JOIN order_items oi ON oi.order_id = o.id
         GROUP BY o.id
         ORDER BY o.created_at DESC`
    );

    res.status(200).json({
        success: true,
        orders: result.rows,
    });
});

export const updateOrderStatus = catchAsyncErrors(async (req, res, next) => {
    if (!ensureAdmin(req, next)) return;

    const { id } = req.params;
    const { orderStatus } = req.body;
    const result = await pool.query(
        "UPDATE orders SET order_status = $1 WHERE id = $2 RETURNING *",
        [orderStatus, id]
    );

    if (result.rows.length === 0) {
        return next(new ErrorHandler("Order not found", 404));
    }

    res.status(200).json({
        success: true,
        order: result.rows[0],
    });
});

export const deleteOrder = catchAsyncErrors(async (req, res, next) => {
    if (!ensureAdmin(req, next)) return;

    const { id } = req.params;
    const result = await pool.query("DELETE FROM orders WHERE id = $1 RETURNING id", [id]);

    if (result.rows.length === 0) {
        return next(new ErrorHandler("Order not found", 404));
    }

    res.status(200).json({
        success: true,
        message: "Order deleted successfully",
    });
});
