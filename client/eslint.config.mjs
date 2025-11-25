// Client-specific ESLint configuration (Next.js/React frontend)
// This config ONLY applies to files within the client/ directory

import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  // Apply Next.js/React rules to all client files
  ...compat.extends("next/core-web-vitals"),

  // Ignore patterns specific to client
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "playwright/.cache/**",
    ],
  },
];

export default eslintConfig;
