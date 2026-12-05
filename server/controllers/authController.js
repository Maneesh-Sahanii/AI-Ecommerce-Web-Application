import crypto from "crypto";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";
import database from "../database/db.js";
import bcrypt from "bcryptjs";
import { sendToken } from "../utils/jwtToken.js";
import sendEmail from "../utils/sendEmail.js";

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

export const forgotPassword = catchAsyncErrors(async (req, res, next) => {
    const { email } = req.body ?? {};
    if (!email) {
        return next(new ErrorHandler("Please provide your email", 400));
    }

    const result = await database.query(
        "SELECT id, email FROM users WHERE email = $1",
        [email]
    );
    const user = result.rows[0];
    const responseMessage = "If this email is registered, a reset link has been sent";

    if (!user) {
        return res.status(200).json({ success: true, message: responseMessage });
    }

    const rawToken = crypto.randomBytes(20).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

    await database.query(
        `UPDATE users
         SET reset_password_token = $1,
             reset_password_expires = NOW() + interval '15 minutes'
         WHERE id = $2`,
        [hashedToken, user.id]
    );

    const resetUrl = `${process.env.FRONTEND_URL}/password/reset/${rawToken}`;
    try {
        await sendEmail({
            email: user.email,
            subject: "Password Reset",
            message: `Use this link to reset your password:\n\n${resetUrl}\n\nThis link expires in 15 minutes.`,
        });
    } catch (err) {
        console.error("Email error:", err.message);
        await database.query(
            `UPDATE users
             SET reset_password_token = NULL,
                 reset_password_expires = NULL
             WHERE id = $1 AND reset_password_token = $2`,
            [user.id, hashedToken]
        );
        return next(new ErrorHandler("Email could not be sent, please try again", 500));
    }

    return res.status(200).json({ success: true, message: responseMessage });
});

export const resetPassword = catchAsyncErrors(async (req, res, next) => {
    const { token } = req.params;
    const { password, confirmPassword } = req.body ?? {};

    if (!token || !password || !confirmPassword) {
        return next(
            new ErrorHandler("Please provide token, password and confirm password", 400)
        );
    }
    if (password !== confirmPassword) {
        return next(new ErrorHandler("Passwords do not match", 400));
    }
    if (typeof password !== "string" || password.length < 8) {
        return next(new ErrorHandler("Password must be at least 8 characters long", 400));
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const result = await database.query(
        `SELECT * FROM users
         WHERE reset_password_token = $1 AND reset_password_expires > NOW()`,
        [hashedToken]
    );
    const user = result.rows[0];
    if (!user) {
        return next(new ErrorHandler("Reset token is invalid or has expired", 400));
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const updateResult = await database.query(
        `UPDATE users
         SET password = $1,
             reset_password_token = NULL,
             reset_password_expires = NULL,
             updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [hashedPassword, user.id]
    );

    sendToken(updateResult.rows[0], 200, "Password reset successful", res);
});