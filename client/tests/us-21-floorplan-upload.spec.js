// client/tests/auth/us-27-login.spec.js
// Covers: US-21 Floorplan Upload (errors + success)
// Test cases: TC-US21-01 .. TC-US21-06

import { test, expect } from '@playwright/test';

const LOGIN_PATH = '/login';
const HEATMAP_PATH = '/heatmap';
const FLOORPLAN_PATH = '/floorplan/upload';

const VALID_USER_EMAIL = process.env.E2E_USER_EMAIL || 'test@example.com';
const VALID_USER_PASSWORD = process.env.E2E_USER_PASSWORD || 'password123';

const SAMPLE_FLOORPLAN_PATH = './public/floorplan.png';

const selectors = {
    floorplanName: '#name',
    widthInput: '#width',
    heightInput: '#height',
    fileInput: '#image',
    isActiveCheckbox: '#isActive',
    submitButton: 'button[type="submit"]',
    errorBanner: '[data-testid="upload-error"], .bg-red-100.border-red-400.text-red-700',
    successBanner: '[data-testid="upload-success"], .bg-green-100.border-green-400.text-green-700',
};

async function login(page) {
    await page.goto(LOGIN_PATH);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await page.locator('#email').fill(VALID_USER_EMAIL);
    await page.locator('#password').fill(VALID_USER_PASSWORD);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(new RegExp(`${HEATMAP_PATH}$`));
    await page.getByRole('button', { name: 'Upload Floorplan' }).click();
    await expect(page).toHaveURL(new RegExp(`${FLOORPLAN_PATH}$`));
}

test.describe('US-21 Floorplan configuration error handling', () => {

    // ---------------------------------------------------------------------------
    // TC-US21-01 — Successful Configuration
    // ---------------------------------------------------------------------------
    test('TC-US21-01 upload floorplan without name shows error', async ({ page }) => {
        await login(page);
        await page.locator(selectors.floorplanName).fill('test floorplan');
        await page.locator(selectors.widthInput).fill('10');
        await page.locator(selectors.heightInput).fill('8');
        await page.locator(selectors.fileInput).setInputFiles(SAMPLE_FLOORPLAN_PATH);
        await page.locator(selectors.isActiveCheckbox).click({ force: true });
        await page.locator(selectors.submitButton).click();

        const success = page.locator(selectors.successBanner).first();
        await expect(success).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`${HEATMAP_PATH}$`));
    });

    // ---------------------------------------------------------------------------
    // TC-US21-02 — Missing Width or Height
    // ---------------------------------------------------------------------------
    test('TC-US21-02 upload floorplan without width or height', async ({ page }) => {
        await login(page);
        await page.locator(selectors.floorplanName).fill('test floorplan');
        await page.locator(selectors.fileInput).setInputFiles(SAMPLE_FLOORPLAN_PATH);
        await page.locator(selectors.isActiveCheckbox).click({ force: true });
        await page.locator(selectors.submitButton).click();

        const success = page.locator(selectors.successBanner).first();
        await expect(success).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`${HEATMAP_PATH}$`));
    });

    test('TC-US21-03 upload floorplan with invalid numeric width and height values (<= 0)', async ({ page }) => {
        await login(page);
        await page.locator(selectors.floorplanName).fill('test floorplan');
        await page.locator(selectors.widthInput).fill('-5');
        await page.locator(selectors.heightInput).fill('0');
        await page.locator(selectors.fileInput).setInputFiles(SAMPLE_FLOORPLAN_PATH);
        await page.locator(selectors.submitButton).click();

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();
    });

    test('TC-US21-04 upload floorplan with non-numeric width and height values', async ({ page }) => {
        await login(page);
        await page.locator(selectors.floorplanName).fill('test floorplan');
        await page.locator(selectors.widthInput).fill('abc');
        await page.locator(selectors.heightInput).fill('xyz');
        await page.locator(selectors.fileInput).setInputFiles(SAMPLE_FLOORPLAN_PATH);
        await page.locator(selectors.submitButton).click();

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();
    });

    test('TC-US21-05 upload floorplan without image file shows error', async ({ page }) => {
        await login(page);
        await page.locator(selectors.floorplanName).fill('test floorplan');
        await page.locator(selectors.widthInput).fill('10');
        await page.locator(selectors.heightInput).fill('8');
        await page.locator(selectors.isActiveCheckbox).click({ force: true });
        await page.locator(selectors.submitButton).click();

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();
    });

    test('TC-US21-06 upload floorplan with unsupported file type shows error', async ({ page }) => {
        await login(page);
        await page.locator(selectors.floorplanName).fill('test floorplan');
        await page.locator(selectors.widthInput).fill('10');
        await page.locator(selectors.heightInput).fill('8');
        // Upload a .txt file instead of an image
        await page.locator(selectors.fileInput).setInputFiles('./public/unsupported_file.txt');
        await page.locator(selectors.isActiveCheckbox).click({ force: true });
        await page.locator(selectors.submitButton).click();

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();
    });

    test('TC-US21-07 upload floorplan without filling out name field shows error', async ({ page }) => {
        await login(page);
        await page.locator(selectors.widthInput).fill('10');
        await page.locator(selectors.heightInput).fill('8');
        await page.locator(selectors.fileInput).setInputFiles(SAMPLE_FLOORPLAN_PATH);
        await page.locator(selectors.isActiveCheckbox).click({ force: true });
        await page.locator(selectors.submitButton).click();

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();
    });
});