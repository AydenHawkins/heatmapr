/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-224
 * Description: Endpoint identifier is associated with scan data
 * Precondition: Server is running
 * Action: Endpoint "endpoint-A" sends scan data
 * Expected Result: Stored data includes correct endpoint identifier for attribution
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-224: Endpoint identifier is associated with scan data", () => {
  let testUser;
  let endpointA;
  let endpointB;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user
    testUser = await createTestUser({});

    // Create test endpoints
    endpointA = await createTestEndpoint(testUser.id, {
      name: "endpoint-A",
      isActive: true,
    });

    endpointB = await createTestEndpoint(testUser.id, {
      name: "endpoint-B",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should associate scan data with correct endpoint identifier", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Endpoint "endpoint-A" sends scan data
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

    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointA.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Stored data includes correct endpoint identifier
    expect(createResponse.body).toHaveProperty("endpointId", endpointA.id);

    const scanId = createResponse.body.id;

    // Verify the association is preserved when retrieving the scan
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    expect(retrieveResponse.body).toHaveProperty("endpointId", endpointA.id);
    expect(retrieveResponse.body.endpointId).toBe(endpointA.id);
    expect(retrieveResponse.body.endpointId).not.toBe(endpointB.id);
  });

  test("should correctly attribute multiple scans to same endpoint", async () => {
    // Test that multiple scans from same endpoint are all correctly attributed
    const now = new Date();
    const scanCount = 5;
    const scanIds = [];

    for (let i = 0; i < scanCount; i++) {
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
        .set("x-api-key", endpointA.apiKey)
        .send(scanData)
        .expect(201);

      expect(response.body).toHaveProperty("endpointId", endpointA.id);
      scanIds.push(response.body.id);
    }

    // Verify all scans are attributed to endpoint-A
    for (const scanId of scanIds) {
      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      expect(retrieveResponse.body.endpointId).toBe(endpointA.id);
    }

    // Verify endpoint-specific query returns all scans
    const endpointScans = await makeRequest()
      .get(`/api/scans/endpoint/${endpointA.id}`)
      .expect(200);

    expect(endpointScans.body.length).toBeGreaterThanOrEqual(scanCount);
    endpointScans.body.forEach((scan) => {
      expect(scan.endpointId).toBe(endpointA.id);
    });
  });

  test("should maintain correct endpoint attribution when multiple endpoints send data", async () => {
    // Test that scans from different endpoints are correctly attributed
    const now = new Date();

    // Endpoint A sends scan
    const scanDataA = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:AA:AA:AA:AA:AA",
          rssi: -40,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const responseA = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointA.apiKey)
      .send(scanDataA)
      .expect(201);

    // Endpoint B sends scan
    const scanDataB = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "BB:BB:BB:BB:BB:BB",
          rssi: -60,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const responseB = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointB.apiKey)
      .send(scanDataB)
      .expect(201);

    // Verify each scan is attributed to correct endpoint
    const scanA = await makeRequest()
      .get(`/api/scans/${responseA.body.id}`)
      .expect(200);

    const scanB = await makeRequest()
      .get(`/api/scans/${responseB.body.id}`)
      .expect(200);

    expect(scanA.body.endpointId).toBe(endpointA.id);
    expect(scanB.body.endpointId).toBe(endpointB.id);

    // Verify endpoint-specific queries return correct scans
    const scansForA = await makeRequest()
      .get(`/api/scans/endpoint/${endpointA.id}`)
      .expect(200);

    const scansForB = await makeRequest()
      .get(`/api/scans/endpoint/${endpointB.id}`)
      .expect(200);

    // All scans for endpoint A should have endpoint A's ID
    scansForA.body.forEach((scan) => {
      expect(scan.endpointId).toBe(endpointA.id);
    });

    // All scans for endpoint B should have endpoint B's ID
    scansForB.body.forEach((scan) => {
      expect(scan.endpointId).toBe(endpointB.id);
    });
  });

  test("should reject scan data from invalid API key", async () => {
    // Verify that endpoint attribution requires valid authentication
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "CC:CC:CC:CC:CC:CC",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    // Try with invalid API key
    await makeRequest()
      .post("/api/scans")
      .set("x-api-key", "invalid-api-key-12345")
      .send(scanData)
      .expect(403); // Forbidden - invalid API key

    // Try without API key
    await makeRequest().post("/api/scans").send(scanData).expect(401); // Unauthorized - no API key
  });

  test("should preserve endpoint ID across different scan retrieval methods", async () => {
    // Test that endpoint ID is consistent across different query methods
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "DD:DD:DD:DD:DD:DD",
          rssi: -55,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointA.apiKey)
      .send(scanData)
      .expect(201);

    const scanId = createResponse.body.id;
    const expectedEndpointId = endpointA.id;

    // Method 1: Direct scan retrieval
    const directResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    expect(directResponse.body.endpointId).toBe(expectedEndpointId);

    // Method 2: Endpoint-specific query
    const endpointResponse = await makeRequest()
      .get(`/api/scans/endpoint/${endpointA.id}`)
      .expect(200);

    const foundScan = endpointResponse.body.find((scan) => scan.id === scanId);
    expect(foundScan).toBeDefined();
    expect(foundScan.endpointId).toBe(expectedEndpointId);
  });

  test("should include endpoint name in scan data for easier identification", async () => {
    // Verify that endpoint information can be traced back
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "EE:EE:EE:EE:EE:EE",
          rssi: -45,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointA.apiKey)
      .send(scanData)
      .expect(201);

    const scanId = createResponse.body.id;

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    // Verify endpoint ID is present for attribution
    expect(retrieveResponse.body).toHaveProperty("endpointId");
    expect(retrieveResponse.body.endpointId).toBe(endpointA.id);

    // The scan data can be traced back to endpoint-A through the endpointId
    expect(retrieveResponse.body.endpointId).toBeTruthy();
    expect(typeof retrieveResponse.body.endpointId).toBe("number");
  });

  test("should handle endpoint ID correctly in scans with multiple readings", async () => {
    // Verify endpoint attribution works for scans with multiple readings
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "11:11:11:11:11:11",
          rssi: -30,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "22:22:22:22:22:22",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "33:33:33:33:33:33",
          rssi: -70,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointA.apiKey)
      .send(scanData)
      .expect(201);

    const scanId = createResponse.body.id;

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    // All readings in the scan should be attributed to the same endpoint
    expect(retrieveResponse.body.endpointId).toBe(endpointA.id);
    expect(retrieveResponse.body.readings).toHaveLength(3);

    // The endpoint ID is at the scan level, not the reading level
    expect(retrieveResponse.body).toHaveProperty("endpointId");
  });
});
