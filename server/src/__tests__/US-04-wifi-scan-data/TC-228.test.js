/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-228
 * Description: Duplicate scan data (same MAC, timestamp, RSSI)
 * Precondition: Server is running
 * Action: Send identical scan record twice
 * Expected Result: Behavior is consistent with requirements (either both stored, or duplicate detection - needs clarification)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-228: Duplicate scan data (same MAC, timestamp, RSSI)", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-duplicate",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should handle duplicate scan data consistently", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send identical scan record twice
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

    // Send first scan
    const response1 = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(response1.body).toHaveProperty("id");
    const scanId1 = response1.body.id;

    // Send identical scan again
    const response2 = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(response2.body).toHaveProperty("id");
    const scanId2 = response2.body.id;

    // EXPECTED RESULT: Behavior is consistent
    // System currently allows duplicates - both scans are stored with different IDs
    expect(scanId1).not.toBe(scanId2); // Different scan records

    // Verify both scans exist and are identical in content
    const scan1 = await makeRequest().get(`/api/scans/${scanId1}`).expect(200);

    const scan2 = await makeRequest().get(`/api/scans/${scanId2}`).expect(200);

    // Both should have same data (except ID)
    expect(scan1.body.readings[0].mac).toBe(scan2.body.readings[0].mac);
    expect(scan1.body.readings[0].rssi).toBe(scan2.body.readings[0].rssi);
    expect(scan1.body.endpointId).toBe(scan2.body.endpointId);

    // Both scans should appear in endpoint query
    const endpointScans = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}`)
      .expect(200);

    expect(endpointScans.body.length).toBeGreaterThanOrEqual(2);
  });
});
