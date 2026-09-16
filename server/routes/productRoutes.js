import express from "express";
import {
    createProduct,
    getAllProducts,
    getSingleProduct,
    updateProduct,
    deleteProduct,
} from "../controllers/productController.js";
import { isAuthenticatedUser, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

// Public
router.get("/", getAllProducts);
router.get("/:id", getSingleProduct);

// Admin only
router.post("/", isAuthenticatedUser, authorizeRoles("admin"), createProduct);
router.put("/:id", isAuthenticatedUser, authorizeRoles("admin"), updateProduct);
router.delete("/:id", isAuthenticatedUser, authorizeRoles("admin"), deleteProduct);

export default router;
