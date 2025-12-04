/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-244
 * Description: Scan data sent before endpoint initialization
 * Precondition: Server is running but endpoint has not been registered/initialized
 * Action: Send scan data using API key from non-existent or uninitialized endpoint
 * Expected Result: Request is rejected with 401/403 Unauthorized/Forbidden
 */

const { makeRequest } = require("../helpers/testHelpers");
const { createTestUser, cleanupTestData } = require("../helpers/dbHelpers");

describe("TC-244: Scan data sent before endpoint initialization", () => {
  let testUser;

  beforeEach(async () => {
    testUser = await createTestUser({});
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject scan data with non-existent API key", async () => {
    // PRECONDITION: Server is running but endpoint not initialized

    // ACTION: Send scan data with fake/non-existent API key
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    // EXPECTED RESULT: Request is rejected (401 or 403)
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", "non-existent-api-key-12345678")
      .send(scanData)
      .expect(403); // Forbidden - invalid API key

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan data without API key header", async () => {
    // ACTION: Send scan data without x-api-key header
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .send(scanData)
      .expect(401); // Unauthorized - no API key

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan data with empty API key", async () => {
    // ACTION: Send scan data with empty API key
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", "")
      .send(scanData)
      .expect(401); // Unauthorized - empty API key

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan data with malformed API key", async () => {
    // ACTION: Send scan data with malformed API key (too short, wrong format)
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", "abc")
      .send(scanData);

    // Should be rejected (either 401 or 403)
    expect([401, 403]).toContain(response.status);
    expect(response.body).toHaveProperty("error");
  });

  test("should provide clear error message for invalid API key", async () => {
    // Verify error messages are descriptive
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", "invalid-key-format")
      .send(scanData)
      .expect(403);

    expect(response.body).toHaveProperty("error");
    expect(typeof response.body.error).toBe("string");
    expect(response.body.error.length).toBeGreaterThan(0);
  });
});
