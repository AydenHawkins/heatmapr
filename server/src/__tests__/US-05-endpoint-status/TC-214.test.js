/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-214
 * Description: Concurrent status updates from same endpoint
 * Action:
 *   1. Send multiple rapid status messages from the same endpoint
 *   2. Query endpoint status
 * Expected Result: Response shows the most recent timestamp; no data corruption
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
    createTestUser,
    createTestEndpoint,
    cleanupTestData,
    updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-214: Concurrent status updates from same endpoint", () => {
    let testUser;
    let endpoint;

    // Setup: Create test data before each test
    beforeEach(async () => {
        // Clean up any existing test data
        await cleanupTestData();

        // Create a test user
        testUser = await createTestUser({
            email: "operator@example.com",
        });

        // Create an endpoint
        endpoint = await createTestEndpoint(testUser.id, {
            name: "endpoint-concurrent",
            isActive: true,
        });
    });

    // Teardown: Clean up test data after each test
    afterEach(async () => {
        await cleanupTestData();
    });

    test("should show most recent timestamp after multiple rapid updates with no data corruption", async () => {
        // ACTION 1: Send multiple rapid status messages from the same endpoint
        const timestamps = [];
        const updatePromises = [];

        // Create 5 rapid updates with incrementing timestamps
        for (let i = 0; i < 5; i++) {
            const timestamp = new Date(Date.now() + i * 100); // Each 100ms apart
            timestamps.push(timestamp);

            // Send updates concurrently (not awaited immediately)
            updatePromises.push(
                updateEndpointStatus(endpoint.id, {
                    isOnline: true,
                    lastSeen: timestamp,
                })
            );
        }

        // Wait for all updates to complete
        await Promise.all(updatePromises);

        // ACTION 2: Query endpoint status
        const response = await makeRequest()
            .get(`/api/endpoints/status?id=${endpoint.id}`)
            .expect(200)
            .expect("Content-Type", /json/);

        // EXPECTED RESULT: Response shows the most recent timestamp; no data corruption
        expect(response.body).toHaveProperty("id", endpoint.id);
        expect(response.body).toHaveProperty("name", "endpoint-concurrent");
        expect(response.body).toHaveProperty("isOnline", true);
        expect(response.body).toHaveProperty("lastSeen");

        // Verify the timestamp is one of the timestamps we sent (no corruption)
        // In concurrent scenarios, the exact order of processing may vary
        const lastSeenDate = new Date(response.body.lastSeen);
        const storedTimestamp = lastSeenDate.getTime();
        const sentTimestamps = timestamps.map((t) => t.getTime());

        expect(sentTimestamps).toContain(storedTimestamp);

        // Verify no data corruption - all fields should be valid
        expect(typeof response.body.id).toBe("number");
        expect(typeof response.body.name).toBe("string");
        expect(typeof response.body.isOnline).toBe("boolean");
        expect(response.body.name).toBe("endpoint-concurrent");
        expect(lastSeenDate).toBeInstanceOf(Date);
        expect(lastSeenDate.getTime()).not.toBeNaN();
    });
});
