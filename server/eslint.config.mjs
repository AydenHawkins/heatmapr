// Server-specific ESLint configuration (Node.js/Express backend)
// This config ONLY applies to files within the server/ directory

import js from "@eslint/js";
import globals from "globals";

export default [
  // Apply recommended rules to all server JS files
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        ...globals.node, // Node.js globals only (no browser/React)
      },
    },
    rules: {
      ...js.configs.recommended.rules,
    },
  },

  // Jest-specific configuration for test files
  {
    files: ["**/*.test.js", "**/__tests__/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        ...globals.node,
        ...globals.jest,
      },
    },
  },

  // Ignore patterns specific to server
  {
    ignores: [
      "node_modules/**",
      "prisma/migrations/**",
      "prisma/generated/**",
      "coverage/**",
    ],
  },
];
