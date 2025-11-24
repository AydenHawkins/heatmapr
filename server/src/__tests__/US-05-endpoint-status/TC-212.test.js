/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-212
 * Description: Query with invalid endpoint identifier format
 * Action: Query using improperly formatted endpoint ID (e.g., special characters, too long, empty)
 * Expected Result: Server returns appropriate error response
 */

const { makeRequest } = require("../helpers/testHelpers");
const { cleanupTestData } = require("../helpers/dbHelpers");

describe("TC-212: Query with invalid endpoint identifier format", () => {
    // Setup: Create test data before each test
    beforeEach(async () => {
        // Clean up any existing test data
        await cleanupTestData();
    });

    // Teardown: Clean up test data after each test
    afterEach(async () => {
        await cleanupTestData();
    });

    test("should return error response for improperly formatted endpoint ID", async () => {
        // ACTION: Query using a UUID format when system expects integer IDs
        // This tests that the system properly validates identifier format
        // BUG: Currently returns 404, should return 400
        const uuidFormat = "550e8400-e29b-41d4-a716-446655440000";
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${uuidFormat}`)
            .expect(400);

        // EXPECTED RESULT: Server returns appropriate error response
        expect(response.body).toHaveProperty("error");
        expect(typeof response.body.error).toBe("string");
        expect(response.body.error.toLowerCase()).toMatch(/invalid|format|id/);
    });
});
