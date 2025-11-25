/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-206
 * Description: Endpoint transitions from offline to online
 * Precondition: Endpoint "endpoint-A" is currently offline
 * Action:
 *   1. Send a new status message from endpoint-A
 *   2. Query endpoint-A's status
 * Expected Result: Status shows "online" with the new timestamp
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-206: Endpoint transitions from offline to online", () => {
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

  test("should show online status with new timestamp after coming back online", async () => {
    // PRECONDITION: Endpoint "endpoint-A" is currently offline
    const oldTimestamp = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago
    await updateEndpointStatus(endpointA.id, {
      isOnline: false,
      lastSeen: oldTimestamp,
    });

    // Verify initial offline status
    const initialResponse = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200);

    expect(initialResponse.body).toHaveProperty("isOnline", false);
    expect(initialResponse.body).toHaveProperty("lastSeen");
    const initialLastSeen = new Date(initialResponse.body.lastSeen);
    expect(initialLastSeen.getTime()).toBe(oldTimestamp.getTime());

    // ACTION 1: Send a new status message from endpoint-A
    const newTimestamp = new Date();
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: newTimestamp,
    });

    // ACTION 2: Query endpoint-A's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Status shows "online" with the new timestamp
    expect(response.body).toHaveProperty("id", endpointA.id);
    expect(response.body).toHaveProperty("name", "endpoint-A");
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");

    // Validate that the timestamp is the new timestamp, not the old one
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate).toBeInstanceOf(Date);
    expect(lastSeenDate.getTime()).not.toBeNaN();
    expect(lastSeenDate.getTime()).toBe(newTimestamp.getTime());
    expect(lastSeenDate.getTime()).not.toBe(oldTimestamp.getTime());

    // Verify the new timestamp is recent (within the last minute)
    const timeDiff = Math.abs(Date.now() - lastSeenDate.getTime());
    expect(timeDiff).toBeLessThan(60000); // Less than 1 minute
  });

  test("should update lastScan when endpoint comes back online with scan data", async () => {
    // PRECONDITION: Endpoint is offline with old lastSeen and lastScan
    const oldTimestamp = new Date(Date.now() - 10 * 60 * 1000);
    await updateEndpointStatus(endpointA.id, {
      isOnline: false,
      lastSeen: oldTimestamp,
      lastScan: oldTimestamp,
    });

    // Verify initial offline status
    const initialResponse = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200);

    expect(initialResponse.body).toHaveProperty("isOnline", false);

    // ACTION: Send new status with scan data
    const newTimestamp = new Date();
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: newTimestamp,
      lastScan: newTimestamp,
    });

    // Query endpoint status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200);

    // EXPECTED RESULT: Status is online with updated timestamps
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");
    expect(response.body).toHaveProperty("lastScan");

    // Both timestamps should be updated to the new timestamp
    const lastSeenDate = new Date(response.body.lastSeen);
    const lastScanDate = new Date(response.body.lastScan);

    expect(lastSeenDate.getTime()).toBe(newTimestamp.getTime());
    expect(lastScanDate.getTime()).toBe(newTimestamp.getTime());

    // Verify both timestamps are recent
    expect(Date.now() - lastSeenDate.getTime()).toBeLessThan(60000);
    expect(Date.now() - lastScanDate.getTime()).toBeLessThan(60000);
  });
});
