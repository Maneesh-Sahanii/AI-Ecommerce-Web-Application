import express from "express";
import { aiFilteredProducts } from "../controllers/aiController.js";

const router = express.Router();

router.post("/filter", aiFilteredProducts);

export default router;