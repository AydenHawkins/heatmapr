/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-216
 * Description: Single scan data record is stored successfully
 * Precondition: Server is running and database is accessible
 * Action: Endpoint sends a single Wi-Fi scan record (MAC, RSSI, timestamp)
 * Expected Result: Data is written to database and can be retrieved with all fields intact
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-216: Single scan data record is stored successfully", () => {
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
      name: "test-endpoint-wifi-scan",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData();
  });

  test("should store and retrieve single Wi-Fi scan record with all fields intact", async () => {
    // PRECONDITION: Server is running and database is accessible (verified by test setup)

    // ACTION: Endpoint sends a single Wi-Fi scan record
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0], // Just the date portion (YYYY-MM-DD)
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -45,
          localTime: now.toISOString().split("T")[1], // Just the time portion (HH:MM:SS.sssZ)
        },
      ],
    };

    // Send scan data with API key authentication
    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    // EXPECTED RESULT: Data is written to database
    expect(createResponse.body).toHaveProperty("id");
    expect(createResponse.body).toHaveProperty("endpointId", endpoint.id);
    expect(createResponse.body).toHaveProperty("piTimestamp");

    const scanId = createResponse.body.id;

    // Verify the scan can be retrieved with all fields intact
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200)
      .expect("Content-Type", /json/);

    // Verify all fields are intact
    expect(retrieveResponse.body).toHaveProperty("id", scanId);
    expect(retrieveResponse.body).toHaveProperty("endpointId", endpoint.id);
    expect(retrieveResponse.body).toHaveProperty("piTimestamp");

    // Verify timestamp is valid
    const retrievedTimestamp = new Date(retrieveResponse.body.piTimestamp);
    expect(retrievedTimestamp).toBeInstanceOf(Date);
    expect(retrievedTimestamp.getTime()).not.toBeNaN();

    // Verify readings data
    expect(retrieveResponse.body).toHaveProperty("readings");
    expect(Array.isArray(retrieveResponse.body.readings)).toBe(true);
    expect(retrieveResponse.body.readings).toHaveLength(1);

    const reading = retrieveResponse.body.readings[0];
    expect(reading).toHaveProperty("mac", "aa:bb:cc:dd:ee:ff"); // MAC is normalized to lowercase
    expect(reading).toHaveProperty("rssi", -45);
    expect(reading).toHaveProperty("localTime");

    // Verify localTime is valid
    const readingTime = new Date(reading.localTime);
    expect(readingTime).toBeInstanceOf(Date);
    expect(readingTime.getTime()).not.toBeNaN();
  });
});
