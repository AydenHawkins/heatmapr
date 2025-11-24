module.exports = {
  testEnvironment: "node",
  coverageDirectory: "coverage",
  collectCoverageFrom: [
    "src/**/*.js",
    "!src/generated/**",
    "!src/**/*.test.js",
  ],
  testMatch: ["**/__tests__/**/*.test.js", "**/?(*.)+(spec|test).js"],
  testPathIgnorePatterns: [
    "/node_modules/",
    "/__tests__/helpers/",
    "/__tests__/setup.js",
  ],
  setupFilesAfterEnv: ["<rootDir>/src/__tests__/setup.js"],
};
