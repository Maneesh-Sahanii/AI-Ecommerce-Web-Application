import express from "express";
import { rateLimit } from "express-rate-limit";
import { aiFilteredProducts } from "../controllers/aiController.js";

const router = express.Router();

const aiSearchLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: "Too many AI searches, please try again in a minute",
        });
    },
});

router.post("/filter", aiSearchLimiter, aiFilteredProducts);

export default router;