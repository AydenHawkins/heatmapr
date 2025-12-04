/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-240
 * Description: Empty payload (no data sent)
 * Precondition: Server is running
 * Action: Send request with empty or missing body
 * Expected Result: Request is rejected with validation error (400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-240: Empty payload (no data sent)", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-empty-payload",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject completely empty payload", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send request with no body
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .expect(400)
      .expect("Content-Type", /json/);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject empty JSON object", async () => {
    // ACTION: Send empty JSON object
    const emptyData = {};

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(emptyData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject payload with empty readings array", async () => {
    // ACTION: Send scan data with empty readings array
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject payload with missing readings field", async () => {
    // ACTION: Send scan data without readings field
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject payload with null readings", async () => {
    // ACTION: Send scan data with null readings
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: null,
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject empty string as payload", async () => {
    // ACTION: Send empty string
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send("")
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should provide clear error message for empty payload", async () => {
    // Verify error message is descriptive
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send({})
      .expect(400);

    expect(response.body).toHaveProperty("error");
    expect(typeof response.body.error).toBe("string");
    expect(response.body.error.length).toBeGreaterThan(0);
  });
});
