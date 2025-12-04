/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-236
 * Description: Invalid MAC address format (e.g., 'invalid-mac')
 * Precondition: Server is running
 * Action: Send scan data with invalid MAC address format
 * Expected Result: Request is rejected with validation error (400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-236: Invalid MAC address format", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-invalid-mac-format",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject scan with invalid MAC address string", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with invalid MAC address
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "invalid-mac",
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

  test("should reject MAC address without colons", async () => {
    // ACTION: Send MAC address without colon separators
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AABBCCDDEEFF",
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

  test("should reject MAC address with wrong number of octets", async () => {
    // ACTION: Send MAC address with only 5 octets instead of 6
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE",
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

  test("should reject MAC address with invalid characters", async () => {
    // ACTION: Send MAC address with invalid hex characters (G, Z)
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "GG:ZZ:CC:DD:EE:FF",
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

  test("should reject MAC address with wrong separator (dash instead of colon)", async () => {
    // ACTION: Send MAC address with dashes instead of colons
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA-BB-CC-DD-EE-FF",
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

  test("should reject MAC address with too many octets", async () => {
    // ACTION: Send MAC address with 7 octets instead of 6
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF:00",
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

  test("should reject MAC address with single-digit octets", async () => {
    // ACTION: Send MAC address with single hex digits instead of pairs
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "A:B:C:D:E:F",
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

  test("should reject MAC address as a number", async () => {
    // ACTION: Send MAC address as numeric value
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: 123456789,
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

  test("should reject entire scan if any reading has invalid MAC", async () => {
    // Test with multiple readings where one has invalid MAC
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
          mac: "invalid-mac-address",
          rssi: -60,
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

  test("should provide clear error message for invalid MAC format", async () => {
    // Verify error message is descriptive
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "not-a-valid-mac",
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
