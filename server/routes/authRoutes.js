import express from "express";
import { rateLimit } from "express-rate-limit";
import {
    registerUser,
    login,
    getUser,
    logout,
    forgotPassword,
    resetPassword,
    updatePassword,
    updateProfile,
} from "../controllers/authController.js";
import { isAuthenticatedUser } from "../middlewares/auth.js";

const router = express.Router();
const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: "Too many reset requests, please try again later",
        });
    },
});

router.post("/register", registerUser);
router.post("/login", login);
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.put("/reset-password/:token", resetPassword);
router.get("/me", isAuthenticatedUser, getUser);
router.get("/logout", isAuthenticatedUser, logout);
router.put("/update-password", isAuthenticatedUser, updatePassword);
router.put("/update-profile", isAuthenticatedUser, updateProfile);

export default router;
