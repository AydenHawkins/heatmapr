/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-203
 * Description: Status reflects most recent message
 * Precondition: Endpoint "endpoint-A" exists
 * Action:
 *   1. Send status message at time T1
 *   2. Send another status message at time T2 (later than T1)
 *   3. Query endpoint-A's status
 * Expected Result: Response shows timestamp T2 (the most recent)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-203: Status reflects most recent message", () => {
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

    // PRECONDITION: Endpoint "endpoint-A" exists
    endpointA = await createTestEndpoint(testUser.id, {
      name: "endpoint-A",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should reflect the most recent status message timestamp", async () => {
    // ACTION 1: Send status message at time T1
    const T1 = new Date(Date.now() - 5000); // 5 seconds ago
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: T1,
    });

    // ACTION 2: Send another status message at time T2 (later than T1)
    const T2 = new Date(); // Current time
    await updateEndpointStatus(endpointA.id, {
      isOnline: true,
      lastSeen: T2,
    });

    // ACTION 3: Query endpoint-A's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointA.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Response shows timestamp T2 (the most recent)
    expect(response.body).toHaveProperty("id", endpointA.id);
    expect(response.body).toHaveProperty("name", "endpoint-A");
    expect(response.body).toHaveProperty("isOnline", true);
    expect(response.body).toHaveProperty("lastSeen");

    // Validate that lastSeen is T2, not T1
    const lastSeenDate = new Date(response.body.lastSeen);
    expect(lastSeenDate).toBeInstanceOf(Date);
    expect(lastSeenDate.getTime()).not.toBeNaN();

    // The timestamp should be T2, not T1
    expect(lastSeenDate.getTime()).toBe(T2.getTime());
    expect(lastSeenDate.getTime()).not.toBe(T1.getTime());

    // T2 should be later than T1
    expect(T2.getTime()).toBeGreaterThan(T1.getTime());
  });
});
