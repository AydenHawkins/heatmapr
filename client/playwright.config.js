// client/playwright.config.js

import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',

    // Run tests in Chromium by default
    use: {
        browserName: 'chromium',

        // This allows page.goto('/login') instead of full URLs
        baseURL: 'http://localhost:3000',

        // Makes debugging easier
        headless: true,

        // Ensures fresh browser context per test
        trace: 'retain-on-failure',
    },

    // Slows down flaky UI interactions on instructor machines
    timeout: 30_000,
    expect: {
        timeout: 5000,
    },

    // Nice HTML report
    reporter: [['html', { open: 'never' }], ['list']],
});
