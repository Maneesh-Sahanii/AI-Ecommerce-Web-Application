import { config } from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import pkg from 'pg';

const { Pool } = pkg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, '..', 'config', 'config.env') });

const normalizeDbPassword = (value) => {
    if (!value) return '123456';
    return value.replace(/^['"]|['"]$/g, '').trim();
};

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'postgres',
    password: normalizeDbPassword(process.env.DB_PASSWORD),
    port: Number(process.env.DB_PORT || 5432),
});

pool.on('error', (err) => {
    console.error('Unexpected error on idle Postgres client', err);
});

export const connectDatabase = async () => {
    try {
        const client = await pool.connect();
        console.log('Connected to the database successfully');
        client.release();
    } catch (error) {
        console.error('Database connection failed:', error);
        throw error;
    }
};

export const ensureExtensions = async () => {
    try {
        await pool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto;');
        console.log('✅ pgcrypto extension ready');
    } catch (error) {
        console.error('❌ Failed to enable pgcrypto extension:', error);
        throw error;
    }
};

export default pool;
