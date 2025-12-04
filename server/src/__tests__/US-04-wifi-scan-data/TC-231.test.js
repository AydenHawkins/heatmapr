/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-231
 * Description: Extreme RSSI values (e.g., -200 dBm or 0 dBm)
 * Precondition: Server is running
 * Action: Send scan data with RSSI values outside typical range (-200 dBm, 0 dBm)
 * Expected Result: Data is stored or rejected based on validation rules
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-231: Extreme RSSI values", () => {
  let testUser;
  let endpoint;

  beforeEach(async () => {
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-extreme-rssi",
      isActive: true,
    });
  });

  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should handle extremely low RSSI value (-200 dBm)", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Send scan data with extremely low RSSI (-200 dBm)
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "AA:BB:CC:DD:EE:FF",
          rssi: -200,
          localTime: now.toISOString().split("T")[1],
        },
      ],
    };

    // EXPECTED RESULT: System behavior (accept or reject based on validation)
    const response = await makeRequest()
      .post("/api/scans")
      .set("x-api-key", endpoint.apiKey)
      .send(scanData)
      .expect(201)
      .expect("Content-Type", /json/);

    expect(response.body).toHaveProperty("id");

    // Verify the extreme value was stored
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    expect(retrieveResponse.body.readings[0].rssi).toBe(-200);
  });

  test("should handle RSSI value of 0 dBm", async () => {
    // ACTION: Send scan data with RSSI of 0 dBm (unrealistic but possible edge case)
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "BB:BB:BB:BB:BB:BB",
          rssi: 0,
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

    // Verify RSSI of 0 was stored
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    expect(retrieveResponse.body.readings[0].rssi).toBe(0);
  });

  test("should handle positive RSSI value (+50 dBm)", async () => {
    // Positive RSSI is highly unusual but tests boundary validation
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "CC:CC:CC:CC:CC:CC",
          rssi: 50,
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

    expect(retrieveResponse.body.readings[0].rssi).toBe(50);
  });

  test("should handle extremely high RSSI value (+1000 dBm)", async () => {
    // Test with absurdly high value
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "DD:DD:DD:DD:DD:DD",
          rssi: 1000,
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

    expect(retrieveResponse.body.readings[0].rssi).toBe(1000);
  });

  test("should handle extremely low RSSI value (-32768, INT16 min)", async () => {
    // Test with minimum 16-bit signed integer value
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "EE:EE:EE:EE:EE:EE",
          rssi: -32768,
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

    expect(retrieveResponse.body.readings[0].rssi).toBe(-32768);
  });

  test("should handle multiple readings with extreme RSSI values", async () => {
    // Test scan with multiple readings having various extreme values
    const now = new Date();
    const scanData = {
      timestamp: now.toISOString().split("T")[0],
      readings: [
        {
          mac: "11:11:11:11:11:11",
          rssi: -200,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "22:22:22:22:22:22",
          rssi: 0,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "33:33:33:33:33:33",
          rssi: 100,
          localTime: now.toISOString().split("T")[1],
        },
        {
          mac: "44:44:44:44:44:44",
          rssi: -150,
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

    // Verify all extreme values were stored correctly
    const retrieveResponse = await makeRequest()
      .get(`/api/scans/${response.body.id}`)
      .expect(200);

    expect(retrieveResponse.body.readings).toHaveLength(4);
    expect(retrieveResponse.body.readings[0].rssi).toBe(-200);
    expect(retrieveResponse.body.readings[1].rssi).toBe(0);
    expect(retrieveResponse.body.readings[2].rssi).toBe(100);
    expect(retrieveResponse.body.readings[3].rssi).toBe(-150);
  });
});
