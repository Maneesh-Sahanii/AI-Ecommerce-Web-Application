import database from "./database/db.js";

async function fixRoleConstraint() {
    try {
        console.log("Dropping old role check constraint...");
        await database.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`);

        console.log("Normalizing any existing 'Admin' rows to lowercase 'admin'...");
        await database.query(`UPDATE users SET role = 'admin' WHERE role = 'Admin';`);

        console.log("Adding corrected lowercase constraint...");
        await database.query(
            `ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));`
        );

        console.log("✅ role constraint fixed — now enforces lowercase 'user' / 'admin'.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error.message);
        process.exit(1);
    }
}

fixRoleConstraint();