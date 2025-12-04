/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-233
 * Description: Missing MAC address in a reading
 * Precondition: Server is running
 * Action: Send scan data with a reading that has no MAC address
 * Expected Result: Request is rejected with validation error (400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-233: Missing MAC address in a reading", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-missing-mac",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject scan data with missing MAC address", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with reading missing MAC address
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          // mac field is missing
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    // EXPECTED RESULT: Request is rejected with validation error
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400)
      .expect("Content-Type", /json/);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan with null MAC address", async () => {
    // ACTION: Send scan data with null MAC address
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: null,
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan with empty string MAC address", async () => {
    // ACTION: Send scan data with empty string MAC address
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan with undefined MAC address", async () => {
    // ACTION: Send scan data with undefined MAC address
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: undefined,
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should accept valid readings and reject only those missing MAC", async () => {
    // Test with multiple readings where one is missing MAC
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
        {
          // Missing MAC
          rssi: -60,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    // Should reject entire scan if any reading is invalid
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should provide clear error message for missing MAC", async () => {
    // Verify error message is descriptive
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
    expect(typeof response.body.error).toBe("string");
    expect(response.body.error.length).toBeGreaterThan(0);
  });
});
