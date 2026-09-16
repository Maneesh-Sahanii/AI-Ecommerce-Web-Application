import jwt from "jsonwebtoken";
import ErrorHandler from "./errorMiddleware.js";
import { catchAsyncErrors } from "./catchAsynError.js";
import database from "../database/db.js";

export const isAuthenticatedUser = catchAsyncErrors(async (req, res, next) => {
    const { token } = req.cookies;
    if (!token) {
        return next(new ErrorHandler("Please login to access this resource", 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    const result = await database.query("SELECT * FROM users WHERE id = $1", [decoded.id]);
    if (result.rows.length === 0) {
        return next(new ErrorHandler("User no longer exists", 401));
    }

    req.user = result.rows[0];
    next();
});

// Usage: authorizeRoles("Admin")
export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(
                new ErrorHandler(`Role (${req.user.role}) is not allowed to access this resource`, 403)
            );
        }
        next();
    };
};
