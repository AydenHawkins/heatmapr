require("dotenv").config({ path: ".env" });

// Set test environment
process.env.NODE_ENV = "test";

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
