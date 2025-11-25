/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-208
 * Description: First status message from new endpoint
 * Precondition: Endpoint "endpoint-NEW" has never reported before
 * Action:
 *   1. Send first status message from endpoint-NEW
 *   2. Query endpoint-NEW's status
 * Expected Result: Status shows "online" with the timestamp of the first message
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-208: First status message from new endpoint", () => {
  let testUser;
  let endpointNEW;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create a test user
    testUser = await createTestUser({
      email: "operator@example.com",
    });

    // PRECONDITION: Create endpoint-NEW that has never reported before
    // (no lastSeen or lastScan set)
    endpointNEW = await createTestEndpoint(testUser.id, {
      name: "endpoint-NEW",
      isActive: true,
      // Do not set lastSeen or lastScan - endpoint has never reported
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should show online status with first message timestamp", async () => {
    // Verify initial state: endpoint exists but has no status
    const initialResponse = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointNEW.id}`)
      .expect(200);

    expect(initialResponse.body).toHaveProperty("id", endpointNEW.id);
    expect(initialResponse.body).toHaveProperty("isOnline", false); // Default offline
    // lastSeen should be null or undefined initially
    expect(
      initialResponse.body.lastSeen === null ||
        initialResponse.body.lastSeen === undefined,
    ).toBe(true);

    // ACTION 1: Send first status message from endpoint-NEW
    const firstMessageTimestamp = new Date();
    await updateEndpointStatus(endpointNEW.id, {
      isOnline: true,
      lastSeen: firstMessageTimestamp,
    });

    // ACTION 2: Query endpoint-NEW's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointNEW.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Status shows "online" with the timestamp of the first message
    expect(response.body).toHaveProperty("id", endpointNEW.id);
    expect(response.body).toHaveProperty("name", "endpoint-NEW");
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");

    // Validate that the timestamp matches the first message timestamp
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate).toBeInstanceOf(Date);
    expect(lastSeenDate.getTime()).not.toBeNaN();
    expect(lastSeenDate.getTime()).toBe(firstMessageTimestamp.getTime());

    // Verify the timestamp is recent (within the last minute)
    const timeDiff = Math.abs(Date.now() - lastSeenDate.getTime());
    expect(timeDiff).toBeLessThan(60000); // Less than 1 minute
  });

  test("should handle first message with scan data", async () => {
    // ACTION: Send first status message with scan data
    const firstMessageTimestamp = new Date();
    await updateEndpointStatus(endpointNEW.id, {
      isOnline: true,
      lastSeen: firstMessageTimestamp,
      lastScan: firstMessageTimestamp,
    });

    // Query endpoint status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointNEW.id}`)
      .expect(200);

    // EXPECTED RESULT: Status shows online with both timestamps set
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");
    expect(response.body).toHaveProperty("lastScan");

    // Both timestamps should match the first message timestamp
    const lastSeenDate = new Date(response.body.lastSeen);
    const lastScanDate = new Date(response.body.lastScan);

    expect(lastSeenDate.getTime()).toBe(firstMessageTimestamp.getTime());
    expect(lastScanDate.getTime()).toBe(firstMessageTimestamp.getTime());
  });

  test("should show endpoint in all endpoints query after first message", async () => {
    // Send first status message
    const firstMessageTimestamp = new Date();
    await updateEndpointStatus(endpointNEW.id, {
      isOnline: true,
      lastSeen: firstMessageTimestamp,
    });

    // Query all endpoints
    const response = await makeRequest()
      .get("/api/endpoints/status")
      .expect(200);

    // EXPECTED RESULT: endpoint-NEW appears in the list with online status
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);

    // Find endpoint-NEW in the response
    const endpointNEWStatus = response.body.find(
      (ep) => ep.id === endpointNEW.id,
    );
    expect(endpointNEWStatus).toBeDefined();
    expect(endpointNEWStatus).toHaveProperty("name", "endpoint-NEW");
    expect(endpointNEWStatus).toHaveProperty("isOnline", true);
    expect(endpointNEWStatus).toHaveProperty("lastSeen");

    // Verify the timestamp
    const lastSeenDate = new Date(endpointNEWStatus.lastSeen);
    expect(lastSeenDate.getTime()).toBe(firstMessageTimestamp.getTime());
  });
});
