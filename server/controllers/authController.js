import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";
import database from "../database/db.js";
import bcrypt from "bcryptjs";
import { sendToken } from "../utils/jwtToken.js";

export const registerUser = catchAsyncErrors(async (req, res, next) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return next(new ErrorHandler("Please provide name, email, and password", 400));
    }

    const isAlreadyRegistered = await database.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );
    if (isAlreadyRegistered.rows.length > 0) {
        return next(new ErrorHandler("User already registered with this email.", 400));
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Proper parameterized INSERT — the old version wrote "SELECT ... VALUES"
    // (invalid SQL) and interpolated raw variables into the string directly,
    // which is also a SQL-injection risk.
    const result = await database.query(
        `INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *`,
        [name, email, hashedPassword]
    );

    const user = result.rows[0]; // was result.row[0] — pg returns `.rows`, plural
    sendToken(user, 201, "User registered successfully", res);
});

export const login = catchAsyncErrors(async (req, res, next) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return next(new ErrorHandler("Please provide email and password", 400));
    }

    const result = await database.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );
    const user = result.rows[0];
    if (!user) {
        return next(new ErrorHandler("Invalid email or password", 401));
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);
    if (!isPasswordMatched) {
        return next(new ErrorHandler("Invalid email or password", 401));
    }

    sendToken(user, 200, "Logged in successfully", res);
});

export const getUser = catchAsyncErrors(async (req, res, next) => {
    // req.user is set by the isAuthenticatedUser middleware
    const { password, ...safeUser } = req.user;
    res.status(200).json({
        success: true,
        user: safeUser,
    });
});

export const logout = catchAsyncErrors(async (req, res, next) => {
    res
        .status(200)
        .cookie("token", "", {
            expires: new Date(Date.now()),
            httpOnly: true,
        })
        .json({
            success: true,
            message: "Logged out successfully",
        });
});