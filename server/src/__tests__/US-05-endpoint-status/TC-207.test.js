/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-207
 * Description: Query for non-existent endpoint
 * Precondition: Endpoint "endpoint-Z" has never sent any status messages
 * Action: Query the server for endpoint-Z's status
 * Expected Result: Appropriate response indicating endpoint not found (e.g., 404, empty result, or null)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-207: Query for non-existent endpoint", () => {
  let testUser;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create a test user
    testUser = await createTestUser({
      email: "operator@example.com",
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should return 404 when querying for non-existent endpoint by ID", async () => {
    // PRECONDITION: Endpoint "endpoint-Z" does not exist
    // (No endpoint is created with this ID)

    // ACTION: Query the server for a non-existent endpoint ID
    const nonExistentId = 99999;
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${nonExistentId}`)
      .expect(404);

    // EXPECTED RESULT: Appropriate response indicating endpoint not found
    expect(response.body).toHaveProperty("error");
  });

  test("should return 400 for invalid endpoint ID format", async () => {
    // ACTION: Query with invalid ID format
    const response = await makeRequest()
      .get("/api/endpoints/status?id=invalid-id")
      .expect(400);

    // EXPECTED RESULT: Error response for invalid format
    expect(response.body).toHaveProperty("error");
  });

  test("should not include non-existent endpoint in all endpoints query", async () => {
    // Create one real endpoint
    const realEndpoint = await createTestEndpoint(testUser.id, {
      name: "endpoint-real",
      isActive: true,
    });

    // ACTION: Query for all endpoints
    const response = await makeRequest()
      .get("/api/endpoints/status")
      .expect(200);

    // EXPECTED RESULT: Only the real endpoint is returned, not any non-existent ones
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(1);
    expect(response.body[0]).toHaveProperty("id", realEndpoint.id);
    expect(response.body[0]).toHaveProperty("name", "endpoint-real");

    // Verify "endpoint-Z" is not in the results
    const endpointZ = response.body.find((ep) => ep.name === "endpoint-Z");
    expect(endpointZ).toBeUndefined();
  });

  test("should handle endpoint that exists but has never sent status messages", async () => {
    // PRECONDITION: Create endpoint that has never sent status (no lastSeen/lastScan)
    const endpointZ = await createTestEndpoint(testUser.id, {
      name: "endpoint-Z",
      isActive: true,
      // Do not set lastSeen or lastScan - they will be null
    });

    // ACTION: Query for this endpoint
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpointZ.id}`)
      .expect(200);

    // EXPECTED RESULT: Endpoint exists but has null/undefined timestamps
    expect(response.body).toHaveProperty("id", endpointZ.id);
    expect(response.body).toHaveProperty("name", "endpoint-Z");
    expect(response.body).toHaveProperty("isOnline", false); // Should be offline by default

    // lastSeen and lastScan may be null or undefined
    const lastSeen = response.body.lastSeen;
    const lastScan = response.body.lastScan;

    // These should be null or undefined since no messages were sent
    expect(lastSeen === null || lastSeen === undefined).toBe(true);
    expect(lastScan === null || lastScan === undefined).toBe(true);
  });
});
