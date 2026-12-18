// The integration suite runs against a disposable MySQL/MariaDB database on the
// local server (XAMPP). Set DB_NAME before the config module reads .env.
process.env.NODE_ENV = 'test';
process.env.SEED_ON_START = 'false';
process.env.DB_NAME = process.env.DB_NAME_TEST || 'karna_hotel_test';

const { connectDB, disconnectDB, truncateAll } = require('../config/db');

beforeAll(async () => {
  await connectDB();
}, 60000);

afterEach(async () => {
  await truncateAll();
});

afterAll(async () => {
  await disconnectDB();
});
