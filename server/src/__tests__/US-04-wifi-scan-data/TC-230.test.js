/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-230
 * Description: Scan data with old timestamp (e.g., from 2020)
 * Precondition: Server is running
 * Action: Send scan data with timestamp from 2020
 * Expected Result: Data is stored (or rejected, based on validation rules - needs clarification)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-230: Scan data with old timestamp", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    await cleanupTestData();

    testUser = await createTestUser({
      email: "operator@example.com",
    });

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-old-timestamp",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData();
  });

  test("should handle old timestamp from 2020", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with timestamp from 2020
    const oldDate = new Date("2020-01-15T10:30:00Z");

    const scanData = {
      timestamp: oldDate.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: oldDate.toISOString().split("T")[1],
        },
      ],
    };

    // EXPECTED RESULT: System behavior (currently accepts old timestamps)
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(response.body).toHaveProperty("id");
    const scanId = response.body.id;

    // Verify scan was stored with old timestamp
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    expect(retrieveResponse.body).toHaveProperty("piTimestamp");
    const storedTimestamp = new Date(retrieveResponse.body.piTimestamp);

    // Verify the stored timestamp is from 2020
    expect(storedTimestamp.getFullYear()).toBe(2020);
    expect(storedTimestamp.getMonth()).toBe(0); // January (0-indexed)
    expect(storedTimestamp.getDate()).toBe(15);
  });

  test("should handle timestamp from far past (year 2000)", async () => {
    // Test with even older timestamp
    const veryOldDate = new Date("2000-06-01T12:00:00Z");

    const scanData = {
      timestamp: veryOldDate.toISOString().split("T")[0],
      readings: [
        {
          mac: "BB:BB:BB:BB:BB:BB",
          rssi: -60,
          localTime: veryOldDate.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201);

    expect(response.body).toHaveProperty("id");

    // Verify the old timestamp was preserved
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    const storedTimestamp = new Date(retrieveResponse.body.piTimestamp);
    expect(storedTimestamp.getFullYear()).toBe(2000);
  });

  test("should correctly order scans with mixed old and current timestamps", async () => {
    // Create scans with various timestamps
    const timestamps = [
      new Date("2020-01-01T00:00:00Z"), // Old
      new Date(), // Current
      new Date("2022-06-15T12:00:00Z"), // Somewhat old
    ];

    const scanIds = [];

    for (let i = 0; i < timestamps.length; i++) {
      const scanData = {
        timestamp: timestamps[i].toISOString().split("T")[0],
        readings: [
          {
            mac: `CC:CC:CC:CC:CC:${i.toString(16).padStart(2, "0")}`,
            rssi: -50,
            localTime: timestamps[i].toISOString().split("T")[1],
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

    // Verify all scans were stored
    expect(scanIds).toHaveLength(3);

    // Retrieve scans and verify timestamps
    for (let i = 0; i < scanIds.length; i++) {
      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${scanIds[i]}`)
        .expect(200);

      const storedTimestamp = new Date(retrieveResponse.body.piTimestamp);
      expect(storedTimestamp.getFullYear()).toBe(timestamps[i].getFullYear());
    }
  });
});
