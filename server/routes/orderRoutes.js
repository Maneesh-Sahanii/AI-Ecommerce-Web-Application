import express from "express";
import {
    placeOrder,
    getMyOrders,
    getSingleOrder,
    getAllOrders,
    updateOrderStatus,
    deleteOrder,
} from "../controllers/orderController.js";
import { isAuthenticatedUser, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

router.post("/", isAuthenticatedUser, placeOrder);
router.get("/my-orders", isAuthenticatedUser, getMyOrders);
router.get("/admin/all", isAuthenticatedUser, authorizeRoles("admin"), getAllOrders);
router.get("/:id", isAuthenticatedUser, getSingleOrder);
router.put("/:id/status", isAuthenticatedUser, authorizeRoles("admin"), updateOrderStatus);
router.delete("/:id", isAuthenticatedUser, authorizeRoles("admin"), deleteOrder);

export default router;
