/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-225
 * Description: Large batch of scan data is stored without loss
 * Precondition: Server is running
 * Action: Single endpoint sends large batch (e.g., 100 records) in quick succession
 * Expected Result: All 100 records are stored in database; count verification shows no loss
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-225: Large batch of scan data is stored without loss", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-batch",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should store 100 scan records without loss", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Single endpoint sends large batch (100 records) in quick succession
    const batchSize = 100;
    const scanIds = [];
    const startTime = Date.now();

    for (let i = 0; i < batchSize; i++) {
      const now = new Date(Date.now() + i * 100); // Each scan 100ms apart
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:${Math.floor(i / 256)
              .toString(16)
              .padStart(2, "0")}:${(i % 256).toString(16).padStart(2, "0")}`,
            rssi: -30 - (i % 70), // RSSI from -30 to -100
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
      scanIds.push(response.body.id);
    }

    const endTime = Date.now();
    const totalTime = endTime - startTime;

    // EXPECTED RESULT: All 100 records are stored in database
    expect(scanIds).toHaveLength(batchSize);

    // Verify all IDs are unique (no duplicates or overwrites)
    expect(new Set(scanIds).size).toBe(batchSize);

    // Count verification shows no loss
    const recentScansResponse = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}?limit=${batchSize}`)
      .expect(200)
      .expect("Content-Type", /json/);

    expect(Array.isArray(recentScansResponse.body)).toBe(true);
    expect(recentScansResponse.body).toHaveLength(batchSize);

    // Verify all scans belong to the correct endpoint
    recentScansResponse.body.forEach((scan) => {
      expect(scan).toHaveProperty("endpointId", endpoint.id);
      expect(scanIds).toContain(scan.id);
    });

    console.log(`Successfully stored ${batchSize} scans in ${totalTime}ms`);
    console.log(
      `Average time per scan: ${(totalTime / batchSize).toFixed(2)}ms`,
    );
  });

  test("should handle 50 scans with multiple readings each", async () => {
    // Test batch processing with multiple readings per scan
    const scanCount = 50;
    const readingsPerScan = 5;
    const scanIds = [];

    for (let i = 0; i < scanCount; i++) {
      const now = new Date();
      const readings = [];

      for (let j = 0; j < readingsPerScan; j++) {
        readings.push({
          mac: `AA:BB:CC:${i.toString(16).padStart(2, "0")}:${j.toString(16).padStart(2, "0")}:FF`,
          rssi: -40 - j * 10,
          localTime: now.toISOString().split("T")[1],
        });
      }

      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: readings,
      };

      const response = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      scanIds.push(response.body.id);
    }

    // Verify all scans were stored
    expect(scanIds).toHaveLength(scanCount);
    expect(new Set(scanIds).size).toBe(scanCount);

    // Verify total number of readings (50 scans × 5 readings = 250 readings)
    let totalReadings = 0;
    for (const scanId of scanIds) {
      const response = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      expect(response.body.readings).toHaveLength(readingsPerScan);
      totalReadings += response.body.readings.length;
    }

    expect(totalReadings).toBe(scanCount * readingsPerScan);
  });

  test("should maintain data integrity across large batch", async () => {
    // Verify that data integrity is maintained for all records in batch
    const batchSize = 100;
    const testData = [];

    // Create batch with specific test data
    for (let i = 0; i < batchSize; i++) {
      const now = new Date();
      const mac = `BB:BB:BB:BB:${Math.floor(i / 256)
        .toString(16)
        .padStart(2, "0")}:${(i % 256).toString(16).padStart(2, "0")}`;
      const rssi = -50 - i;

      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: mac,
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

      testData.push({
        id: response.body.id,
        mac: mac.toLowerCase(), // Stored as lowercase
        rssi: rssi,
      });
    }

    // Verify data integrity for random sample (10 scans)
    const sampleSize = 10;
    const sampleIndices = Array.from({ length: sampleSize }, () =>
      Math.floor(Math.random() * batchSize),
    );

    for (const index of sampleIndices) {
      const expected = testData[index];
      const response = await makeRequest()
        .get(`/api/scans/${expected.id}`)
        .expect(200);

      expect(response.body.readings[0].mac).toBe(expected.mac);
      expect(response.body.readings[0].rssi).toBe(expected.rssi);
      expect(response.body.endpointId).toBe(endpoint.id);
    }
  });

  test("should handle rapid successive submissions without errors", async () => {
    // Test that rapid submissions don't cause race conditions or errors
    const rapidBatchSize = 20;
    const promises = [];

    // Submit all scans concurrently (not sequentially)
    for (let i = 0; i < rapidBatchSize; i++) {
      const now = new Date();
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `CC:CC:CC:CC:CC:${i.toString(16).padStart(2, "0")}`,
            rssi: -50,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const promise = makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      promises.push(promise);
    }

    // Wait for all to complete
    const results = await Promise.all(promises);

    // Verify all submissions succeeded
    expect(results).toHaveLength(rapidBatchSize);

    const scanIds = results.map((r) => r.body.id);
    expect(new Set(scanIds).size).toBe(rapidBatchSize); // All unique

    // Verify all scans are retrievable
    const endpointScans = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}?limit=${rapidBatchSize}`)
      .expect(200);

    expect(endpointScans.body.length).toBeGreaterThanOrEqual(rapidBatchSize);
  });

  test("should track performance metrics for large batch", async () => {
    // Test and log performance metrics
    const batchSize = 100;
    const timings = [];

    for (let i = 0; i < batchSize; i++) {
      const now = new Date();
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `DD:DD:DD:DD:DD:${i.toString(16).padStart(2, "0")}`,
            rssi: -60,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const startTime = Date.now();

      await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      const endTime = Date.now();
      timings.push(endTime - startTime);
    }

    // Calculate performance metrics
    const avgTime = timings.reduce((a, b) => a + b, 0) / timings.length;
    const maxTime = Math.max(...timings);
    const minTime = Math.min(...timings);

    // Verify reasonable performance (all scans should complete in reasonable time)
    expect(avgTime).toBeLessThan(500); // Average should be under 500ms
    expect(maxTime).toBeLessThan(2000); // Max should be under 2 seconds

    console.log(`Performance metrics for ${batchSize} scans:`);
    console.log(`  Average: ${avgTime.toFixed(2)}ms`);
    console.log(`  Min: ${minTime}ms`);
    console.log(`  Max: ${maxTime}ms`);
  });

  test("should verify no data corruption in large batch", async () => {
    // Ensure no records are corrupted or mixed up
    const batchSize = 50;
    const expectedData = new Map();

    // Create predictable data pattern
    for (let i = 0; i < batchSize; i++) {
      const now = new Date();
      const mac = `EE:EE:EE:EE:EE:${i.toString(16).padStart(2, "0")}`;
      const rssi = -(30 + i);

      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: mac,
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

      expectedData.set(response.body.id, {
        mac: mac.toLowerCase(),
        rssi: rssi,
      });
    }

    // Verify every single record
    for (const [scanId, expected] of expectedData.entries()) {
      const response = await makeRequest()
        .get(`/api/scans/${scanId}`)
        .expect(200);

      const actual = response.body.readings[0];

      // Verify exact match
      expect(actual.mac).toBe(expected.mac);
      expect(actual.rssi).toBe(expected.rssi);
    }

    // All data matched - no corruption detected
    expect(expectedData.size).toBe(batchSize);
  });
});
