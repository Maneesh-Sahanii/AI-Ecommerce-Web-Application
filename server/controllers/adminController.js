import pool from "../database/db.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";

export const getDashboardStats = catchAsyncErrors(async (req, res) => {
    const [
        revenueResult,
        ordersResult,
        usersResult,
        productsResult,
        orderStatusResult,
        topProductsResult,
        recentOrdersResult,
        revenueLast7DaysResult,
    ] = await Promise.all([
        pool.query(
            "SELECT COALESCE(SUM(total_price), 0) AS total FROM orders WHERE order_status != 'cancelled'"
        ),
        pool.query("SELECT COUNT(*) FROM orders"),
        pool.query("SELECT COUNT(*) FROM users WHERE role = 'user'"),
        pool.query("SELECT COUNT(*) FROM products"),
        pool.query("SELECT order_status, COUNT(*) FROM orders GROUP BY order_status"),
        pool.query(
            `SELECT p.id, p.name, SUM(oi.quantity) AS total_sold
             FROM order_items oi
             JOIN products p ON p.id = oi.product_id
             GROUP BY p.id, p.name
             ORDER BY total_sold DESC
             LIMIT 5`
        ),
        pool.query(
            `SELECT id, buyer_id, total_price, order_status, created_at
             FROM orders
             ORDER BY created_at DESC
             LIMIT 5`
        ),
        pool.query(
            `SELECT DATE(created_at) AS date, COALESCE(SUM(total_price), 0) AS revenue
             FROM orders
             WHERE created_at >= NOW() - INTERVAL '7 days'
               AND order_status != 'cancelled'
             GROUP BY DATE(created_at)
             ORDER BY date`
        ),
    ]);

    res.status(200).json({
        success: true,
        totalRevenue: Number(revenueResult.rows[0].total),
        totalOrders: Number(ordersResult.rows[0].count),
        totalUsers: Number(usersResult.rows[0].count),
        totalProducts: Number(productsResult.rows[0].count),
        orderStatusBreakdown: orderStatusResult.rows,
        topSellingProducts: topProductsResult.rows,
        recentOrders: recentOrdersResult.rows,
        revenueLast7Days: revenueLast7DaysResult.rows,
    });
});

export const getAllUsers = catchAsyncErrors(async (req, res) => {
    const result = await pool.query(
        "SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC"
    );

    res.status(200).json({
        success: true,
        users: result.rows,
    });
});

export const deleteUser = catchAsyncErrors(async (req, res, next) => {
    const { id } = req.params;
    const userResult = await pool.query("SELECT role FROM users WHERE id = $1", [id]);

    if (userResult.rows.length === 0) {
        return next(new ErrorHandler("User not found", 404));
    }

    if (userResult.rows[0].role === "admin") {
        return next(new ErrorHandler("Admin users cannot be deleted", 400));
    }

    const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING id", [id]);

    res.status(200).json({
        success: true,
        message: "User deleted successfully",
        userId: result.rows[0].id,
    });
});