// Root ESLint configuration for monorepo
// This acts as a neutral base and delegates to workspace-specific configs

export default [
  {
    // Global ignores that apply to the entire monorepo
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/.next/**",
      "**/out/**",
      "**/coverage/**",
      "**/generated/**",
      "**/*.config.js", // Ignore config files at root level
    ],
  },
  {
    // This empty config prevents ESLint from searching further up the tree
    // and ensures this is treated as the root configuration
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    ignores: [
      "client/**", // Client has its own config
      "server/**", // Server has its own config
    ],
  },
];
