import database from "../database/db.js";

async function setAdminRole() {
    try {
        console.log("Setting role to 'admin' (lowercase)...");
        
        const updateResult = await database.query(
            "UPDATE users SET role = $1 WHERE email = $2 RETURNING id, email, role",
            ["admin", "admin2@test.com"]
        );
        
        if (updateResult.rows.length > 0) {
            console.log("✅ Admin role updated successfully:");
            console.log(updateResult.rows[0]);
        } else {
            console.log("❌ User not found");
        }
        
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error.message);
        process.exit(1);
    }
}

setAdminRole();
