// client/tests/auth/us-27-login.spec.js
// Covers: US-27 Authentication (errors + success)
// Test cases: TC-US27-01 .. TC-US27-08

import { test, expect } from '@playwright/test';

const LOGIN_PATH = '/login';
const HEATMAP_PATH = '/heatmap';

const VALID_USER_EMAIL = process.env.E2E_USER_EMAIL || 'test@example.com';
const VALID_USER_PASSWORD = process.env.E2E_USER_PASSWORD || 'password123';

const selectors = {
    emailInput: '#email',
    passwordInput: '#password',
    submitButton: 'button[type="submit"]',
    // Recommended test ID. If not added, fallback matches your Tailwind classes.
    errorBanner: '[data-testid="login-error"], .bg-red-100.border-red-400.text-red-700',
};

async function gotoLogin(page) {
    await page.goto(LOGIN_PATH);
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
}

test.describe('US-27 Authentication error handling (Heatmappr)', () => {

    // ---------------------------------------------------------------------------
    // TC-US27-01 — Wrong password
    // ---------------------------------------------------------------------------
    test('TC-US27-01 existing user enters wrong password', async ({ page }) => {
        await gotoLogin(page);

        await page.locator(selectors.emailInput).fill(VALID_USER_EMAIL);
        await page.locator(selectors.passwordInput).fill('IncorrectPassword123!');
        await page.locator(selectors.submitButton).click();

        await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();

        // Replace with your exact text once finalized
        await expect(error).toContainText("Invalid email or password");
    });

    // ---------------------------------------------------------------------------
    // TC-US27-02 — Non-existent email
    // ---------------------------------------------------------------------------
    test('TC-US27-02 non-existent email shows authentication error', async ({ page }) => {
        await gotoLogin(page);

        const fakeEmail = `nonexistent-${Date.now()}@example.com`;
        await page.locator(selectors.emailInput).fill(fakeEmail);
        await page.locator(selectors.passwordInput).fill('SomePassword123!');
        await page.locator(selectors.submitButton).click();

        await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();

        // Replace with your exact text once finalized
        await expect(error).toContainText("Invalid email or password");
    });

    // ---------------------------------------------------------------------------
    // TC-US27-03 — Invalid email format (HTML5 typeMismatch)
    // ---------------------------------------------------------------------------
    test('TC-US27-03 invalid email formats (e.g., "a", "a@") trigger browser validation', async ({ page }) => {
        await gotoLogin(page);

        const emailInput = page.locator(selectors.emailInput);
        const passwordInput = page.locator(selectors.passwordInput);

        // Try malformed email values
        const invalidEmails = ['a', 'a@'];

        for (const bad of invalidEmails) {
            await emailInput.fill(bad);
            await passwordInput.fill('SomePassword123!');
            await page.locator(selectors.submitButton).click();

            const validity = await emailInput.evaluate(el => ({
                checkValidity: el.checkValidity(),
                typeMismatch: el.validity.typeMismatch,
            }));

            expect(validity.checkValidity).toBe(false);
            expect(validity.typeMismatch).toBe(true);

            await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
        }
    });

    // ---------------------------------------------------------------------------
    // TC-US27-04 — Missing email (required)
    // ---------------------------------------------------------------------------
    test('TC-US27-04 missing email triggers required validation', async ({ page }) => {
        await gotoLogin(page);

        const emailInput = page.locator(selectors.emailInput);
        const passwordInput = page.locator(selectors.passwordInput);

        await passwordInput.fill('SomePassword123!');
        await page.locator(selectors.submitButton).click();

        const isValid = await emailInput.evaluate(el => el.checkValidity());
        expect(isValid).toBe(false);

        await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    });

    // ---------------------------------------------------------------------------
    // TC-US27-05 — Missing password (required)
    // ---------------------------------------------------------------------------
    test('TC-US27-05 missing password triggers required validation', async ({ page }) => {
        await gotoLogin(page);

        const emailInput = page.locator(selectors.emailInput);
        const passwordInput = page.locator(selectors.passwordInput);

        await emailInput.fill('valid@example.com');
        await page.locator(selectors.submitButton).click();

        const isValid = await passwordInput.evaluate(el => el.checkValidity());
        expect(isValid).toBe(false);

        await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    });

    // ---------------------------------------------------------------------------
    // TC-US27-06 — Missing both fields (required)
    // ---------------------------------------------------------------------------
    test('TC-US27-06 missing email and password triggers required validation', async ({ page }) => {
        await gotoLogin(page);

        const emailInput = page.locator(selectors.emailInput);
        const passwordInput = page.locator(selectors.passwordInput);

        await page.locator(selectors.submitButton).click();

        const emailValid = await emailInput.evaluate(el => el.checkValidity());
        const passwordValid = await passwordInput.evaluate(el => el.checkValidity());

        expect(emailValid).toBe(false);
        expect(passwordValid).toBe(false);

        await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    });

    // ---------------------------------------------------------------------------
    // TC-US27-07 — Server 500 → system error
    // ---------------------------------------------------------------------------
    test('TC-US27-07 server returns 500, system error shown', async ({ page }) => {
        await gotoLogin(page);

        // Stub the backend
        await page.route('**/api/login', async (route) => {
            await route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Server unavailable (stub)' }),
            });
        });

        await page.locator(selectors.emailInput).fill(VALID_USER_EMAIL);
        await page.locator(selectors.passwordInput).fill(VALID_USER_PASSWORD);
        await page.locator(selectors.submitButton).click();

        await expect(page).toHaveURL(LOGIN_PATH);

        const error = page.locator(selectors.errorBanner).first();
        await expect(error).toBeVisible();

        // Replace with your final UI message
        await expect(error).toContainText("Server unavailable");
    });

    // ---------------------------------------------------------------------------
    // TC-US27-08 — Successful login
    // ---------------------------------------------------------------------------
    test('TC-US27-08 successful login redirects to heatmap and sets cookie', async ({ page }) => {
        await gotoLogin(page);

        await page.locator(selectors.emailInput).fill(VALID_USER_EMAIL);
        await page.locator(selectors.passwordInput).fill(VALID_USER_PASSWORD);
        await page.locator(selectors.submitButton).click();

        await expect(page).toHaveURL(new RegExp(`${HEATMAP_PATH}`));

        const error = page.locator(selectors.errorBanner);
        await expect(error).toHaveCount(0);

        const cookies = await page.context().cookies();
        const hasAuthCookie = cookies.some(c => c.name === 'ID');
        expect(hasAuthCookie).toBe(true);
    });

});
