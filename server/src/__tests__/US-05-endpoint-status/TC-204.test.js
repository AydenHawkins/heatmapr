/**
 * Black Box Test Suite for User Story #5
 * As a system operator, I want the server to track and expose the best-known status
 * of all endpoints (online, last scan) so that I can monitor fleet health.
 *
 * Test Case: TC-204
 * Description: Timestamp format is valid and parseable
 * Precondition: Endpoint has sent a status message
 * Action: Query the endpoint's status
 * Expected Result: Timestamp is in a valid, consistent format (e.g., ISO 8601, Unix timestamp)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
} = require("../helpers/dbHelpers");

describe("TC-204: Timestamp format is valid and parseable", () => {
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

    // Create endpoint
    endpoint = await createTestEndpoint(testUser.id, {
      name: "endpoint-test",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should return timestamp in valid ISO 8601 format", async () => {
    // PRECONDITION: Endpoint has sent a status message
    const statusTimestamp = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: statusTimestamp,
    });

    // ACTION: Query the endpoint's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Timestamp is in a valid, consistent format
    expect(response.body).toHaveProperty("lastSeen");

    const lastSeen = response.body.lastSeen;

    // Verify timestamp is a string (JSON format)
    expect(typeof lastSeen).toBe("string");

    // Verify timestamp matches ISO 8601 format
    // ISO 8601 format: YYYY-MM-DDTHH:mm:ss.sssZ or similar
    const iso8601Regex =
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    expect(lastSeen).toMatch(iso8601Regex);

    // Verify timestamp can be parsed by JavaScript Date
    const parsedDate = new Date(lastSeen);
    expect(parsedDate).toBeInstanceOf(Date);
    expect(parsedDate.getTime()).not.toBeNaN();

    // Verify the parsed date is valid and reasonable (not in the far future or past)
    const now = Date.now();
    const parsedTime = parsedDate.getTime();
    const oneDayInMs = 24 * 60 * 60 * 1000;

    expect(parsedTime).toBeGreaterThan(now - oneDayInMs); // Not more than 1 day in the past
    expect(parsedTime).toBeLessThan(now + oneDayInMs); // Not more than 1 day in the future
  });

  test("should return consistent timestamp format for lastScan when present", async () => {
    // PRECONDITION: Endpoint has sent both status and scan messages
    const statusTimestamp = new Date();
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: statusTimestamp,
      lastScan: statusTimestamp,
    });

    // ACTION: Query the endpoint's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Both timestamps are in the same valid format
    expect(response.body).toHaveProperty("lastSeen");
    expect(response.body).toHaveProperty("lastScan");

    const lastSeen = response.body.lastSeen;
    const lastScan = response.body.lastScan;

    // Both should be strings
    expect(typeof lastSeen).toBe("string");
    expect(typeof lastScan).toBe("string");

    // Both should match ISO 8601 format
    const iso8601Regex =
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    expect(lastSeen).toMatch(iso8601Regex);
    expect(lastScan).toMatch(iso8601Regex);

    // Both should be parseable
    const parsedLastSeen = new Date(lastSeen);
    const parsedLastScan = new Date(lastScan);
    expect(parsedLastSeen).toBeInstanceOf(Date);
    expect(parsedLastScan).toBeInstanceOf(Date);
    expect(parsedLastSeen.getTime()).not.toBeNaN();
    expect(parsedLastScan.getTime()).not.toBeNaN();
  });

  test("should maintain timestamp precision (milliseconds)", async () => {
    // PRECONDITION: Endpoint has sent a status message with specific milliseconds
    const specificTimestamp = new Date("2024-11-23T15:30:45.123Z");
    await updateEndpointStatus(endpoint.id, {
      isOnline: true,
      lastSeen: specificTimestamp,
    });

    // ACTION: Query the endpoint's status
    const response = await makeRequest()
      .get(`/api/endpoints/status?id=${endpoint.id}`)
      .expect(200);

    // EXPECTED RESULT: Timestamp preserves millisecond precision
    const lastSeen = response.body.lastSeen;
    const parsedDate = new Date(lastSeen);

    // Verify the timestamp matches the original (within acceptable precision)
    expect(parsedDate.getTime()).toBe(specificTimestamp.getTime());
  });
});