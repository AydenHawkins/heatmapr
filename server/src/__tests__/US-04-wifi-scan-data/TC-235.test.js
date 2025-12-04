/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-235
 * Description: Missing timestamp
 * Precondition: Server is running
 * Action: Send scan data without timestamp field
 * Expected Result: Request is rejected with validation error (400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-235: Missing timestamp", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-missing-timestamp",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject scan data with missing timestamp", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data without timestamp field
    const now = new Date();
    const scanData = {
      // timestamp field is missing
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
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

  test("should reject scan with null timestamp", async () => {
    // ACTION: Send scan data with null timestamp
    const now = new Date();
    const scanData = {
      timestamp: null,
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
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan with undefined timestamp", async () => {
    // ACTION: Send scan data with undefined timestamp
    const now = new Date();
    const scanData = {
      timestamp: undefined,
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
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan with empty string timestamp", async () => {
    // ACTION: Send scan data with empty string timestamp
    const now = new Date();
    const scanData = {
      timestamp: "",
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
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject scan with missing localTime in readings", async () => {
    // ACTION: Send scan data with missing localTime in readings
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          // localTime is missing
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

  test("should reject scan with null localTime in readings", async () => {
    // ACTION: Send scan data with null localTime in readings
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: null,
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

  test("should reject scan with empty string localTime in readings", async () => {
    // ACTION: Send scan data with empty string localTime
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: "",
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

  test("should provide clear error message for missing timestamp", async () => {
    // Verify error message is descriptive
    const now = new Date();
    const scanData = {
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
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(400);

    expect(response.body).toHaveProperty("error");
    expect(typeof response.body.error).toBe("string");
    expect(response.body.error.length).toBeGreaterThan(0);
  });
});
