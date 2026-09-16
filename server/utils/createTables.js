import { createUserTable } from "../models/userTables.js";
import { createOrderItemTable } from "../models/orderItems.js";
import { createOrdersTable } from "../models/ordersTable.js";
import { createPaymentsTable } from "../models/paymentsTable.js";
import { createProductReviewsTable } from "../models/productReviewsTable.js";
import { createProductsTable } from "../models/productTable.js";
import { createShippingInfoTable } from "../models/shippinginfoTable.js";
import { connectDatabase, ensureExtensions } from "../database/db.js";

export const createTables = async () => {
  try {
    await connectDatabase();
    await ensureExtensions();
    await createUserTable();
    await createProductsTable();
    await createOrdersTable();
    await createOrderItemTable();
    await createPaymentsTable();
    await createProductReviewsTable();
    await createShippingInfoTable();
    console.log("✅ All tables created successfully.");
  } catch (error) {
    console.error("Error creating tables:", error);
    process.exit(1);
  }
};