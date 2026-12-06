import express from "express";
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

router.post("/register", registerUser);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.put("/reset-password/:token", resetPassword);
router.get("/me", isAuthenticatedUser, getUser);
router.get("/logout", isAuthenticatedUser, logout);
router.put("/update-password", isAuthenticatedUser, updatePassword);
router.put("/update-profile", isAuthenticatedUser, updateProfile);

export default router;
