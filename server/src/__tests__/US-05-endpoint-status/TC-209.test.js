/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-209
 * Description: Query immediately after status message received
 * Precondition: Server is running
 * Action:
 *   1. Send status message from endpoint at time T
 *   2. Immediately query that endpoint's status
 * Expected Result: Status reflects the message sent at time T (minimal latency)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-209: Query immediately after status message received", () => {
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

    // PRECONDITION: Server is running, endpoint exists
    endpoint = await createTestEndpoint(testUser.id, {
      name: "endpoint-test",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should immediately reflect status update with minimal latency", async () => {
    // ACTION 1: Send status message from endpoint at time T
    const timeT = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: timeT,
    });

    // ACTION 2: Immediately query that endpoint's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Status reflects the message sent at time T (minimal latency)
    expect(response.body).toHaveProperty("id", endpoint.id);
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");

    // Verify the timestamp matches time T
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(timeT.getTime());
  });

  test("should reflect rapid status changes immediately", async () => {
    // Send first status message
    const time1 = new Date(Date.now() - 5000); // 5 seconds ago
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: time1,
    });

    // Immediately query
    const response1 = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    expect(response1.body).toHaveProperty("isOnline", true);
    const lastSeen1 = new Date(response1.body.lastSeen);
    expect(lastSeen1.getTime()).toBe(time1.getTime());

    // Immediately send second status message (update)
    const time2 = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: time2,
    });

    // Immediately query again
    const response2 = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // Should reflect the second update immediately
    expect(response2.body).toHaveProperty("isOnline", true);
    const lastSeen2 = new Date(response2.body.lastSeen);
    expect(lastSeen2.getTime()).toBe(time2.getTime());
    expect(lastSeen2.getTime()).not.toBe(time1.getTime());
  });

  test("should immediately reflect status change from offline to online", async () => {
    // Set endpoint offline initially
    const oldTime = new Date(Date.now() - 10 * 60 * 1000);
    await updateEndpointStatus(endpoint.id, {
      isOnline: false,
      lastSeen: oldTime,
    });

    // Verify offline status
    const offlineResponse = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    expect(offlineResponse.body).toHaveProperty("isOnline", false);

    // ACTION: Send status message bringing endpoint online
    const newTime = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: newTime,
    });

    // Immediately query status
    const onlineResponse = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Immediately reflects online status with new timestamp
    expect(onlineResponse.body).toHaveProperty("isOnline", true);
    const lastSeenDate = new Date(onlineResponse.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(newTime.getTime());
  });

  test("should immediately reflect scan data in status query", async () => {
    // ACTION: Send status with scan data at time T
    const timeT = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: timeT,
      lastScan: timeT,
    });

    // Immediately query status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Both timestamps are immediately available
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");
    expect(response.body).toHaveProperty("lastScan");

    const lastSeenDate = new Date(response.body.lastSeen);
    const lastScanDate = new Date(response.body.lastScan);

    expect(lastSeenDate.getTime()).toBe(timeT.getTime());
    expect(lastScanDate.getTime()).toBe(timeT.getTime());
  });

  test("should show updated endpoint in all endpoints query immediately", async () => {
    // ACTION: Update endpoint status
    const timeT = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: timeT,
    });

    // Immediately query all endpoints
    const response = await makeRequest()
      .get("/api/endpoints/status")
      .expect(200);

    // EXPECTED RESULT: Updated endpoint appears with new status immediately
    expect(Array.isArray(response.body)).toBe(true);

    const endpointStatus = response.body.find((ep) => ep.id === endpoint.id);
    expect(endpointStatus).toBeDefined();
    expect(endpointStatus).toHaveProperty("isOnline", true);

    const lastSeenDate = new Date(endpointStatus.lastSeen);
    expect(lastSeenDate.getTime()).toBe(timeT.getTime());
  });
});
