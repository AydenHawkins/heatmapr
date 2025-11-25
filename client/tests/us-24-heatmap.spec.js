// client/tests/auth/us-27-login.spec.js
// Covers: US-21 Floorplan Upload (errors + success)
// Test cases: TC-US21-01 .. TC-US21-06

import { test, expect } from '@playwright/test';

const LOGIN_PATH = '/login';
const HEATMAP_PATH = '/heatmap';

const VALID_USER_EMAIL = process.env.E2E_USER_EMAIL || 'test@example.com';
const VALID_USER_PASSWORD = process.env.E2E_USER_PASSWORD || 'password123';