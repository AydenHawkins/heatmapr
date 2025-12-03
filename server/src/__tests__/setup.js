// Load test-specific environment variables
require("dotenv").config({ path: ".env.test" });

// Set test environment
process.env.NODE_ENV = "test";

// SAFEGUARD: Prevent tests from running against production database
const dbUrl = process.env.DATABASE_URL || "";
const productionIndicators = [
  "jahc-db.internal",
  "jahc-db.fly.dev",
  "jahc_db", // production database name
  ".fly.dev",
  "seng401@", // production password
];

const isProduction = productionIndicators.some((indicator) =>
  dbUrl.includes(indicator),
);

if (isProduction) {
  throw new Error(
    `🚨 DANGER: Tests are configured to use PRODUCTION database!\n` +
      `DATABASE_URL: ${dbUrl}\n` +
      `Tests must use a local test database. Check your .env.test file.\n` +
      `ABORTING to prevent data loss.`,
  );
}

console.log(`✓ Tests will use database: ${dbUrl}`);

// Global test timeout (30 seconds for black box tests)
jest.setTimeout(30000);

// Suppress console logs during tests (optional - comment out if you want to see logs)
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
