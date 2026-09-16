import express from "express";
import { createRazorpayOrder } from "../controllers/paymentController.js";
import { isAuthenticatedUser } from "../middlewares/auth.js";

const router = express.Router();

router.post("/create-order", isAuthenticatedUser, createRazorpayOrder);

export default router;
