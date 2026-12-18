/* eslint-disable no-console */
const { connectDB, disconnectDB, getPool } = require('../config/db');
const { TABLE_NAMES } = require('../config/schema');
const env = require('../config/env');

/**
 * Standalone connectivity check for MySQL / MariaDB (XAMPP by default).
 * Loads backend/.env, opens the pool, ensures the schema exists, prints the
 * server/database details and row counts, then disconnects.
 *
 * Usage: npm run db:check
 */
const run = async () => {
  const started = Date.now();

  try {
    await connectDB();

    const [info] = await getPool().query(
      'SELECT VERSION() AS version, DATABASE() AS db, @@hostname AS host'
    );
    const details = info[0];

    console.log(`[db:check] Connected to ${details.host} (MySQL/MariaDB ${details.version})`);
    console.log(`[db:check] Database: ${details.db}`);
    console.log(`[db:check] Latency: ${Date.now() - started} ms`);
    console.log(`[db:check] Tables: ${TABLE_NAMES.length}`);

    for (const table of TABLE_NAMES) {
      const [rows] = await getPool().query(`SELECT COUNT(*) AS count FROM \`${table}\``);
      console.log(`  - ${table}: ${rows[0].count}`);
    }
  } catch (err) {
    console.error(`[db:check] Connection failed: ${err.message}`);
    console.error(
      `[db:check] Check that XAMPP MySQL is running and backend/.env points at it (${env.db.host}:${env.db.port}).`
    );
    process.exitCode = 1;
  } finally {
    await disconnectDB().catch(() => {});
  }
};

run();
