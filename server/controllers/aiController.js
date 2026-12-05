import { GoogleGenerativeAI } from "@google/generative-ai";
import pool from "../database/db.js";
import { catchAsyncErrors } from "../middlewares/catchAsynError.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const aiFilteredProducts = catchAsyncErrors(async (req, res, next) => {
    const { query } = req.body;

    if (typeof query !== "string" || !query.trim()) {
        return next(new ErrorHandler("Please provide a search query", 400));
    }

    const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
});
    const prompt = `Extract product search filters from this query as strict JSON with this exact shape:
{ "category": string or null, "minPrice": number or null, "maxPrice": number or null, "keywords": array of strings }
Set category to one broad product-type noun only, in lowercase and singular or plural (for example: "shoe", "shoes", "shirt", "shirts", "watch", "watches"). Never include adjectives or styles in category.
Put adjectives and styles (such as formal, casual, leather, or red) in keywords instead.
Use null for category, minPrice, or maxPrice when the query does not mention them. Do not infer missing filters.
Query: ${JSON.stringify(query.trim())}
Respond with ONLY the JSON object, nothing else.`;

    let responseText;
    try {
        const result = await model.generateContent(prompt);
        responseText = result.response.text();
    } catch (err) {
        console.error("Gemini error:", err.message);
        return next(
            new ErrorHandler("AI search is temporarily unavailable, please try again", 503)
        );
    }

    let extractedFilters;
    try {
        extractedFilters = JSON.parse(responseText);
    } catch {
        const strippedResponse = responseText
            .replace(/^\s*```(?:json)?\s*/i, "")
            .replace(/\s*```\s*$/, "");

        try {
            extractedFilters = JSON.parse(strippedResponse);
        } catch {
            return next(new ErrorHandler("AI search returned an invalid response", 502));
        }
    }

    const { category, minPrice, maxPrice, keywords } = extractedFilters ?? {};
    const validPrice = (value) => value === null || (typeof value === "number" && Number.isFinite(value));
    if (
        !(category === null || typeof category === "string") ||
        !validPrice(minPrice) ||
        !validPrice(maxPrice) ||
        !Array.isArray(keywords) ||
        !keywords.every((keyword) => typeof keyword === "string")
    ) {
        return next(new ErrorHandler("AI search returned invalid filters", 502));
    }

    const conditions = [];
    const values = [];
    let parameterIndex = 1;

    if (category !== null) {
        conditions.push(`(category ILIKE $${parameterIndex} OR name ILIKE $${parameterIndex} OR description ILIKE $${parameterIndex})`);
        values.push(`%${category}%`);
        parameterIndex++;
    }
    if (minPrice !== null) {
        conditions.push(`price >= $${parameterIndex++}`);
        values.push(minPrice);
    }
    if (maxPrice !== null) {
        conditions.push(`price <= $${parameterIndex++}`);
        values.push(maxPrice);
    }
    if (keywords.length > 0) {
        const keywordConditions = keywords.map((keyword) => {
            const placeholder = `$${parameterIndex++}`;
            values.push(`%${keyword}%`);
            return `(name ILIKE ${placeholder} OR description ILIKE ${placeholder})`;
        });
        conditions.push(`(${keywordConditions.join(" OR ")})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    values.push(20);

    const result = await pool.query(
        `SELECT * FROM products ${whereClause} ORDER BY created_at DESC LIMIT $${parameterIndex}`,
        values
    );

    res.status(200).json({
        success: true,
        extractedFilters,
        count: result.rows.length,
        products: result.rows,
    });
});