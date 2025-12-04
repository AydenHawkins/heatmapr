/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-237
 * Description: Invalid RSSI data type (e.g., string instead of integer)
 * Precondition: Server is running
 * Action: Send scan data with RSSI as wrong data type
 * Expected Result: Request is rejected with validation error (400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-237: Invalid RSSI data type", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-invalid-rssi-type",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject scan with RSSI as string", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with RSSI as string instead of integer
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: "-50",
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

  test("should reject scan with RSSI as boolean", async () => {
    // ACTION: Send scan data with RSSI as boolean
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: true,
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

  test("should reject scan with RSSI as object", async () => {
    // ACTION: Send scan data with RSSI as object
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: { value: -50 },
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

  test("should reject scan with RSSI as array", async () => {
    // ACTION: Send scan data with RSSI as array
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: [-50],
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

  test("should reject scan with RSSI as non-numeric string", async () => {
    // ACTION: Send scan data with RSSI as text string
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: "weak",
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

  test("should reject scan with RSSI as float with decimal", async () => {
    // ACTION: Send scan data with RSSI as float (RSSI should be integer)
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50.5,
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

  test("should reject entire scan if any reading has invalid RSSI type", async () => {
    // Test with multiple readings where one has invalid RSSI type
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
          mac: "BB:BB:BB:BB:BB:BB",
          rssi: "invalid",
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

  test("should provide clear error message for invalid RSSI type", async () => {
    // Verify error message is descriptive
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: "not-a-number",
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
