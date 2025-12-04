const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  js.configs.recommended,
  {
    ignores: [
      "**/__tests__/**",
      "**/*.test.js",
      "**/*.spec.js",
      "coverage/**",
      "dist/**",
      "build/**",
      "node_modules/**",
    ],
  },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: globals.node,
    },
  },
];
