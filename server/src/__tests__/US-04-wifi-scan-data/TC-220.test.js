/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-220
 * Description: All required fields are stored correctly
 * Precondition: Server is running
 * Action: Send scan data with MAC address, RSSI value, and timestamp
 * Expected Result: All three fields are stored accurately in database with correct data types
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-220: All required fields are stored correctly", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-fields",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should store MAC address, RSSI, and timestamp with correct data types", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with MAC address, RSSI value, and timestamp
    const testDate = new Date("2025-01-15T14:30:00.000Z");
    const scanData = {
      timestamp: testDate.toISOString().split("T")[0], // "2025-01-15"
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -45,
          localTime: testDate.toISOString().split("T")[1], // "14:30:00.000Z"
        },
      ],
    };

    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    const scanId = createResponse.body.id;

    // Retrieve the scan to verify storage
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200)
      .expect("Content-Type", /json/);

    const storedScan = retrieveResponse.body;
    const storedReading = storedScan.readings[0];

    // EXPECTED RESULT: All three fields are stored accurately with correct data types

    // 1. MAC Address - should be string, normalized to lowercase
    expect(storedReading).toHaveProperty("mac");
    expect(typeof storedReading.mac).toBe("string");
    expect(storedReading.mac).toBe("aa:bb:cc:dd:ee:ff"); // Normalized to lowercase

    // 2. RSSI - should be number (integer)
    expect(storedReading).toHaveProperty("rssi");
    expect(typeof storedReading.rssi).toBe("number");
    expect(Number.isInteger(storedReading.rssi)).toBe(true);
    expect(storedReading.rssi).toBe(-45);

    // 3. Timestamp - should be valid date string
    expect(storedReading).toHaveProperty("localTime");
    expect(typeof storedReading.localTime).toBe("string");

    // Verify timestamp can be parsed as Date
    const parsedLocalTime = new Date(storedReading.localTime);
    expect(parsedLocalTime).toBeInstanceOf(Date);
    expect(parsedLocalTime.getTime()).not.toBeNaN();

    // 4. Verify piTimestamp (scan-level timestamp)
    expect(storedScan).toHaveProperty("piTimestamp");
    expect(typeof storedScan.piTimestamp).toBe("string");

    const parsedPiTimestamp = new Date(storedScan.piTimestamp);
    expect(parsedPiTimestamp).toBeInstanceOf(Date);
    expect(parsedPiTimestamp.getTime()).not.toBeNaN();

    // Verify the timestamp matches the input date
    expect(parsedPiTimestamp.toISOString().split("T")[0]).toBe("2025-01-15");
  });

  test("should store multiple readings with different data types correctly", async () => {
    // Test with multiple readings having different values
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "11:22:33:44:55:66",
          rssi: -30, // Strong signal
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -70, // Weak signal
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "FF:EE:DD:CC:BB:AA",
          rssi: -90, // Very weak signal
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const createResponse = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201);

    const scanId = createResponse.body.id;

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    const storedReadings = retrieveResponse.body.readings;

    // Verify all readings are stored with correct types
    expect(storedReadings).toHaveLength(3);

    // Check first reading
    expect(storedReadings[0].mac).toBe("11:22:33:44:55:66");
    expect(typeof storedReadings[0].mac).toBe("string");
    expect(storedReadings[0].rssi).toBe(-30);
    expect(typeof storedReadings[0].rssi).toBe("number");
    expect(Number.isInteger(storedReadings[0].rssi)).toBe(true);
    expect(new Date(storedReadings[0].localTime)).toBeInstanceOf(Date);

    // Check second reading
    expect(storedReadings[1].mac).toBe("aa:bb:cc:dd:ee:ff");
    expect(typeof storedReadings[1].mac).toBe("string");
    expect(storedReadings[1].rssi).toBe(-70);
    expect(typeof storedReadings[1].rssi).toBe("number");
    expect(Number.isInteger(storedReadings[1].rssi)).toBe(true);
    expect(new Date(storedReadings[1].localTime)).toBeInstanceOf(Date);

    // Check third reading
    expect(storedReadings[2].mac).toBe("ff:ee:dd:cc:bb:aa");
    expect(typeof storedReadings[2].mac).toBe("string");
    expect(storedReadings[2].rssi).toBe(-90);
    expect(typeof storedReadings[2].rssi).toBe("number");
    expect(Number.isInteger(storedReadings[2].rssi)).toBe(true);
    expect(new Date(storedReadings[2].localTime)).toBeInstanceOf(Date);
  });

  test("should preserve RSSI precision (negative integers)", async () => {
    // Test various RSSI values to ensure precision is maintained
    const now = new Date();
    const rssiValues = [-20, -45, -67, -89, -100];

    for (const rssi of rssiValues) {
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:EE:${rssi.toString().slice(-2).padStart(2, "0")}`,
            rssi: rssi,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const createResponse = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      const scanId = createResponse.body.id;

      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      // Verify RSSI is stored exactly as sent
      expect(retrieveResponse.body.readings[0].rssi).toBe(rssi);
      expect(Number.isInteger(retrieveResponse.body.readings[0].rssi)).toBe(
        true,
      );
    }
  });

  test("should preserve MAC address format (normalized to lowercase)", async () => {
    // Test various MAC address formats
    const now = new Date();
    const macAddresses = [
      { input: "AA:BB:CC:DD:EE:FF", expected: "aa:bb:cc:dd:ee:ff" },
      { input: "11:22:33:44:55:66", expected: "11:22:33:44:55:66" },
      { input: "FF:FF:FF:FF:FF:FF", expected: "ff:ff:ff:ff:ff:ff" },
      { input: "aA:bB:cC:dD:eE:fF", expected: "aa:bb:cc:dd:ee:ff" },
    ];

    for (const { input, expected } of macAddresses) {
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: input,
            rssi: -50,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const createResponse = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      const scanId = createResponse.body.id;

      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      // Verify MAC is normalized to lowercase
      expect(retrieveResponse.body.readings[0].mac).toBe(expected);
      expect(typeof retrieveResponse.body.readings[0].mac).toBe("string");
    }
  });
});
