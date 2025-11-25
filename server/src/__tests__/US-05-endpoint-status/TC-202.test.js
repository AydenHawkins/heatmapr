/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-202
 * Description: Query returns status for multiple endpoints
 * Precondition: Multiple endpoints (A, B, C) exist with various online/offline states
 * Action: Query the server for all endpoint statuses
 * Expected Result: Response contains all endpoints with their respective statuses and timestamps
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-202: Query returns status for multiple endpoints", () => {
  let testUser;
  let endpointA;
  let endpointB;
  let endpointC;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create a test user
    testUser = await createTestUser({
      email: "operator@example.com",
    });

    // Create endpoint-A (will be online)
    endpointA = await createTestEndpoint(testUser.id, {
      name: "endpoint-A",
      isActive: true,
    });

    // Create endpoint-B (will be offline)
    endpointB = await createTestEndpoint(testUser.id, {
      name: "endpoint-B",
      isActive: true,
    });

    // Create endpoint-C (will be online with scan data)
    endpointC = await createTestEndpoint(testUser.id, {
      name: "endpoint-C",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should return status for all endpoints with various online/offline states", async () => {
    // PRECONDITION: Multiple endpoints (A, B, C) exist with various online/offline states
    const recentTimestamp = new Date();
    const oldTimestamp = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago

    // Endpoint A: online with recent heartbeat
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: recentTimestamp,
    });

    // Endpoint B: offline with old heartbeat
    await updateEndpointStatus(endpointB.id, {
      isOnline: false,
      lastSeen: oldTimestamp,
    });

    // Endpoint C: online with recent heartbeat and scan data
    await updateEndpointStatus(endpointC.id, {
      isOnline: true,
      lastSeen: recentTimestamp,
      lastScan: recentTimestamp,
    });

    // ACTION: Query the server for all endpoint statuses
    const response = await makeRequest()
      .get("/api/endpoints/status")
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Response contains all endpoints with their respective statuses and timestamps
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThanOrEqual(3);

    // Find each endpoint in the response
    const endpointAStatus = response.body.find((ep) => ep.id === endpointA.id);
    const endpointBStatus = response.body.find((ep) => ep.id === endpointB.id);
    const endpointCStatus = response.body.find((ep) => ep.id === endpointC.id);

    // Verify endpoint A (online)
    expect(endpointAStatus).toBeDefined();
    expect(endpointAStatus).toHaveProperty("name", "endpoint-A");
    expect(endpointAStatus).toHaveProperty("isOnline", true);
    expect(endpointAStatus).toHaveProperty("lastSeen");
    const endpointALastSeen = new Date(endpointAStatus.lastSeen);
    expect(endpointALastSeen).toBeInstanceOf(Date);
    expect(endpointALastSeen.getTime()).not.toBeNaN();
    expect(Date.now() - endpointALastSeen.getTime()).toBeLessThan(60000); // Recent

    // Verify endpoint B (offline)
    expect(endpointBStatus).toBeDefined();
    expect(endpointBStatus).toHaveProperty("name", "endpoint-B");
    expect(endpointBStatus).toHaveProperty("isOnline", false);
    expect(endpointBStatus).toHaveProperty("lastSeen");
    const endpointBLastSeen = new Date(endpointBStatus.lastSeen);
    expect(endpointBLastSeen).toBeInstanceOf(Date);
    expect(endpointBLastSeen.getTime()).not.toBeNaN();
    expect(Date.now() - endpointBLastSeen.getTime()).toBeGreaterThan(
      5 * 60 * 1000,
    ); // Old

    // Verify endpoint C (online with scan data)
    expect(endpointCStatus).toBeDefined();
    expect(endpointCStatus).toHaveProperty("name", "endpoint-C");
    expect(endpointCStatus).toHaveProperty("isOnline", true);
    expect(endpointCStatus).toHaveProperty("lastSeen");
    expect(endpointCStatus).toHaveProperty("lastScan");
    const endpointCLastSeen = new Date(endpointCStatus.lastSeen);
    const endpointCLastScan = new Date(endpointCStatus.lastScan);
    expect(endpointCLastSeen).toBeInstanceOf(Date);
    expect(endpointCLastScan).toBeInstanceOf(Date);
    expect(endpointCLastSeen.getTime()).not.toBeNaN();
    expect(endpointCLastScan.getTime()).not.toBeNaN();
    expect(Date.now() - endpointCLastSeen.getTime()).toBeLessThan(60000); // Recent
  });
});
