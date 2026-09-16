import database from "./database/db.js";

async function checkRole() {
    try {
        const result = await database.query(
            "SELECT id, email, role, length(role) AS role_length FROM users WHERE email = 'admin@test.com'"
        );
        console.log(JSON.stringify(result.rows, null, 2));
        process.exit(0);
    } catch (error) {
        console.error("Error:", error.message);
        process.exit(1);
    }
}

checkRole();