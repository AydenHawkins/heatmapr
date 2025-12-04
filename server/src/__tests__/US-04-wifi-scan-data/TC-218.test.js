/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-218
 * Description: Scan data from multiple endpoints is stored
 * Precondition: Server is running
 * Action: Multiple endpoints (A, B, C) each send scan data
 * Expected Result: All records from all endpoints are stored in database; data is correctly attributed to respective endpoints
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-218: Scan data from multiple endpoints is stored", () => {
  let testUser;
  let endpointA;
  let endpointB;
  let endpointC;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user
    testUser = await createTestUser({});

    // Create three test endpoints
    endpointA = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-A",
      isActive: true,
    });

    endpointB = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-B",
      isActive: true,
    });

    endpointC = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-C",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should store scan data from multiple endpoints with correct attribution", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Multiple endpoints (A, B, C) each send scan data
    const now = new Date();

    // Endpoint A sends scan data
    const scanDataA = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:AA:AA:AA:AA:AA",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const responseA = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointA.apiKey)
      .send(scanDataA)
      .expect(201)
      .expect("Content-Type", /json/);

    // Endpoint B sends scan data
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
      .expect(201)
      .expect("Content-Type", /json/);

    // Endpoint C sends scan data
    const scanDataC = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "CC:CC:CC:CC:CC:CC",
          rssi: -70,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const responseC = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpointC.apiKey)
      .send(scanDataC)
      .expect(201)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: All records from all endpoints are stored
    expect(responseA.body).toHaveProperty("id");
    expect(responseB.body).toHaveProperty("id");
    expect(responseC.body).toHaveProperty("id");

    // All scan IDs should be unique
    const scanIds = [responseA.body.id, responseB.body.id, responseC.body.id];
    expect(new Set(scanIds).size).toBe(3);

    // EXPECTED RESULT: Data is correctly attributed to respective endpoints
    expect(responseA.body).toHaveProperty("endpointId", endpointA.id);
    expect(responseB.body).toHaveProperty("endpointId", endpointB.id);
    expect(responseC.body).toHaveProperty("endpointId", endpointC.id);

    // Verify each scan can be retrieved with correct attribution
    const retrievedScanA = await makeRequest()
      .get(`/api/scans/${responseA.body.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(retrievedScanA.body).toHaveProperty("endpointId", endpointA.id);
    expect(retrievedScanA.body.readings[0]).toHaveProperty(
      "mac",
      "aa:aa:aa:aa:aa:aa",
    );
    expect(retrievedScanA.body.readings[0]).toHaveProperty("rssi", -50);

    const retrievedScanB = await makeRequest()
      .get(`/api/scans/${responseB.body.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(retrievedScanB.body).toHaveProperty("endpointId", endpointB.id);
    expect(retrievedScanB.body.readings[0]).toHaveProperty(
      "mac",
      "bb:bb:bb:bb:bb:bb",
    );
    expect(retrievedScanB.body.readings[0]).toHaveProperty("rssi", -60);

    const retrievedScanC = await makeRequest()
      .get(`/api/scans/${responseC.body.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(retrievedScanC.body).toHaveProperty("endpointId", endpointC.id);
    expect(retrievedScanC.body.readings[0]).toHaveProperty(
      "mac",
      "cc:cc:cc:cc:cc:cc",
    );
    expect(retrievedScanC.body.readings[0]).toHaveProperty("rssi", -70);

    // Verify endpoint-specific scan retrieval
    const scansForA = await makeRequest()
      .get(`/api/scans/endpoint/${endpointA.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(Array.isArray(scansForA.body)).toBe(true);
    expect(scansForA.body.length).toBeGreaterThanOrEqual(1);
    expect(scansForA.body[0]).toHaveProperty("endpointId", endpointA.id);

    const scansForB = await makeRequest()
      .get(`/api/scans/endpoint/${endpointB.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(Array.isArray(scansForB.body)).toBe(true);
    expect(scansForB.body.length).toBeGreaterThanOrEqual(1);
    expect(scansForB.body[0]).toHaveProperty("endpointId", endpointB.id);

    const scansForC = await makeRequest()
      .get(`/api/scans/endpoint/${endpointC.id}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(Array.isArray(scansForC.body)).toBe(true);
    expect(scansForC.body.length).toBeGreaterThanOrEqual(1);
    expect(scansForC.body[0]).toHaveProperty("endpointId", endpointC.id);
  });
});
