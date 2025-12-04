/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-232
 * Description: MAC address variations (uppercase, lowercase, mixed case)
 * Precondition: Server is running
 * Action: Send scan data with MAC addresses in different case formats
 * Expected Result: Data is normalized and stored consistently
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-232: MAC address variations", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-mac-variations",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should handle uppercase MAC address", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with uppercase MAC address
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

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(response.body).toHaveProperty("id");

    // Verify MAC address normalization
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    // System should normalize to lowercase
    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should handle lowercase MAC address", async () => {
    // ACTION: Send scan data with lowercase MAC address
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

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201);

    expect(response.body).toHaveProperty("id");

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should handle mixed case MAC address", async () => {
    // ACTION: Send scan data with mixed case MAC address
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

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201);

    expect(response.body).toHaveProperty("id");

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    // Should be normalized to lowercase
    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should normalize multiple MAC addresses consistently", async () => {
    // Send multiple readings with different case variations
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF", // Uppercase
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "11:22:33:44:55:66", // Lowercase numbers
          rssi: -60,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "aA:bB:cC:dD:eE:fF", // Mixed case
          rssi: -70,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201);

    expect(response.body).toHaveProperty("id");

    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    // All should be normalized to lowercase
    expect(retrieveResponse.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
    expect(retrieveResponse.body.readings[1].mac).toBe("11:22:33:44:55:66");
    expect(retrieveResponse.body.readings[2].mac).toBe("aa:bb:cc:dd:ee:ff");
  });

  test("should treat same MAC in different cases as identical", async () => {
    // Send two scans with same MAC but different cases
    const now = new Date();

    const scanData1 = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -50,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const scanData2 = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "aa:bb:cc:dd:ee:ff",
          rssi: -60,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    const response1 = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData1)
      .expect(201);

    const response2 = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData2)
      .expect(201);

    // Both scans should be stored
    expect(response1.body.id).toBeDefined();
    expect(response2.body.id).toBeDefined();

    // Retrieve both and verify normalization
    const retrieve1 = await makeRequest()
      .get(`/api/scans/${response1.body.id}`)
      .expect(200);

    const retrieve2 = await makeRequest()
      .get(`/api/scans/${response2.body.id}`)
      .expect(200);

    // Both should have same normalized MAC
    expect(retrieve1.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
    expect(retrieve2.body.readings[0].mac).toBe("aa:bb:cc:dd:ee:ff");
    expect(retrieve1.body.readings[0].mac).toBe(retrieve2.body.readings[0].mac);
  });

  test("should handle MAC address with hex letters in different cases", async () => {
    // Test with various hex letter combinations
    const now = new Date();
    const testCases = [
      { input: "AB:CD:EF:01:23:45", expected: "ab:cd:ef:01:23:45" },
      { input: "ab:cd:ef:01:23:45", expected: "ab:cd:ef:01:23:45" },
      { input: "Ab:Cd:Ef:01:23:45", expected: "ab:cd:ef:01:23:45" },
      { input: "DE:AD:BE:EF:CA:FE", expected: "de:ad:be:ef:ca:fe" },
    ];

    for (const testCase of testCases) {
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: testCase.input,
            rssi: -50,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const response = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      const retrieveResponse = await makeRequest()
        .get(`/api/scans/${response.body.id}`)
        .expect(200);

      expect(retrieveResponse.body.readings[0].mac).toBe(testCase.expected);
    }
  });
});
