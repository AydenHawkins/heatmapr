/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-210
 * Description: Endpoint at boundary of online/offline threshold
 * Precondition: System has a defined timeout (e.g., 60 seconds)
 * Action:
 *   1. Send status message
 *   2. Query at exactly the timeout boundary
 * Expected Result: Consistent behavior (online or offline based on system design - inclusive vs exclusive boundary)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-210: Endpoint at boundary of online/offline threshold", () => {
  let testUser;
  let endpoint;

  // System timeout is 5 minutes (300 seconds) based on server configuration
  const TIMEOUT_MINUTES = 5;
  const TIMEOUT_MS = TIMEOUT_MINUTES * 60 * 1000;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create a test user
    testUser = await createTestUser({
      email: "operator@example.com",
    });

    // PRECONDITION: System has a defined timeout
    endpoint = await createTestEndpoint(testUser.id, {
      name: "endpoint-boundary",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should be online when lastSeen is just before timeout boundary", async () => {
    // ACTION 1: Send status message just before timeout boundary
    // Set lastSeen to (timeout - 1 second) ago
    const justBeforeTimeout = new Date(Date.now() - (TIMEOUT_MS - 1000));
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: justBeforeTimeout,
    });

    // ACTION 2: Query status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Should be online (still within timeout)
    expect(response.body).toHaveProperty("id", endpoint.id);
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");

    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(justBeforeTimeout.getTime());
  });

  test("should be offline when lastSeen is beyond timeout boundary", async () => {
    // ACTION 1: Send status message beyond timeout boundary
    // Set lastSeen to (timeout + 1 second) ago
    const beyondTimeout = new Date(Date.now() - (TIMEOUT_MS + 1000));
    await updateEndpointStatus(endpoint.id, {
      isOnline: false,
      lastSeen: beyondTimeout,
    });

    // ACTION 2: Query status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Should be offline (beyond timeout)
    expect(response.body).toHaveProperty("id", endpoint.id);
    expect(response.body).toHaveProperty("isOnline", false);
    expect(response.body).toHaveProperty("lastSeen");

    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(beyondTimeout.getTime());
  });

  test("should have consistent behavior at exact timeout boundary", async () => {
    // ACTION 1: Send status message at exactly the timeout boundary
    // Set lastSeen to exactly timeout ago
    const exactlyAtTimeout = new Date(Date.now() - TIMEOUT_MS);
    await updateEndpointStatus(endpoint.id, {
      isOnline: true, // Set as online initially
      lastSeen: exactlyAtTimeout,
    });

    // ACTION 2: Query status at the boundary
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Consistent behavior - document what happens at exact boundary
    // The system should have a clear rule: either inclusive (still online) or exclusive (now offline)
    expect(response.body).toHaveProperty("id", endpoint.id);
    expect(response.body).toHaveProperty("isOnline");
    expect(response.body).toHaveProperty("lastSeen");

    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(exactlyAtTimeout.getTime());

    // Document the boundary behavior for this system
    // Based on the implementation, if lastSeen < cutoff (lt operator), it's offline
    // So at exactly the timeout, it should still be online (exclusive boundary)
    const isOnline = response.body.isOnline;
    expect(typeof isOnline).toBe("boolean");

    // The behavior should be consistent - test that querying again gives same result
    const response2 = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    expect(response2.body.isOnline).toBe(isOnline);
  });

  test("should consistently handle multiple endpoints at boundary", async () => {
    // Create additional endpoints at different boundary positions
    const endpoint1 = await createTestEndpoint(testUser.id, {
      name: "endpoint-before",
      isActive: true,
    });

    const endpoint2 = await createTestEndpoint(testUser.id, {
      name: "endpoint-exact",
      isActive: true,
    });

    const endpoint3 = await createTestEndpoint(testUser.id, {
      name: "endpoint-after",
      isActive: true,
    });

    // Set endpoints at different positions relative to boundary
    const beforeBoundary = new Date(Date.now() - (TIMEOUT_MS - 1000));
    const exactBoundary = new Date(Date.now() - TIMEOUT_MS);
    const afterBoundary = new Date(Date.now() - (TIMEOUT_MS + 1000));

    await updateEndpointStatus(endpoint1.id, {
      isOnline: true,
      lastSeen: beforeBoundary,
    });

    await updateEndpointStatus(endpoint2.id, {
      isOnline: true,
      lastSeen: exactBoundary,
    });

    await updateEndpointStatus(endpoint3.id, {
      isOnline: false,
      lastSeen: afterBoundary,
    });

    // Query all endpoints
    const response = await makeRequest()
      .get("/api/endpoints/status")
      .expect(200);

    // Find our test endpoints
    const ep1Status = response.body.find((ep) => ep.id === endpoint1.id);
    const ep2Status = response.body.find((ep) => ep.id === endpoint2.id);
    const ep3Status = response.body.find((ep) => ep.id === endpoint3.id);

    // EXPECTED RESULT: Consistent boundary behavior
    expect(ep1Status).toBeDefined();
    expect(ep1Status.isOnline).toBe(true); // Before boundary - online

    expect(ep2Status).toBeDefined();
    expect(typeof ep2Status.isOnline).toBe("boolean"); // At boundary - consistent

    expect(ep3Status).toBeDefined();
    expect(ep3Status.isOnline).toBe(false); // After boundary - offline
  });

  test("should preserve timestamp precision at boundary conditions", async () => {
    // Test that timestamps are preserved accurately even at boundaries
    const boundaryTime = new Date(Date.now() - TIMEOUT_MS);

    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: boundaryTime,
    });

    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // Timestamp should be exactly preserved, including milliseconds
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate.getTime()).toBe(boundaryTime.getTime());

    // Verify millisecond precision is maintained
    expect(lastSeenDate.getMilliseconds()).toBe(
      boundaryTime.getMilliseconds()
    );
  });
});