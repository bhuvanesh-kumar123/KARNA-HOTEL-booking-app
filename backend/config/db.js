const mysql = require('mysql2/promise');
const env = require('./env');
const { TABLES, TABLE_NAMES } = require('./schema');

let pool = null;

const getPool = () => {
  if (!pool) throw new Error('Database is not connected. Call connectDB() first.');
  return pool;
};

const ensureSchema = async () => {
  for (const sql of TABLES) {
    await getPool().query(sql);
  }
};

const connectDB = async () => {
  const { host, port, user, password, name } = env.db;

  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error('DB_NAME may only contain letters, numbers and underscores');
  }

  // Connect without a database first so a fresh XAMPP install can be used
  // without creating karna_hotel_db by hand.
  const admin = await mysql.createConnection({ host, port, user, password });
  try {
    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await admin.end();
  }

  pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database: name,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_SIZE) || 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    decimalNumbers: true,
  });

  await pool.query('SELECT 1');
  await ensureSchema();

  // eslint-disable-next-line no-console
  console.log(`[db] MySQL connected: ${name} at ${host}:${port}`);
  return pool;
};

const disconnectDB = async () => {
  if (pool) {
    await pool.end();
    pool = null;
  }
};

// Used by the integration test suite between tests.
const truncateAll = async () => {
  const db = getPool();
  for (const table of TABLE_NAMES) {
    await db.query(`TRUNCATE TABLE \`${table}\``);
  }
};

module.exports = { connectDB, disconnectDB, ensureSchema, getPool, truncateAll };
