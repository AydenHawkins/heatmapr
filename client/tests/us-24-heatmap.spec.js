// client/tests/auth/us-27-login.spec.js
// Covers: US-21 Floorplan Upload (errors + success)
// Test cases: TC-US21-01 .. TC-US21-06

import { test, expect } from '@playwright/test';

const LOGIN_PATH = '/login';
const HEATMAP_PATH = '/heatmap';

const VALID_USER_EMAIL = process.env.E2E_USER_EMAIL || 'test@example.com';
const VALID_USER_PASSWORD = process.env.E2E_USER_PASSWORD || 'password123';

const selectors = {
    heatmapOverlay: '[data-testid="heatmap-overlay"]',
};

async function login(page) {
    await page.goto(LOGIN_PATH);
        await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
        await page.locator('#email').fill(VALID_USER_EMAIL);
        await page.locator('#password').fill(VALID_USER_PASSWORD);
        await page.locator('button[type="submit"]').click();
        await expect(page).toHaveURL(new RegExp(`${HEATMAP_PATH}$`));
}

test.describe('US-24 Heatmap Overlay Rendering', () => {

    // ---------------------------------------------------------------------------
    // TC-US24-01 — Heatmap Overlay Renders
    // ---------------------------------------------------------------------------
    test('TC-US24-01 heatmap overlay is present after login', async ({ page }) => {
        await login(page);

        const heatmapOverlay = page.locator(selectors.heatmapOverlay);
        await expect(heatmapOverlay).toBeVisible();
    });
});