import js from "@eslint/js";
import globals from "globals";
import pluginReact from "eslint-plugin-react";

export default [
    {
        files: ["**/*.{js,mjs,cjs,jsx}"],
        languageOptions: {
            globals: {
                ...globals.node,
            },
        },
        rules: {
            ...js.configs.recommended.rules,
        },
    },
    {
        files: ["**/*.js"],
        languageOptions: {
            sourceType: "commonjs",
        },
    },
    // Jest configuration for test files
    {
        files: ["**/*.test.js", "**/__tests__/**/*.js"],
        languageOptions: {
            globals: {
                ...globals.node,
                ...globals.jest,
            },
        },
    },
    pluginReact.configs.flat.recommended,
    {
        ignores: [
            "prisma/**",
            "*.prisma",
            "node_modules/**",
            "dist/**",
            "generated/**",
        ],
    },
];
