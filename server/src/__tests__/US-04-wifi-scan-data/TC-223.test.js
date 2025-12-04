/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-223
 * Description: Timestamp is stored accurately
 * Precondition: Server is running
 * Action: Send scan data with timestamp
 * Expected Result: Timestamp is stored with correct precision (no loss of milliseconds/microseconds if provided)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-223: Timestamp is stored accurately", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-timestamp",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should store timestamp with millisecond precision", async () => {
    // ACTION: Send scan data with precise timestamp including milliseconds
    const testDate = new Date("2025-01-15T14:30:45.123Z");
    const scanData = {
      timestamp: testDate.toISOString().split("T")[0], // "2025-01-15"
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: testDate.toISOString().split("T")[1], // "14:30:45.123Z"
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

    // EXPECTED RESULT: Timestamp is stored with correct precision
    const storedReading = retrieveResponse.body.readings[0];
    const storedLocalTime = new Date(storedReading.localTime);

    // Verify timestamp components are preserved
    expect(storedLocalTime).toBeInstanceOf(Date);
    expect(storedLocalTime.getTime()).not.toBeNaN();

    // Verify milliseconds are preserved (123ms)
    expect(storedLocalTime.getMilliseconds()).toBe(123);

    // Verify full timestamp accuracy
    const storedPiTimestamp = new Date(retrieveResponse.body.piTimestamp);
    expect(storedPiTimestamp.toISOString().split("T")[0]).toBe("2025-01-15");
  });

  test("should preserve different millisecond values", async () => {
    // Test various millisecond values to ensure no rounding
    const millisecondValues = [0, 1, 100, 250, 500, 750, 999];

    for (const ms of millisecondValues) {
      const testDate = new Date(
        `2025-01-15T14:30:45.${ms.toString().padStart(3, "0")}Z`,
      );
      const scanData = {
        timestamp: testDate.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:EE:${(ms % 256).toString(16).padStart(2, "0")}`,
            rssi: -50,
            localTime: testDate.toISOString().split("T")[1],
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

      const storedLocalTime = new Date(
        retrieveResponse.body.readings[0].localTime,
      );

      // Verify milliseconds are preserved exactly
      expect(storedLocalTime.getMilliseconds()).toBe(ms);
    }
  });

  test("should store multiple readings with different timestamps in same scan", async () => {
    // Test scan with multiple readings at different times (microseconds apart)
    const baseDate = new Date("2025-01-15T14:30:45.000Z");
    const scanData = {
      timestamp: baseDate.toISOString().split("T")[0],
      readings: [
        {
          mac: "11:11:11:11:11:11",
          rssi: -50,
          localTime: new Date(baseDate.getTime() + 0)
            .toISOString()
            .split("T")[1], // .000
        },
        {
          mac: "22:22:22:22:22:22",
          rssi: -50,
          localTime: new Date(baseDate.getTime() + 100)
            .toISOString()
            .split("T")[1], // .100
        },
        {
          mac: "33:33:33:33:33:33",
          rssi: -50,
          localTime: new Date(baseDate.getTime() + 250)
            .toISOString()
            .split("T")[1], // .250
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

    // Verify all timestamps are stored with correct milliseconds
    expect(new Date(readings[0].localTime).getMilliseconds()).toBe(0);
    expect(new Date(readings[1].localTime).getMilliseconds()).toBe(100);
    expect(new Date(readings[2].localTime).getMilliseconds()).toBe(250);
  });

  test("should preserve timestamp across different dates", async () => {
    // Test various dates to ensure date component is preserved
    const testDates = [
      "2025-01-01T00:00:00.000Z", // New Year
      "2025-06-15T12:30:45.123Z", // Mid-year
      "2025-12-31T23:59:59.999Z", // End of year
      "2024-02-29T10:15:30.500Z", // Leap year
    ];

    for (const dateStr of testDates) {
      const testDate = new Date(dateStr);
      const scanData = {
        timestamp: testDate.toISOString().split("T")[0],
        readings: [
          {
            mac: "BB:BB:BB:BB:BB:BB",
            rssi: -50,
            localTime: testDate.toISOString().split("T")[1],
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

      const storedPiTimestamp = new Date(retrieveResponse.body.piTimestamp);
      const storedLocalTime = new Date(
        retrieveResponse.body.readings[0].localTime,
      );

      // Verify date is preserved
      expect(storedPiTimestamp.toISOString().split("T")[0]).toBe(
        testDate.toISOString().split("T")[0],
      );

      // Verify full timestamp precision
      expect(storedLocalTime.getTime()).toBe(testDate.getTime());
    }
  });

  test("should preserve timestamp for scans at different times of day", async () => {
    // Test various times throughout the day
    const times = [
      "00:00:00.000Z", // Midnight
      "06:30:15.123Z", // Early morning
      "12:00:00.500Z", // Noon
      "18:45:30.750Z", // Evening
      "23:59:59.999Z", // End of day
    ];

    const baseDate = "2025-01-15";

    for (const time of times) {
      const testDate = new Date(`${baseDate}T${time}`);
      const scanData = {
        timestamp: testDate.toISOString().split("T")[0],
        readings: [
          {
            mac: "CC:CC:CC:CC:CC:CC",
            rssi: -50,
            localTime: testDate.toISOString().split("T")[1],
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

      const storedLocalTime = new Date(
        retrieveResponse.body.readings[0].localTime,
      );

      // Verify time components are preserved
      expect(storedLocalTime.getUTCHours()).toBe(testDate.getUTCHours());
      expect(storedLocalTime.getUTCMinutes()).toBe(testDate.getUTCMinutes());
      expect(storedLocalTime.getUTCSeconds()).toBe(testDate.getUTCSeconds());
      expect(storedLocalTime.getMilliseconds()).toBe(
        testDate.getMilliseconds(),
      );
    }
  });

  test("should maintain timestamp precision across multiple retrievals", async () => {
    // Verify timestamp doesn't degrade across multiple retrievals
    const testDate = new Date("2025-01-15T14:30:45.678Z");
    const scanData = {
      timestamp: testDate.toISOString().split("T")[0],
      readings: [
        {
          mac: "DD:DD:DD:DD:DD:DD",
          rssi: -50,
          localTime: testDate.toISOString().split("T")[1],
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

      const storedLocalTime = new Date(
        retrieveResponse.body.readings[0].localTime,
      );

      // Verify milliseconds remain consistent (678ms)
      expect(storedLocalTime.getMilliseconds()).toBe(678);
      expect(storedLocalTime.getTime()).toBe(testDate.getTime());
    }
  });

  test("should handle timestamp edge cases correctly", async () => {
    // Test edge cases for timestamp handling
    const edgeCases = [
      {
        desc: "Start of Unix epoch",
        date: new Date("1970-01-01T00:00:00.001Z"),
      },
      {
        desc: "Y2K",
        date: new Date("2000-01-01T00:00:00.000Z"),
      },
      {
        desc: "Current system time",
        date: new Date(),
      },
    ];

    for (const { desc, date } of edgeCases) {
      const scanData = {
        timestamp: date.toISOString().split("T")[0],
        readings: [
          {
            mac: "EE:EE:EE:EE:EE:EE",
            rssi: -50,
            localTime: date.toISOString().split("T")[1],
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

      const storedLocalTime = new Date(
        retrieveResponse.body.readings[0].localTime,
      );

      // Verify timestamp is stored correctly
      expect(storedLocalTime).toBeInstanceOf(Date);
      expect(storedLocalTime.getTime()).not.toBeNaN();

      // For cases where we know the exact time, verify precision
      if (desc !== "Current system time") {
        expect(storedLocalTime.getTime()).toBe(date.getTime());
      }
    }
  });
});
