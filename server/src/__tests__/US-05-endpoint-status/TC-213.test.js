/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-213
 * Description: Empty database - query all endpoints
 * Precondition: No endpoints have ever sent status messages
 * Action: Query for all endpoint statuses
 * Expected Result: Empty result set or appropriate "no endpoints" response
 */

const { makeRequest } = require("../helpers/testHelpers");
const { cleanupTestData } = require("../helpers/dbHelpers");

describe("TC-213: Empty database - query all endpoints", () => {
    // Setup: Ensure database is clean before each test
    beforeEach(async () => {
        // Clean up any existing test data
        await cleanupTestData();
    });

    // Teardown: Clean up test data after each test
    afterEach(async () => {
        await cleanupTestData();
    });

    test("should return empty result set when no endpoints exist", async () => {
        // PRECONDITION: No endpoints have ever sent status messages
        // Database is already cleaned in beforeEach

        // ACTION: Query for all endpoint statuses
        const response = await makeRequest()
            .get("/api/endpoints/status")
            .expect(200)
            .expect("Content-Type", /json/);

        // EXPECTED RESULT: Empty result set or appropriate "no endpoints" response
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body).toHaveLength(0);
    });
});
