/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-229
 * Description: Scan data with future timestamp
 * Precondition: Server is running
 * Action: Send scan data with timestamp in the future
 * Expected Result: Data is stored (or rejected, based on validation rules - needs clarification)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-229: Scan data with future timestamp", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-future",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should handle future timestamp", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with timestamp in the future
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year in future

    const scanData = {
      timestamp: futureDate.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: futureDate.toISOString().split("T")[1],
        },
      ],
    };

    // EXPECTED RESULT: System behavior (currently accepts future timestamps)
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(response.body).toHaveProperty("id");
    const scanId = response.body.id;

    // Verify scan was stored with future timestamp
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    expect(retrieveResponse.body).toHaveProperty("piTimestamp");
    const storedTimestamp = new Date(retrieveResponse.body.piTimestamp);

    // Verify the stored timestamp is in the future
    expect(storedTimestamp.getTime()).toBeGreaterThan(Date.now());
  });
});
