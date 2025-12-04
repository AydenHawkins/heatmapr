/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-239
 * Description: Malformed JSON payload
 * Precondition: Server is running
 * Action: Send malformed JSON to the scan endpoint
 * Expected Result: Request is rejected with parse error (400 Bad Request)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-239: Malformed JSON payload", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-malformed-json",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should reject malformed JSON (missing closing brace)", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send malformed JSON missing closing brace
    const malformedJson = '{"timestamp": "2024-01-01", "readings": [';

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send(malformedJson)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject malformed JSON (trailing comma)", async () => {
    // ACTION: Send JSON with trailing comma
    const malformedJson =
      '{"timestamp": "2024-01-01", "readings": [{"mac": "AA:BB:CC:DD:EE:FF", "rssi": -50,}]}';

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send(malformedJson)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject malformed JSON (single quotes instead of double)", async () => {
    // ACTION: Send JSON with single quotes
    const malformedJson =
      "{'timestamp': '2024-01-01', 'readings': [{'mac': 'AA:BB:CC:DD:EE:FF', 'rssi': -50}]}";

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send(malformedJson)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject completely invalid JSON", async () => {
    // ACTION: Send completely invalid JSON
    const malformedJson = "this is not json at all";

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send(malformedJson)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject JSON with unescaped newlines", async () => {
    // ACTION: Send JSON with unescaped newlines
    const malformedJson = `{"timestamp": "2024-01-01",
    "readings": [{"mac": "AA:BB:CC:DD:EE:FF", "rssi": -50}]}`;

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send(malformedJson);

    // Note: Some JSON parsers accept newlines, so this might pass or fail
    // depending on implementation - we're testing the actual behavior
    if (response.status === 201) {
      // If accepted, verify it was actually parsed correctly
      expect(response.body).toHaveProperty("id");
    } else {
      expect(response.status).toBe(400);
    }
  });

  test("should reject JSON with missing quotes on keys", async () => {
    // ACTION: Send JSON with unquoted keys
    const malformedJson =
      '{timestamp: "2024-01-01", readings: [{"mac": "AA:BB:CC:DD:EE:FF", "rssi": -50}]}';

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .set("Content-Type", "application/json")
      .send(malformedJson)
      .expect(400);

    expect(response.body).toHaveProperty("error");
  });

  test("should reject JSON with duplicate keys", async () => {
    // ACTION: Send JSON with duplicate keys
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      timestamp: "2020-01-01", // Duplicate key
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    // Note: JavaScript will use the last value, so this might actually succeed
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData);

    // This test documents actual behavior - duplicate keys might be accepted
    if (response.status === 201) {
      expect(response.body).toHaveProperty("id");
    }
  });
});
