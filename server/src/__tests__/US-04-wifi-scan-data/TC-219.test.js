/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-219
 * Description: Scan data is stored in real-time
 * Precondition: Server is running
 * Action:
 *   1. Send scan data from endpoint
 *   2. Immediately query database for that record
 * Expected Result: Data is available in database within acceptable latency (e.g., < 1 second)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-219: Scan data is stored in real-time", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-realtime",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should make scan data available within acceptable latency (< 1 second)", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data from endpoint and measure latency
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -55,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const startTime = Date.now();

    // Send scan data
    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(createResponse.body).toHaveProperty("id");
    const scanId = createResponse.body.id;

    // Immediately query database for that record
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200)
      .expect("Content-Type", /json/);

    const endTime = Date.now();
    const latency = endTime - startTime;

    // EXPECTED RESULT: Data is available within acceptable latency (< 1 second)
    expect(latency).toBeLessThan(1000); // Less than 1000ms (1 second)

    // Verify the data is correct
    expect(retrieveResponse.body).toHaveProperty("id", scanId);
    expect(retrieveResponse.body).toHaveProperty("endpointId", endpoint.id);
    expect(retrieveResponse.body.readings[0]).toHaveProperty(
      "mac",
      "aa:bb:cc:dd:ee:ff",
    );
    expect(retrieveResponse.body.readings[0]).toHaveProperty("rssi", -55);

    // Additional verification: Query by endpoint ID should also return the scan immediately
    const endpointScanStartTime = Date.now();

    const endpointScansResponse = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    const endpointScanEndTime = Date.now();
    const endpointQueryLatency = endpointScanEndTime - endpointScanStartTime;

    // Verify endpoint query is also fast
    expect(endpointQueryLatency).toBeLessThan(1000);

    // Verify the scan appears in endpoint-specific query
    expect(Array.isArray(endpointScansResponse.body)).toBe(true);
    expect(endpointScansResponse.body.length).toBeGreaterThanOrEqual(1);

    const foundScan = endpointScansResponse.body.find(
      (scan) => scan.id === scanId,
    );
    expect(foundScan).toBeDefined();
    expect(foundScan).toHaveProperty("endpointId", endpoint.id);
  });

  test("should handle multiple rapid scan submissions in real-time", async () => {
    // Test that multiple scans sent in quick succession are all stored
    const scanCount = 5;
    const scanIds = [];
    const startTime = Date.now();

    // Send multiple scans rapidly
    for (let i = 0; i < scanCount; i++) {
      const now = new Date();
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:EE:${i.toString(16).padStart(2, "0")}`,
            rssi: -50 - i,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const response = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      scanIds.push(response.body.id);
    }

    const endTime = Date.now();
    const totalLatency = endTime - startTime;

    // All scans should be stored
    expect(scanIds).toHaveLength(scanCount);
    expect(new Set(scanIds).size).toBe(scanCount); // All unique

    // Total time should be reasonable (< 5 seconds for 5 scans)
    expect(totalLatency).toBeLessThan(5000);

    // Verify all scans are immediately queryable
    const queryStartTime = Date.now();

    const endpointScans = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}?limit=10`)
      .expect(200);

    const queryEndTime = Date.now();
    const queryLatency = queryEndTime - queryStartTime;

    expect(queryLatency).toBeLessThan(1000);
    expect(endpointScans.body.length).toBeGreaterThanOrEqual(scanCount);

    // Verify all scan IDs are present
    const returnedIds = endpointScans.body.map((scan) => scan.id);
    for (const scanId of scanIds) {
      expect(returnedIds).toContain(scanId);
    }
  });
});
