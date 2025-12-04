/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-221
 * Description: MAC address format is preserved
 * Precondition: Server is running
 * Action: Send scan data with MAC address in various valid formats (e.g., "AA:BB:CC:DD:EE:FF", "aa-bb-cc-dd-ee-ff")
 * Expected Result: MAC address is stored and retrievable (format may be normalized but data is correct)
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-221: MAC address format is preserved", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-mac-format",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should accept and normalize uppercase MAC addresses with colons", async () => {
    // ACTION: Send MAC address in uppercase with colon separators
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
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    const scanId = createResponse.body.id;

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${scanId}`)
      .expect(200);

    // EXPECTED RESULT: MAC address is stored and normalized to lowercase
    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should accept lowercase MAC addresses with colons", async () => {
    // ACTION: Send MAC address in lowercase with colon separators
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "aa:bb:cc:dd:ee:ff",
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

    // EXPECTED RESULT: MAC address is stored as-is (already lowercase)
    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should accept mixed-case MAC addresses with colons", async () => {
    // ACTION: Send MAC address in mixed case with colon separators
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "Aa:Bb:Cc:Dd:Ee:Ff",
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

    // EXPECTED RESULT: MAC address is normalized to lowercase
    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should accept MAC addresses with hyphens", async () => {
    // ACTION: Send MAC address with hyphen separators
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA-BB-CC-DD-EE-FF",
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

    // EXPECTED RESULT: MAC address is stored (may be normalized)
    // System may normalize hyphens to colons or keep as-is but lowercase
    const storedMac = retrieveResponse.body.readings[0].mac;
    expect(storedMac).toMatch(
      /^[a-f0-9]{2}[-:][a-f0-9]{2}[-:][a-f0-9]{2}[-:][a-f0-9]{2}[-:][a-f0-9]{2}[-:][a-f0-9]{2}$/,
    );

    // Verify the data is correct (same hex values, just lowercase)
    const normalizedInput = "AA-BB-CC-DD-EE-FF".toLowerCase();
    expect(storedMac).toBe(normalizedInput);
  });

  test("should preserve MAC address data integrity across different formats", async () => {
    // Test that the actual MAC address data is preserved regardless of format
    const now = new Date();

    const testCases = [
      { input: "11:22:33:44:55:66", expected: "11:22:33:44:55:66" },
      { input: "AA:BB:CC:DD:EE:FF", expected: "aa:bb:cc:dd:ee:ff" },
      { input: "FF:EE:DD:CC:BB:AA", expected: "ff:ee:dd:cc:bb:aa" },
      { input: "aA:bB:cC:dD:eE:fF", expected: "aa:bb:cc:dd:ee:ff" },
      { input: "00:11:22:33:44:55", expected: "00:11:22:33:44:55" },
    ];

    for (const { input, expected } of testCases) {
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

      // Verify MAC address data integrity
      expect(retrieveResponse.body.readings[0].mac).toBe(expected);
    }
  });

  test("should handle multiple MAC addresses with different formats in same scan", async () => {
    // Test multiple readings with different MAC formats in one scan
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF", // Uppercase with colons
          rssi: -30,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "11:22:33:44:55:66", // Numeric with colons
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "aA:bB:cC:dD:eE:fF", // Mixed case with colons
          rssi: -70,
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

    // Verify all MAC addresses are stored with correct normalization
    expect(readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
    expect(readings[1].mac).toBe("11:22:33:44:55:66");
    expect(readings[2].mac).toBe("aa:bb:cc:dd:ee:ff");

    // Verify all readings are present
    expect(readings).toHaveLength(3);
  });

  test("should store unique MAC addresses correctly", async () => {
    // Test that different MAC addresses remain distinct
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "00:00:00:00:00:00",
          rssi: -30,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "FF:FF:FF:FF:FF:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "12:34:56:78:9A:BC",
          rssi: -70,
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
    const macs = readings.map((r) => r.mac);

    // Verify all MACs are unique
    expect(new Set(macs).size).toBe(3);

    // Verify specific values
    expect(macs).toContain("00:00:00:00:00:00");
    expect(macs).toContain("ff:ff:ff:ff:ff:ff");
    expect(macs).toContain("12:34:56:78:9a:bc");
  });
});
