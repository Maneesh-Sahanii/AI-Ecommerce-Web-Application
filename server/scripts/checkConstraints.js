import database from "./database/db.js";

async function checkConstraints() {
    try {
        const result = await database.query(`
            SELECT constraint_name, constraint_type
            FROM information_schema.table_constraints
            WHERE table_name = 'users'
        `);
        
        console.log("Constraints on 'users' table:");
        console.log(result.rows);
        
        // Also check the exact constraint
        const checkResult = await database.query(`
            SELECT con.conname, pg_get_constraintdef(con.oid)
            FROM pg_constraint con
            WHERE con.conrelid = 'users'::regclass
        `);
        
        console.log("\nDetailed constraint definitions:");
        console.log(checkResult.rows);
        
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error.message);
        process.exit(1);
    }
}

checkConstraints();
