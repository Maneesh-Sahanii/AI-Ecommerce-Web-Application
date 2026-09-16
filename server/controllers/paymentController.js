import Razorpay from "razorpay";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export const createRazorpayOrder = catchAsyncErrors(async (req, res, next) => {
    const { amount } = req.body;

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        return next(new ErrorHandler("Invalid amount", 400));
    }

    const order = await razorpay.orders.create({
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: `receipt_${Date.now()}`,
    });

    res.status(200).json({
        success: true,
        order,
        keyId: process.env.RAZORPAY_KEY_ID,
    });
});
