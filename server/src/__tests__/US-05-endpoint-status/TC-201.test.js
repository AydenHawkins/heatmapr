/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-201
 * Description: Query returns offline status for inactive endpoint
 * Precondition: Endpoint "endpoint-B" has not sent a status message within the timeout period
 * Action: Query the server for endpoint-B's status
 * Expected Result: Response contains endpoint-B with status "offline" and the timestamp of its last known message
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-201: Query returns offline status for inactive endpoint", () => {
  let testUser;
  let endpointB;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create a test user
    testUser = await createTestUser({
      email: "operator@example.com",
    });

    // Create endpoint-B
    endpointB = await createTestEndpoint(testUser.id, {
      name: "endpoint-B",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should return offline status when endpoint has not sent status within timeout period", async () => {
    // PRECONDITION: Endpoint "endpoint-B" has not sent a status message within the timeout period
    // Set lastSeen to 10 minutes ago (beyond the 5 minute timeout)
    const oldTimestamp = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago
    await updateEndpointStatus(endpointB.id, {
      isOnline: false,
      lastSeen: oldTimestamp,
    });

    // ACTION: Query the server for endpoint-B's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointB.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Response contains endpoint-B with status "offline" and the timestamp of its last known message
    expect(response.body).toHaveProperty("id", endpointB.id);
    expect(response.body).toHaveProperty("name", "endpoint-B");
    expect(response.body).toHaveProperty("isOnline", false);
    expect(response.body).toHaveProperty("lastSeen");

    // Validate that lastSeen is a valid timestamp
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate).toBeInstanceOf(Date);
    expect(lastSeenDate.getTime()).not.toBeNaN();

    // Validate that the timestamp matches the old timestamp we set
    expect(lastSeenDate.getTime()).toBe(oldTimestamp.getTime());

    // Validate that the timestamp is old (more than 5 minutes ago)
    const timeDiff = Date.now() - lastSeenDate.getTime();
    expect(timeDiff).toBeGreaterThan(5 * 60 * 1000); // Greater than 5 minutes
  });
});
