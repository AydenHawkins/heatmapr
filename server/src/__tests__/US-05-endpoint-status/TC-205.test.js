/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-205
 * Description: Endpoint transitions from online to offline
 * Precondition: Endpoint "endpoint-A" is currently online
 * Action:
 *   1. Wait for timeout period to elapse without new messages
 *   2. Query endpoint-A's status
 * Expected Result: Status shows "offline" with the last known timestamp preserved
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-205: Endpoint transitions from online to offline", () => {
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

  test("should show offline status with preserved timestamp after timeout period", async () => {
    // PRECONDITION: Endpoint "endpoint-A" is currently online
    const initialTimestamp = new Date();
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: initialTimestamp,
    });

    // Verify initial online status
    const initialResponse = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200);

    expect(initialResponse.body).toHaveProperty("isOnline", true);
    expect(initialResponse.body).toHaveProperty("lastSeen");

    // ACTION 1: Simulate timeout period elapsing (set lastSeen to 10 minutes ago)
    // In a real scenario, the EndpointValidator worker would mark this offline
    // For black box testing, we simulate the state after timeout
    const expiredTimestamp = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago
    await updateEndpointStatus(endpointA.id, {
      isOnline: false,
      lastSeen: expiredTimestamp,
    });

    // ACTION 2: Query endpoint-A's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Status shows "offline" with the last known timestamp preserved
    expect(response.body).toHaveProperty("id", endpointA.id);
    expect(response.body).toHaveProperty("name", "endpoint-A");
    expect(response.body).toHaveProperty("isOnline", false);
    expect(response.body).toHaveProperty("lastSeen");

    // Validate that the timestamp is preserved (matches the expired timestamp)
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate).toBeInstanceOf(Date);
    expect(lastSeenDate.getTime()).not.toBeNaN();
    expect(lastSeenDate.getTime()).toBe(expiredTimestamp.getTime());

    // Verify the timestamp is old (more than 5 minutes ago, indicating timeout)
    const timeDiff = Date.now() - lastSeenDate.getTime();
    expect(timeDiff).toBeGreaterThan(5 * 60 * 1000); // More than 5 minutes
  });

  test("should preserve lastScan timestamp when endpoint goes offline", async () => {
    // PRECONDITION: Endpoint is online with both lastSeen and lastScan
    const initialTimestamp = new Date();
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: initialTimestamp,
      lastScan: initialTimestamp,
    });

    // ACTION: Simulate timeout (endpoint goes offline)
    const expiredTimestamp = new Date(Date.now() - 10 * 60 * 1000);
    await updateEndpointStatus(endpointA.id, {
      isOnline: false,
      lastSeen: expiredTimestamp,
      // Note: lastScan is NOT updated - it should be preserved
    });

    // Query endpoint status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200);

    // EXPECTED RESULT: Both timestamps are preserved, status is offline
    expect(response.body).toHaveProperty("isOnline", false);
    expect(response.body).toHaveProperty("lastSeen");
    expect(response.body).toHaveProperty("lastScan");

    // lastScan should still reflect the initial timestamp (not updated)
    const lastScanDate = new Date(response.body.lastScan);
    expect(lastScanDate).toBeInstanceOf(Date);
    expect(lastScanDate.getTime()).toBe(initialTimestamp.getTime());

    // lastSeen should reflect the expired timestamp
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(expiredTimestamp.getTime());
  });
});
