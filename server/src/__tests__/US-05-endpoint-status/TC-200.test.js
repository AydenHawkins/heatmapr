/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 */

/**
 * Test Case: TC-200
 * Description: Query returns online status for active endpoint
 * Precondition: Endpoint "endpoint-A" has sent a status message recently
 * Action: Query the server for endpoint-A's status
 * Expected Result: Response contains endpoint-A with status "online" and a valid last timestamp
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
    createTestUser,
    createTestEndpoint,
    cleanupTestData,
    updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-200: Query returns online status for active endpoint", () => {
    let testUser;
    let endpointA;

    // Setup: Create test data before each test
    beforeEach(async () => {
        // Clean up any existing test data
        await cleanupTestData();

        // Create a test user
        testUser = await createTestUser({
            email: "operator@example.com",
        });

        // Create endpoint-A
        endpointA = await createTestEndpoint(testUser.id, {
            name: "endpoint-A",
            isActive: true,
        });
    });

    // Teardown: Clean up test data after each test
    afterEach(async () => {
        await cleanupTestData();
    });

    test("should return online status when endpoint has sent recent status message", async () => {
        // PRECONDITION: Endpoint "endpoint-A" has sent a status message recently
        const recentTimestamp = new Date();
        await updateEndpointStatus(endpointA.id, {
            isOnline: true,
            lastSeen: recentTimestamp,
        });

        // ACTION: Query the server for endpoint-A's status
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${endpointA.id}`)
            .expect(200)
            .expect("Content-Type", /json/);

        // EXPECTED RESULT: Response contains endpoint-A with status "online" and a valid last timestamp
        expect(response.body).toHaveProperty("id", endpointA.id);
        expect(response.body).toHaveProperty("name", "endpoint-A");
        expect(response.body).toHaveProperty("isOnline", true);
        expect(response.body).toHaveProperty("lastSeen");

        // Validate that lastSeen is a valid timestamp
        const lastSeenDate = new Date(response.body.lastSeen);
        expect(lastSeenDate).toBeInstanceOf(Date);
        expect(lastSeenDate.getTime()).not.toBeNaN();

        // Validate that the timestamp is recent (within the last minute)
        const timeDiff = Math.abs(new Date() - lastSeenDate);
        expect(timeDiff).toBeLessThan(60000); // Less than 1 minute
    });
});
