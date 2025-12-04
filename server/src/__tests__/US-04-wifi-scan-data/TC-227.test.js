/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-227
 * Description: Sustained data flow over time
 * Precondition: Server is running
 * Action: Endpoints continuously send scan data over extended period (e.g., 5 minutes)
 * Expected Result: All records are stored; no data loss over time; database remains responsive
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-227: Sustained data flow over time", () => {
  let testUser;
  let endpoint;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user and endpoint with API key
    testUser = await createTestUser({});

    endpoint = await createTestEndpoint(testUser.id, {
      name: "test-endpoint-sustained",
      isActive: true,
    });
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should handle continuous data flow for 1 minute without data loss", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Continuously send scan data over extended period (1 minute)
    const duration = 60000; // 1 minute in milliseconds
    const intervalMs = 500; // Send scan every 500ms
    const expectedScans = Math.floor(duration / intervalMs);

    const scanIds = [];
    const startTime = Date.now();
    let currentTime = startTime;

    while (currentTime - startTime < duration) {
      const now = new Date();
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `AA:BB:CC:DD:${Math.floor(scanIds.length / 256)
              .toString(16)
              .padStart(
                2,
                "0",
              )}:${(scanIds.length % 256).toString(16).padStart(2, "0")}`,
            rssi: -50 - (scanIds.length % 50),
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const response = await makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201);

      scanIds.push(response.body.id);

      // Wait for interval
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
      currentTime = Date.now();
    }

    const endTime = Date.now();
    const actualDuration = endTime - startTime;
    const actualScans = scanIds.length;

    // EXPECTED RESULT: All records are stored without data loss
    // Allow for timing variance - should get at least 90% of expected scans
    expect(actualScans).toBeGreaterThanOrEqual(Math.floor(expectedScans * 0.9));
    expect(new Set(scanIds).size).toBe(actualScans); // All unique

    // Verify all scans are retrievable (limit capped at 100 per API restriction)
    const retrieveLimit = Math.min(actualScans, 100);
    const retrievedScans = await makeRequest()
      .get(`/api/scans/endpoint/${endpoint.id}?limit=${retrieveLimit}`)
      .expect(200);

    // Should retrieve at least the limit amount (or all scans if less than limit)
    expect(retrievedScans.body.length).toBeGreaterThanOrEqual(
      Math.min(actualScans, retrieveLimit),
    );

    console.log(`Sustained flow test results:`);
    console.log(`  Duration: ${actualDuration}ms (expected: ${duration}ms)`);
    console.log(`  Scans sent: ${scanIds.length}`);
    console.log(
      `  Average rate: ${((scanIds.length / actualDuration) * 1000).toFixed(2)} scans/second`,
    );
  }, 90000); // Extend Jest timeout to 90 seconds

  test("should maintain performance consistency over sustained period", async () => {
    // Test that response times don't degrade over sustained operation
    const totalScans = 100;
    const responseTimes = [];

    for (let i = 0; i < totalScans; i++) {
      const now = new Date();
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `BB:BB:BB:BB:${Math.floor(i / 256)
              .toString(16)
              .padStart(2, "0")}:${(i % 256).toString(16).padStart(2, "0")}`,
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
      responseTimes.push(endTime - startTime);
    }

    // Calculate performance metrics for different segments
    const segmentSize = 25;
    const segments = [];

    for (let i = 0; i < 4; i++) {
      const segment = responseTimes.slice(
        i * segmentSize,
        (i + 1) * segmentSize,
      );
      const avgTime = segment.reduce((a, b) => a + b, 0) / segment.length;
      segments.push(avgTime);
    }

    // EXPECTED RESULT: Performance remains consistent (no significant degradation)
    const firstQuarter = segments[0];
    const lastQuarter = segments[3];

    // Last quarter shouldn't be more than 50% slower than first quarter
    expect(lastQuarter).toBeLessThan(firstQuarter * 1.5);

    console.log(`Performance consistency over ${totalScans} scans:`);
    segments.forEach((avg, i) => {
      console.log(`  Quarter ${i + 1}: ${avg.toFixed(2)}ms average`);
    });
  });

  test("should handle sustained flow with varying data patterns", async () => {
    // Test sustained operation with varying scan data patterns
    const totalScans = 200;
    const scanIds = [];
    const patterns = [1, 3, 5, 10]; // Varying number of readings per scan

    for (let i = 0; i < totalScans; i++) {
      const now = new Date();
      const readingCount = patterns[i % patterns.length];
      const readings = [];

      for (let j = 0; j < readingCount; j++) {
        readings.push({
          mac: `CC:CC:${i.toString(16).padStart(2, "0")}:DD:${j.toString(16).padStart(2, "0")}:FF`,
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

    // Verify all scans stored
    expect(scanIds).toHaveLength(totalScans);
    expect(new Set(scanIds).size).toBe(totalScans);

    // Verify data integrity for sample
    const sampleIndices = [0, 50, 100, 150, 199];
    for (const index of sampleIndices) {
      const expectedReadings = patterns[index % patterns.length];
      const scan = await makeRequest()
        .get(`/api/scans/${scanIds[index]}`)
        .expect(200);

      expect(scan.body.readings).toHaveLength(expectedReadings);
    }
  });

  test("should remain responsive to queries during sustained writes", async () => {
    // Test that database remains responsive to queries while receiving continuous writes
    const writeDuration = 30000; // 30 seconds of sustained writes
    const writeInterval = 200; // Write every 200ms
    const queryInterval = 5000; // Query every 5 seconds

    const scanIds = [];
    const queryTimes = [];
    const startTime = Date.now();

    let lastQueryTime = startTime;
    let currentTime = startTime;

    while (currentTime - startTime < writeDuration) {
      // Continuous writes
      const now = new Date();
      const scanData = {
        timestamp: now.toISOString().split("T")[0],
        readings: [
          {
            mac: `DD:DD:DD:DD:DD:${scanIds.length.toString(16).padStart(2, "0")}`,
            rssi: -55,
            localTime: now.toISOString().split("T")[1],
          },
        ],
      };

      const writePromise = makeRequest()
        .post("/api/scans")
        .set("x-api-key", endpoint.apiKey)
        .send(scanData)
        .expect(201)
        .then((response) => {
          scanIds.push(response.body.id);
        });

      // Periodic queries
      if (currentTime - lastQueryTime >= queryInterval) {
        const queryStart = Date.now();

        const queryPromise = makeRequest()
          .get(`/api/scans/endpoint/${endpoint.id}`)
          .expect(200);

        await queryPromise;

        const queryEnd = Date.now();
        queryTimes.push(queryEnd - queryStart);
        lastQueryTime = currentTime;
      }

      await writePromise;
      await new Promise((resolve) => setTimeout(resolve, writeInterval));
      currentTime = Date.now();
    }

    // EXPECTED RESULT: Database remains responsive
    expect(queryTimes.length).toBeGreaterThan(0);

    // All queries should complete in reasonable time (< 1 second)
    queryTimes.forEach((time) => {
      expect(time).toBeLessThan(1000);
    });

    const avgQueryTime =
      queryTimes.reduce((a, b) => a + b, 0) / queryTimes.length;

    console.log(`Database responsiveness during sustained writes:`);
    console.log(`  Total writes: ${scanIds.length}`);
    console.log(`  Total queries: ${queryTimes.length}`);
    console.log(`  Average query time: ${avgQueryTime.toFixed(2)}ms`);
    console.log(`  Max query time: ${Math.max(...queryTimes)}ms`);
  }, 60000); // Extend timeout to 60 seconds

  test("should handle multiple endpoints with sustained concurrent flow", async () => {
    // Create additional endpoints
    const endpoints = [endpoint];
    for (let i = 0; i < 2; i++) {
      const ep = await createTestEndpoint(testUser.id, {
        name: `sustained-endpoint-${i}`,
        isActive: true,
      });
      endpoints.push(ep);
    }

    // Sustained concurrent flow from multiple endpoints
    const scansPerEndpoint = 50;
    const promises = [];

    for (const ep of endpoints) {
      const endpointPromise = (async () => {
        const scanIds = [];
        for (let i = 0; i < scansPerEndpoint; i++) {
          const now = new Date();
          const scanData = {
            timestamp: now.toISOString().split("T")[0],
            readings: [
              {
                mac: `EE:${ep.id.toString(16).padStart(2, "0")}:CC:DD:EE:${i.toString(16).padStart(2, "0")}`,
                rssi: -50 - i,
                localTime: now.toISOString().split("T")[1],
              },
            ],
          };

          const response = await makeRequest()
            .post("/api/scans")
            .set("x-api-key", ep.apiKey)
            .send(scanData)
            .expect(201);

          scanIds.push(response.body.id);

          // Small delay to simulate sustained flow
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return { endpointId: ep.id, scanIds };
      })();

      promises.push(endpointPromise);
    }

    // Wait for all sustained flows
    const results = await Promise.all(promises);

    // Verify all endpoints completed successfully
    expect(results).toHaveLength(endpoints.length);

    for (const result of results) {
      expect(result.scanIds).toHaveLength(scansPerEndpoint);

      // Verify endpoint scans
      const endpointScans = await makeRequest()
        .get(
          `/api/scans/endpoint/${result.endpointId}?limit=${scansPerEndpoint}`,
        )
        .expect(200);

      expect(endpointScans.body.length).toBeGreaterThanOrEqual(
        scansPerEndpoint,
      );
    }
  }, 45000); // Extend timeout to 45 seconds

  test("should maintain data integrity over sustained operations", async () => {
    // Verify data integrity is maintained throughout sustained operation
    const totalScans = 150;
    const testData = [];

    for (let i = 0; i < totalScans; i++) {
      const now = new Date();
      const mac = `FF:FF:FF:${Math.floor(i / 256)
        .toString(16)
        .padStart(2, "0")}:${(i % 256).toString(16).padStart(2, "0")}:FF`;
      const rssi = -30 - i;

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
        expectedMac: mac.toLowerCase(),
        expectedRssi: rssi,
      });
    }

    // Verify data integrity for random sample throughout the dataset
    const sampleSize = 20;
    const sampleIndices = Array.from({ length: sampleSize }, () =>
      Math.floor(Math.random() * totalScans),
    );

    for (const index of sampleIndices) {
      const expected = testData[index];
      const scan = await makeRequest()
        .get(`/api/scans/${expected.id}`)
        .expect(200);

      expect(scan.body.readings[0].mac).toBe(expected.expectedMac);
      expect(scan.body.readings[0].rssi).toBe(expected.expectedRssi);
    }

    // All integrity checks passed
    console.log(`Data integrity verified over ${totalScans} sustained scans`);
  });
});
