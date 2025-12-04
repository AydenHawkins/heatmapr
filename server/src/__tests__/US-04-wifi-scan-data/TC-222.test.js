/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-222
 * Description: RSSI value is stored accurately
 * Precondition: Server is running
 * Action: Send scan data with various RSSI values (negative integers, e.g., -30, -70, -90)
 * Expected Result: RSSI values are stored as correct integers
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-222: RSSI value is stored accurately", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-rssi",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should store various RSSI values as accurate integers", async () => {
    // ACTION: Send scan data with various RSSI values
    // Test typical Wi-Fi RSSI range from strong (-20) to very weak (-100)
    const rssiValues = [
      -20, // Excellent signal
      -30, // Very good signal
      -40, // Good signal
      -50, // Average signal
      -60, // Fair signal
      -70, // Weak signal
      -80, // Very weak signal
      -90, // Extremely weak signal
      -100, // Minimum usable signal
    ];

    const now = new Date();

    for (const rssi of rssiValues) {
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:EE:${Math.abs(rssi).toString(16).padStart(2, "0").toUpperCase()}`,
            rssi: rssi,
            localTime: now.toISOString().split("T")[1],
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

      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      // EXPECTED RESULT: RSSI value is stored as correct integer
      const storedRssi = retrieveResponse.body.readings[0].rssi;

      expect(storedRssi).toBe(rssi);
      expect(typeof storedRssi).toBe("number");
      expect(Number.isInteger(storedRssi)).toBe(true);
      expect(storedRssi).toBeLessThan(0); // All Wi-Fi RSSI values are negative
    }
  });

  test("should store multiple different RSSI values in same scan", async () => {
    // Test scan with multiple readings having different RSSI values
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "11:11:11:11:11:11",
          rssi: -25, // Strong signal from nearby AP
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "22:22:22:22:22:22",
          rssi: -55, // Medium signal
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "33:33:33:33:33:33",
          rssi: -85, // Weak signal from distant AP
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

    const readings = retrieveResponse.body.readings;

    // Verify all RSSI values are stored correctly
    expect(readings[0].rssi).toBe(-25);
    expect(readings[1].rssi).toBe(-55);
    expect(readings[2].rssi).toBe(-85);

    // Verify all are integers
    readings.forEach((reading) => {
      expect(typeof reading.rssi).toBe("number");
      expect(Number.isInteger(reading.rssi)).toBe(true);
    });
  });

  test("should maintain RSSI precision without rounding", async () => {
    // Test edge case RSSI values to ensure no rounding occurs
    const edgeCaseValues = [
      -1, // Theoretically impossible but test edge case
      -19, // Just below -20
      -21, // Just above -20
      -99, // Just above minimum
      -100, // Typical minimum
    ];

    const now = new Date();

    for (const rssi of edgeCaseValues) {
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `BB:BB:BB:BB:BB:${Math.abs(rssi).toString(16).padStart(2, "0").toUpperCase()}`,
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

      const storedRssi = retrieveResponse.body.readings[0].rssi;

      // Verify exact value match (no rounding)
      expect(storedRssi).toBe(rssi);
      expect(storedRssi).toStrictEqual(rssi);
    }
  });

  test("should preserve RSSI value across multiple retrievals", async () => {
    // Verify RSSI value remains consistent across multiple retrievals
    const now = new Date();
    const testRssi = -67;

    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "CC:CC:CC:CC:CC:CC",
          rssi: testRssi,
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

    // Retrieve the same scan multiple times
    for (let i = 0; i < 3; i++) {
      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      const storedRssi = retrieveResponse.body.readings[0].rssi;

      expect(storedRssi).toBe(testRssi);
      expect(Number.isInteger(storedRssi)).toBe(true);
    }
  });

  test("should handle RSSI values in typical Wi-Fi operational range", async () => {
    // Test the most common Wi-Fi RSSI range (-30 to -80)
    const commonRange = [-30, -40, -50, -60, -70, -80];

    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: commonRange.map((rssi, index) => ({
        mac: `DD:DD:DD:DD:DD:${index.toString(16).padStart(2, "0")}`,
        rssi: rssi,
        localTime: now.toISOString().split("T")[1],
      })),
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

    const readings = retrieveResponse.body.readings;

    // Verify all RSSI values in the common range are stored correctly
    expect(readings).toHaveLength(commonRange.length);

    readings.forEach((reading, index) => {
      expect(reading.rssi).toBe(commonRange[index]);
      expect(Number.isInteger(reading.rssi)).toBe(true);
      expect(reading.rssi).toBeGreaterThanOrEqual(-100);
      expect(reading.rssi).toBeLessThanOrEqual(0);
    });
  });

  test("should correctly order multiple scans by RSSI value", async () => {
    // Create multiple scans and verify RSSI values can be used for comparison
    const now = new Date();
    const rssiValues = [-45, -65, -35, -85, -55]; // Unordered
    const scanIds = [];

    for (const rssi of rssiValues) {
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: "EE:EE:EE:EE:EE:EE",
            rssi: rssi,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const response = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      scanIds.push({ id: response.body.id, expectedRssi: rssi });
    }

    // Retrieve all scans and verify RSSI values
    const retrievedScans = [];
    for (const { id, expectedRssi } of scanIds) {
      const response = await makeRequest().get(`/api/scans/${id}`).expect(200);

      retrievedScans.push({
        rssi: response.body.readings[0].rssi,
        expectedRssi: expectedRssi,
      });
    }

    // Verify all RSSI values match expected
    retrievedScans.forEach((scan) => {
      expect(scan.rssi).toBe(scan.expectedRssi);
    });

    // Verify scans can be sorted by RSSI (strongest to weakest)
    const sortedByRssi = retrievedScans
      .map((s) => s.rssi)
      .sort((a, b) => b - a); // Descending (least negative = strongest)

    expect(sortedByRssi).toEqual([-35, -45, -55, -65, -85]);
  });
});
