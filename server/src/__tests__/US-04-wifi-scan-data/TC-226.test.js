/**
 * Black Box Test Suite for User Story #4
 * As a system operator, I want to receive Wi-Fi scan data (MAC, RSSI, timestamp)
 * from multiple endpoints in real time so that it is available for queries and
 * analysis later.
 *
 * Test Case: TC-226
 * Description: Concurrent scan data from multiple endpoints
 * Precondition: Server is running
 * Action: Multiple endpoints simultaneously send scan data
 * Expected Result: All records from all endpoints are stored without loss or corruption
 */

const { makeRequest } = require("../helpers/testHelpers");
const {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
} = require("../helpers/dbHelpers");

describe("TC-226: Concurrent scan data from multiple endpoints", () => {
  let testUser;
  let endpoints;

  // Setup: Create test data before each test
  beforeEach(async () => {
    // Create a test user
    testUser = await createTestUser({});

    // Create multiple test endpoints
    endpoints = [];
    for (let i = 0; i < 5; i++) {
      const endpoint = await createTestEndpoint(testUser.id, {
        name: `concurrent-endpoint-${i}`,
        isActive: true,
      });
      endpoints.push(endpoint);
    }
  });

  // Teardown: Clean up test data after each test
  afterEach(async () => {
    await cleanupTestData({ userIds: [testUser.id] });
  });

  test("should handle concurrent submissions from 5 endpoints", async () => {
    // PRECONDITION: Server is running (verified by test setup)

    // ACTION: Multiple endpoints simultaneously send scan data
    const scansPerEndpoint = 10;
    const promises = [];

    for (const endpoint of endpoints) {
      for (let i = 0; i < scansPerEndpoint; i++) {
        const now = new Date();
        const scanData = {
          timestamp: now.toISOString().split("T")[0],
          readings: [
            {
              mac: `${(endpoint.id % 256).toString(16).padStart(2, "0")}:BB:CC:DD:EE:${i.toString(16).padStart(2, "0")}`,
              rssi: -50 - i,
              localTime: now.toISOString().split("T")[1],
            },
          ],
        };

        // Submit all scans concurrently (don't await yet)
        const promise = makeRequest()
          .post("/api/scans")
          .set("x-api-key", endpoint.apiKey)
          .send(scanData)
          .expect(201);

        promises.push({ promise, endpointId: endpoint.id });
      }
    }

    // Wait for all submissions to complete
    const results = await Promise.all(promises.map((p) => p.promise));

    // EXPECTED RESULT: All records from all endpoints are stored without loss
    const totalExpected = endpoints.length * scansPerEndpoint;
    expect(results).toHaveLength(totalExpected);

    // Verify all submissions succeeded
    const allScanIds = results.map((r) => r.body.id);
    expect(allScanIds).toHaveLength(totalExpected);
    expect(new Set(allScanIds).size).toBe(totalExpected); // All unique

    // Verify each endpoint has correct number of scans
    for (const endpoint of endpoints) {
      const endpointScans = await makeRequest()
        .get(`/api/scans/endpoint/${endpoint.id}?limit=${scansPerEndpoint}`)
        .expect(200);

      expect(endpointScans.body).toHaveLength(scansPerEndpoint);

      // All scans should belong to this endpoint
      endpointScans.body.forEach((scan) => {
        expect(scan.endpointId).toBe(endpoint.id);
      });
    }
  });

  test("should prevent data corruption during concurrent writes", async () => {
    // Test that endpoint attribution remains correct under concurrent load
    const scansPerEndpoint = 20;
    const endpointData = new Map();

    // Prepare test data with unique patterns per endpoint
    const promises = [];

    for (const endpoint of endpoints) {
      const scanIds = [];

      for (let i = 0; i < scansPerEndpoint; i++) {
        const now = new Date();
        const mac = `${(endpoint.id % 256).toString(16).padStart(2, "0")}:${(endpoint.id % 256).toString(16).padStart(2, "0")}:${(endpoint.id % 256).toString(16).padStart(2, "0")}:DD:EE:${i.toString(16).padStart(2, "0")}`;
        const rssi = -40 - endpoint.id - i;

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

        const promise = makeRequest()
          .post("/api/scans")
          .set("x-api-key", endpoint.apiKey)
          .send(scanData)
          .expect(201)
          .then((response) => {
            return {
              scanId: response.body.id,
              endpointId: endpoint.id,
              expectedMac: mac.toLowerCase(),
              expectedRssi: rssi,
            };
          });

        promises.push(promise);
      }
    }

    // Wait for all concurrent submissions
    const results = await Promise.all(promises);

    // Verify data integrity - no corruption or mixing
    for (const result of results) {
      const scan = await makeRequest()
        .get(`/api/scans/${result.scanId}`)
        .expect(200);

      // Verify correct endpoint attribution
      expect(scan.body.endpointId).toBe(result.endpointId);

      // Verify data wasn't corrupted
      expect(scan.body.readings[0].mac).toBe(result.expectedMac);
      expect(scan.body.readings[0].rssi).toBe(result.expectedRssi);
    }
  });

  test("should handle mixed load patterns from multiple endpoints", async () => {
    // Test with different endpoints sending different amounts of data
    const loadPatterns = [5, 10, 15, 20, 25]; // Different loads per endpoint
    const promises = [];
    const expectedCounts = new Map();

    for (let i = 0; i < endpoints.length; i++) {
      const endpoint = endpoints[i];
      const scanCount = loadPatterns[i];
      expectedCounts.set(endpoint.id, scanCount);

      for (let j = 0; j < scanCount; j++) {
        const now = new Date();
        const scanData = {
          timestamp: now.toISOString().split("T")[0],
          readings: [
            {
              mac: `AA:BB:${i.toString(16).padStart(2, "0")}:DD:${j.toString(16).padStart(2, "0")}:FF`,
              rssi: -50,
              localTime: now.toISOString().split("T")[1],
            },
          ],
        };

        promises.push(
          makeRequest()
            .post("/api/scans")
            .set("x-api-key", endpoint.apiKey)
            .send(scanData)
            .expect(201)
            .then((response) => ({
              endpointId: endpoint.id,
              scanId: response.body.id,
            })),
        );
      }
    }

    // All concurrent
    const results = await Promise.all(promises);

    // Verify total count
    const totalExpected = loadPatterns.reduce((a, b) => a + b, 0);
    expect(results).toHaveLength(totalExpected);

    // Verify each endpoint received correct count
    const actualCounts = new Map();
    for (const result of results) {
      const count = actualCounts.get(result.endpointId) || 0;
      actualCounts.set(result.endpointId, count + 1);
    }

    for (const [endpointId, expectedCount] of expectedCounts.entries()) {
      expect(actualCounts.get(endpointId)).toBe(expectedCount);
    }
  });

  test("should maintain real-time performance under concurrent load", async () => {
    // Verify system maintains real-time performance with concurrent endpoints
    const scansPerEndpoint = 10;
    const startTime = Date.now();
    const promises = [];

    for (const endpoint of endpoints) {
      for (let i = 0; i < scansPerEndpoint; i++) {
        const now = new Date();
        const scanData = {
          timestamp: now.toISOString().split("T")[0],
          readings: [
            {
              mac: `CC:CC:CC:CC:${i.toString(16).padStart(2, "0")}:${(endpoint.id % 256).toString(16).padStart(2, "0")}`,
              rssi: -60,
              localTime: now.toISOString().split("T")[1],
            },
          ],
        };

        promises.push(
          makeRequest()
            .post("/api/scans")
            .set("x-api-key", endpoint.apiKey)
            .send(scanData)
            .expect(201),
        );
      }
    }

    await Promise.all(promises);
    const endTime = Date.now();
    const totalTime = endTime - startTime;

    const totalScans = endpoints.length * scansPerEndpoint;

    // Verify real-time performance (< 2 seconds for all concurrent submissions)
    expect(totalTime).toBeLessThan(2000);

    console.log(
      `Concurrent performance: ${totalScans} scans from ${endpoints.length} endpoints in ${totalTime}ms`,
    );
    console.log(
      `Average throughput: ${((totalScans / totalTime) * 1000).toFixed(2)} scans/second`,
    );
  });

  test("should handle concurrent submissions with multiple readings per scan", async () => {
    // Test concurrent endpoints sending scans with multiple readings
    const scansPerEndpoint = 5;
    const readingsPerScan = 10;
    const promises = [];

    for (const endpoint of endpoints) {
      for (let i = 0; i < scansPerEndpoint; i++) {
        const now = new Date();
        const readings = [];

        for (let j = 0; j < readingsPerScan; j++) {
          readings.push({
            mac: `DD:${(endpoint.id % 256).toString(16).padStart(2, "0")}:CC:${i.toString(16).padStart(2, "0")}:${j.toString(16).padStart(2, "0")}:FF`,
            rssi: -40 - j * 5,
            localTime: now.toISOString().split("T")[1],
          });
        }

        const scanData = {
          timestamp: now.toISOString().split("T")[0],
          readings: readings,
        };

        promises.push(
          makeRequest()
            .post("/api/scans")
            .set("x-api-key", endpoint.apiKey)
            .send(scanData)
            .expect(201)
            .then((response) => ({
              scanId: response.body.id,
              endpointId: endpoint.id,
            })),
        );
      }
    }

    const results = await Promise.all(promises);

    // Verify all scans stored
    expect(results).toHaveLength(endpoints.length * scansPerEndpoint);

    // Verify reading counts
    let totalReadings = 0;
    for (const result of results) {
      const scan = await makeRequest()
        .get(`/api/scans/${result.scanId}`)
        .expect(200);

      expect(scan.body.readings).toHaveLength(readingsPerScan);
      expect(scan.body.endpointId).toBe(result.endpointId);
      totalReadings += scan.body.readings.length;
    }

    expect(totalReadings).toBe(
      endpoints.length * scansPerEndpoint * readingsPerScan,
    );
  });

  test("should isolate endpoint data correctly under concurrent load", async () => {
    // Verify that data from different endpoints doesn't get mixed
    const scansPerEndpoint = 15;
    const promises = [];

    // Each endpoint uses unique RSSI range
    for (let epIndex = 0; epIndex < endpoints.length; epIndex++) {
      const endpoint = endpoints[epIndex];
      const rssiBase = -30 - epIndex * 10; // -30, -40, -50, -60, -70

      for (let i = 0; i < scansPerEndpoint; i++) {
        const now = new Date();
        const scanData = {
          timestamp: now.toISOString().split("T")[0],
          readings: [
            {
              mac: `EE:${(epIndex % 256).toString(16).padStart(2, "0")}:CC:DD:EE:${i.toString(16).padStart(2, "0")}`,
              rssi: rssiBase - i,
              localTime: now.toISOString().split("T")[1],
            },
          ],
        };

        promises.push(
          makeRequest()
            .post("/api/scans")
            .set("x-api-key", endpoint.apiKey)
            .send(scanData)
            .expect(201),
        );
      }
    }

    await Promise.all(promises);

    // Verify isolation: each endpoint should only have scans in its RSSI range
    for (let epIndex = 0; epIndex < endpoints.length; epIndex++) {
      const endpoint = endpoints[epIndex];
      const expectedRssiBase = -30 - epIndex * 10;

      const endpointScans = await makeRequest()
        .get(`/api/scans/endpoint/${endpoint.id}?limit=${scansPerEndpoint}`)
        .expect(200);

      expect(endpointScans.body).toHaveLength(scansPerEndpoint);

      // All RSSI values should be in expected range
      endpointScans.body.forEach((scan) => {
        const rssi = scan.readings[0].rssi;
        expect(rssi).toBeGreaterThanOrEqual(
          expectedRssiBase - scansPerEndpoint,
        );
        expect(rssi).toBeLessThanOrEqual(expectedRssiBase);
        expect(scan.endpointId).toBe(endpoint.id);
      });
    }
  });
});
