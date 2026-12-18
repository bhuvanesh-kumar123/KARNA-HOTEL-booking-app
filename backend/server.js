const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

let server;

const start = async () => {
  try {
    await connectDB();

    if (!env.isProd && process.env.SEED_ON_START !== 'false') {
      const { ensureSeed } = require('./seed/seed');
      await ensureSeed();
    }

    server = app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`\n  KARNA HOTEL API listening on http://localhost:${env.port} [${env.nodeEnv}]`);
      // eslint-disable-next-line no-console
      console.log(`  Razorpay: ${env.razorpayEnabled ? 'enabled' : 'not configured (COD only)'}`);
      // eslint-disable-next-line no-console
      console.log(`  Cloudinary: ${env.cloudinaryEnabled ? 'enabled' : 'local uploads'}\n`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[fatal] Failed to start server:', err.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  // eslint-disable-next-line no-console
  console.log(`\n[shutdown] ${signal} received, closing server...`);
  if (server) {
    server.close(async () => {
      const { disconnectDB } = require('./config/db');
      await disconnectDB();
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  // eslint-disable-next-line no-console
  console.error('[unhandledRejection]', reason);
});

start();
