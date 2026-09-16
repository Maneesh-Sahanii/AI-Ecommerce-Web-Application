import express from "express";
import {
    getDashboardStats,
    getAllUsers,
    deleteUser,
} from "../controllers/adminController.js";
import { isAuthenticatedUser, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

router.get("/stats", isAuthenticatedUser, authorizeRoles("admin"), getDashboardStats);
router.get("/users", isAuthenticatedUser, authorizeRoles("admin"), getAllUsers);
router.delete("/users/:id", isAuthenticatedUser, authorizeRoles("admin"), deleteUser);

export default router;
