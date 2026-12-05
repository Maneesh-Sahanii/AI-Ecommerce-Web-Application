import cookieParser from 'cookie-parser';
import fileUpload from 'express-fileupload';
import express from 'express';
import { config } from 'dotenv';
import cors from 'cors';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createTables } from './utils/createTables.js';
import { errorMiddleware } from './middlewares/errorMiddleware.js';
import authRouter from './routes/authRoutes.js';
import productRouter from './routes/productRoutes.js';
import reviewRouter from './routes/reviewRoutes.js';
import paymentRouter from './routes/paymentRoutes.js';
import orderRouter from './routes/orderRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import aiRouter from './routes/aiRoutes.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
config({ path: join(__dirname, 'config', 'config.env') });

app.use(
    cors({
        origin: [process.env.FRONTEND_URL, process.env.DASHBOARD_URL],
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Make sure the temp upload dir exists, or express-fileupload throws on first upload
const uploadDir = join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

app.use(fileUpload({
    tempFileDir: uploadDir,
    useTempFiles: true,
}));

createTables();

// ----- Routes (must be registered BEFORE errorMiddleware) -----
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/products', productRouter);
app.use('/api/v1/products', reviewRouter);
app.use('/api/v1/payments', paymentRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/ai', aiRouter);
// errorMiddleware must always be last — it only catches errors from
// routes registered above it.
app.use(errorMiddleware);

export default app;
