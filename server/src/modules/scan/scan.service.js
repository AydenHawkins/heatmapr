const scanRepository = require("./scan.repository");

/**
 * Service for handling scan data processing
 * Manages saving scan data and readings from endpoints
 */
class ScanService {
  /**
   * Process and save scan data from an endpoint
   * @param {number} endpointId - ID of endpoint sending the scan
   * @param {string} piTimestamp - Timestamp from the Pi (date string)
   * @param {Array} readings - Array of reading objects {mac, rssi, localTime}
   * @returns {Promise<Object>} Created scan with readings
   */
  async processScan(endpointId, piTimestamp, readings) {
    // Parse and validate readings
    // Ensure timestamp is treated as UTC by appending 'Z' if not already present
    const parsedReadings = readings.map((reading) => {
      const timeStr = reading.localTime.endsWith("Z")
        ? reading.localTime
        : `${reading.localTime}Z`;
      return {
        mac: String(reading.mac).toLowerCase(),
        rssi: parseInt(reading.rssi),
        localTime: new Date(`${piTimestamp}T${timeStr}`),
      };
    });

    // Create scan with readings in a transaction
    // Use the first reading's time for the piTimestamp to preserve the full datetime
    const firstReadingTime = readings[0].localTime.endsWith("Z")
      ? readings[0].localTime
      : `${readings[0].localTime}Z`;
    const fullTimestamp = `${piTimestamp}T${firstReadingTime}`;

    const scan = await scanRepository.createScan({
      piTimestamp: new Date(fullTimestamp),
      endpoint: {
        connect: { id: endpointId },
      },
      readings: {
        create: parsedReadings,
      },
    });

    // Update endpoint status (lastScan and online status)
    await scanRepository.updateEndpoint(endpointId, {
      lastScan: new Date(),
      lastSeen: new Date(),
      isOnline: true,
    });

    return scan;
  }

  /**
   * Get recent scans for an endpoint
   * @param {number} endpointId - Endpoint ID
   * @param {number} limit - Number of recent scans to retrieve
   * @returns {Promise<Array>} Array of scans
   */
  async getRecentScans(endpointId, limit = 10) {
    return await scanRepository.findRecentScans(endpointId, limit);
  }

  /**
   * Get scan by ID
   * @param {number} scanId - Scan ID
   * @returns {Promise<Object|null>} Scan with readings or null
   */
  async getScanById(scanId) {
    return await scanRepository.findScanById(scanId);
  }

  /**
   * Get all scans within a time range
   * @param {Date} startTime - Start of time range
   * @param {Date} endTime - End of time range
   * @returns {Promise<Array>} Array of scans
   */
  async getScansByTimeRange(startTime, endTime) {
    return await scanRepository.findScansByTimeRange(startTime, endTime);
  }
}

module.exports = new ScanService();
