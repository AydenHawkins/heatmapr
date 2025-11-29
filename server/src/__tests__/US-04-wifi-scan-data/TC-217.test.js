/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-217
 * Description: Multiple scan records from single endpoint are stored
 * Precondition: Server is running
 * Action: Single endpoint sends multiple Wi-Fi scan records (e.g., 10 records)
 * Expected Result: All records are written to database without loss; count matches sent records
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-217: Multiple scan records from single endpoint are stored", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await cleanupTestData();

    // Create a test user and endpoint with API key
    testUser = await createTestUser({
      email: "operator@example.com",
    });

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-multiple-scans",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should store all multiple scan records without loss", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Single endpoint sends multiple Wi-Fi scan records (10 records)
    const scanCount = 10;
    const scanIds = [];

    for (let i = 0; i < scanCount; i++) {
      const now = new Date(Date.now() + i * 1000); // Each scan 1 second apart
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:EE:${i.toString(16).padStart(2, "0")}`, // Unique MAC for each scan
            rssi: -45 - i, // Varying RSSI values
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const response = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201)
        .expect("Content-Type", /json/);

      expect(response.body).toHaveProperty("id");
      scanIds.push(response.body.id);
    }

    // EXPECTED RESULT: All records are written to database without loss
    expect(scanIds).toHaveLength(scanCount);
    expect(new Set(scanIds).size).toBe(scanCount); // All IDs are unique

    // BUG: Route defined as /api/scans/endpoint/:id but controller accesses req.params.endpointId
    // This causes a 400 Bad Request instead of returning the scans
    // Verify count matches by retrieving recent scans for this endpoint
    const recentScansResponse = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}?limit=20`)
      .expect(200)
      .expect("Content-Type", /json/);

    // Count matches sent records
    expect(Array.isArray(recentScansResponse.body)).toBe(true);
    expect(recentScansResponse.body).toHaveLength(scanCount);

    // Verify each scan in the response has the correct endpoint ID
    for (const scan of recentScansResponse.body) {
      expect(scan).toHaveProperty("endpointId", endpoint.id);
      expect(scan).toHaveProperty("readings");
      expect(Array.isArray(scan.readings)).toBe(true);
    }
  });
});
