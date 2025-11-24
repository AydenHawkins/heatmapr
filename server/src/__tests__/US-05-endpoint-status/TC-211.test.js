/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-211
 * Description: Malformed query request
 * Action: Send a query with invalid syntax or malformed parameters
 * Expected Result: Server returns appropriate error response (e.g., 400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const { cleanupTestData } = require("../helpers/dbHelpers");

describe("TC-211: Malformed query request", () => {
    // Setup: Create test data before each test
    beforeEach(async () => {
        // Clean up any existing test data
        await cleanupTestData();
    });

    // Teardown: Clean up test data after each test
    afterEach(async () => {
        await cleanupTestData();
    });

    test("should return 400 for non-numeric endpoint ID", async () => {
        // ACTION: Send query with non-numeric ID
        const response = await makeRequest()
            .get("/api/endpoints/status?id=not-a-number")
            .expect(400);

        // EXPECTED RESULT: 400 Bad Request with error message
        expect(response.body).toHaveProperty("error");
        expect(typeof response.body.error).toBe("string");
    });

    test("should return 400 for negative endpoint ID", async () => {
        // ACTION: Send query with negative ID
        // BUG: Currently returns 404, should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id=-1")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for decimal endpoint ID", async () => {
        // ACTION: Send query with decimal ID
        // BUG: Currently returns 404, should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id=1.5")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID with special characters", async () => {
        // ACTION: Send query with special characters in ID
        // BUG: Currently returns 404, should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id=1;DROP TABLE endpoints")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for extremely large endpoint ID", async () => {
        // ACTION: Send query with extremely large ID (beyond reasonable bounds)
        // BUG: Currently returns 500, should return 400
        const hugeId = "9".repeat(100); // 100 digit number
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${hugeId}`)
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID with SQL injection attempt", async () => {
        // ACTION: Send query with SQL injection attempt
        // BUG: Currently returns 404, should return 400
        const sqlInjection = "1 OR 1=1";
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${encodeURIComponent(sqlInjection)}`)
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID with script injection attempt", async () => {
        // ACTION: Send query with XSS attempt
        const xssAttempt = "<script>alert('xss')</script>";
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${encodeURIComponent(xssAttempt)}`)
            .expect(400);

        // EXPECTED RESULT: 400 Bad Request
        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID as empty string", async () => {
        // ACTION: Send query with empty string ID
        // BUG: Currently returns 200 (all endpoints), should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id=")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID with whitespace", async () => {
        // ACTION: Send query with whitespace in ID
        // BUG: Currently returns 404, should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id= 123 ")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for multiple ID parameters", async () => {
        // ACTION: Send query with multiple id parameters
        // BUG: Currently returns 404, should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id=1&id=2")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID as object notation", async () => {
        // ACTION: Send query with object notation (possible NoSQL injection)
        // BUG: Currently returns 200 (all endpoints), should return 400
        const response = await makeRequest()
            .get("/api/endpoints/status?id[gt]=0")
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should return 400 for endpoint ID with null bytes", async () => {
        // ACTION: Send query with null byte injection
        // BUG: Currently returns 404, should return 400
        const nullByteId = "1%00";
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${nullByteId}`)
            .expect(400);

        expect(response.body).toHaveProperty("error");
    });

    test("should handle query with unknown parameters gracefully", async () => {
        // ACTION: Send query with unknown/extra parameters
        // This might not be a 400 error - the server might just ignore extra params
        // Test that it either works correctly or returns an appropriate error
        const response = await makeRequest().get(
            "/api/endpoints/status?unknownParam=value&anotherBadParam=123"
        );

        // Should either succeed (ignoring unknown params) or return error
        expect([200, 400]).toContain(response.status);

        if (response.status === 200) {
            // If successful, should return array of all endpoints
            expect(Array.isArray(response.body)).toBe(true);
        } else {
            // If error, should have error property
            expect(response.body).toHaveProperty("error");
        }
    });
});
