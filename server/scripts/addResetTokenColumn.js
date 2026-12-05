import pool from "../database/db.js";

async function addResetTokenColumn() {
    try {
        await pool.query(
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_token TEXT"
        );
        console.log("reset_password_token column added");
    } catch (error) {
        console.error(error.message);
    } finally {
        process.exit();
    }
}

addResetTokenColumn();
