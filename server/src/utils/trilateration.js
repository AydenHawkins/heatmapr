const prisma = require("../db");

/**
 * Service for calculating device positions using trilateration
 * Converts RSSI values to distances and calculates 2D positions
 */
class Trilateration {
  constructor() {
    // Calibration constants (can be adjusted based on environment)
    this.referenceRSSI = -55; // RSSI at 1 meter (dBm) - calibrated for WiFi signals
    this.pathLossExponent = 3.0; // Indoor environment with walls/obstacles (2.0-4.0)
    this.minEndpointsRequired = 3; // Minimum for 2D trilateration
    this.maxReadingAge = 7776000; // 90 days in seconds (for historical test data with incorrect timestamps)
    this.minConfidenceThreshold = 0.3; // Minimum confidence to save position
  }

  /**
   * Set calibration values
   * @param {Object} config - Calibration configuration
   * @param {number} [config.referenceRSSI] - RSSI at 1 meter
   * @param {number} [config.pathLossExponent] - Signal decay rate
   */
  setCalibration(config) {
    if (config.referenceRSSI !== undefined) {
      this.referenceRSSI = config.referenceRSSI;
    }
    if (config.pathLossExponent !== undefined) {
      this.pathLossExponent = config.pathLossExponent;
    }
  }

  /**
   * Convert RSSI to distance estimate using log-distance path loss model
   * Formula: distance = 10 ^ ((referenceRSSI - RSSI) / (10 * pathLossExponent))
   * @param {number} rssi - Signal strength in dBm (negative value)
   * @returns {number} Estimated distance in meters
   */
  rssiToDistance(rssi) {
    const distance = Math.pow(
      10,
      (this.referenceRSSI - rssi) / (10 * this.pathLossExponent),
    );
    return Math.max(distance, 0.1); // Minimum 10cm
  }

  /**
   * Get recent readings for a specific device from all active endpoints
   * @param {string} mac - Device MAC address
   * @param {number} withinSeconds - Only get readings within this time window
   * @returns {Promise<Array>} Array of readings with endpoint coordinates
   */
  async getRecentReadingsForDevice(mac, withinSeconds = null) {
    const ageLimit = withinSeconds || this.maxReadingAge;
    const cutoffTime = new Date(Date.now() - ageLimit * 1000);

    // Get active endpoints with coordinates
    const endpoints = await prisma.endpoint.findMany({
      where: {
        isActive: true,
        x: { not: null },
        y: { not: null },
      },
    });

    const readings = [];

    console.log(
      `Looking for readings for ${mac}, cutoffTime: ${cutoffTime.toISOString()}`,
    );

    for (const endpoint of endpoints) {
      // Determine if we should use this endpoint's data
      let useEndpoint = false;

      if (endpoint.isOnline) {
        // Online endpoints: use if lastScan is recent
        if (endpoint.lastScan && endpoint.lastScan >= cutoffTime) {
          useEndpoint = true;
        }
      } else {
        // Offline endpoints: use if lastScan is within the same time window as maxReadingAge
        if (endpoint.lastScan && endpoint.lastScan >= cutoffTime) {
          useEndpoint = true;
        }
      }

      console.log(
        `Endpoint ${endpoint.name}: isOnline=${endpoint.isOnline}, lastScan=${endpoint.lastScan?.toISOString()}, useEndpoint=${useEndpoint}`,
      );

      if (!useEndpoint) continue;

      // Get the most recent reading for this device from this endpoint
      const reading = await prisma.reading.findFirst({
        where: {
          mac: mac.toLowerCase(),
          localTime: { gte: cutoffTime },
          scan: {
            endpointId: endpoint.id,
          },
        },
        orderBy: {
          localTime: "desc",
        },
        include: {
          scan: true,
        },
      });

      if (reading) {
        console.log(
          `Found reading from ${endpoint.name} for ${mac}: rssi=${reading.rssi}, localTime=${reading.localTime?.toISOString()}`,
        );
        readings.push({
          endpointId: endpoint.id,
          endpointName: endpoint.name,
          x: endpoint.x,
          y: endpoint.y,
          rssi: reading.rssi,
          distance: this.rssiToDistance(reading.rssi),
          timestamp: reading.localTime,
        });
      } else {
        console.log(`No reading found from ${endpoint.name} for ${mac}`);
      }
    }

    console.log(`Total readings found for ${mac}: ${readings.length}`);
    return readings;
  }

  /**
   * Calculate position using trilateration with least-squares optimization
   * Uses iterative gradient descent for refinement
   * @param {Array} readings - Array of {x, y, distance} objects
   * @returns {Object|null} Position {x, y, confidence, readingCount} or null if insufficient data
   */
  trilaterate(readings) {
    if (readings.length < this.minEndpointsRequired) {
      return null;
    }

    // Weight readings by signal strength (stronger signal = more reliable)
    const weights = readings.map((r) => {
      // Convert RSSI to weight (stronger signal = higher weight)
      // RSSI ranges from ~-30 (very close) to -90 (far)
      // Normalize to 0-1 range
      const normalizedRSSI = Math.max(0, Math.min(1, (r.rssi + 90) / 60));
      return normalizedRSSI;
    });

    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    const normalizedWeights = weights.map((w) => w / totalWeight);

    // Initial guess: weighted centroid of endpoint positions
    let x = readings.reduce((sum, r, i) => sum + r.x * normalizedWeights[i], 0);
    let y = readings.reduce((sum, r, i) => sum + r.y * normalizedWeights[i], 0);

    // Iterative refinement using gradient descent
    const maxIterations = 100;
    const learningRate = 0.1;
    const convergenceThreshold = 0.001;

    for (let iter = 0; iter < maxIterations; iter++) {
      let gradX = 0;
      let gradY = 0;

      // Calculate gradient of error function
      for (let i = 0; i < readings.length; i++) {
        const r = readings[i];
        const weight = normalizedWeights[i];

        const dx = x - r.x;
        const dy = y - r.y;
        const estimatedDistance = Math.sqrt(dx * dx + dy * dy);

        if (estimatedDistance < 0.01) continue; // Avoid division by zero

        // Error between measured and estimated distance
        const error = estimatedDistance - r.distance;

        // Gradient contribution (derivative of squared error)
        gradX += weight * error * (dx / estimatedDistance);
        gradY += weight * error * (dy / estimatedDistance);
      }

      // Update position
      const newX = x - learningRate * gradX;
      const newY = y - learningRate * gradY;

      // Check convergence
      const change = Math.sqrt(
        (newX - x) * (newX - x) + (newY - y) * (newY - y),
      );

      x = newX;
      y = newY;

      if (change < convergenceThreshold) {
        break; // Converged
      }
    }

    // Calculate confidence based on measurement consistency
    const confidence = this.calculateConfidence(readings, x, y);

    return {
      x: Math.max(0, x), // Ensure non-negative coordinates
      y: Math.max(0, y),
      confidence,
      readingCount: readings.length,
    };
  }

  /**
   * Calculate confidence score (0-1) based on measurement consistency
   * Higher confidence when:
   * - More endpoints contribute
   * - Estimated position closely matches all distance measurements
   * @param {Array} readings - Array of readings
   * @param {number} x - Calculated x position
   * @param {number} y - Calculated y position
   * @returns {number} Confidence score between 0 and 1
   */
  calculateConfidence(readings, x, y) {
    if (readings.length < this.minEndpointsRequired) return 0;

    // Factor 1: Number of readings (more is better)
    const readingScore = Math.min(1.0, readings.length / 4); // Optimal at 4+ readings

    // Factor 2: Residual error (how well position fits the measurements)
    let totalError = 0;
    let maxExpectedError = 0;

    for (const r of readings) {
      const dx = x - r.x;
      const dy = y - r.y;
      const estimatedDistance = Math.sqrt(dx * dx + dy * dy);
      const error = Math.abs(estimatedDistance - r.distance);

      totalError += error;
      maxExpectedError += r.distance * 0.3; // Allow 30% error per reading
    }

    const avgError = totalError / readings.length;
    const avgExpectedError = maxExpectedError / readings.length;
    const errorScore = Math.max(0, 1 - avgError / avgExpectedError);

    // Combine factors (weighted average)
    const confidence = readingScore * 0.4 + errorScore * 0.6;

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Calculate position for a specific device
   * @param {string} mac - Device MAC address
   * @returns {Promise<Object|null>} Position object or null
   */
  async calculatePositionForDevice(mac) {
    // Get recent readings from all endpoints
    const readings = await this.getRecentReadingsForDevice(mac);

    if (readings.length < this.minEndpointsRequired) {
      console.log(
        `Insufficient readings for ${mac}: ${readings.length}/${this.minEndpointsRequired} required`,
      );
      return null;
    }

    // Calculate position
    const position = this.trilaterate(readings);

    if (!position) {
      return null;
    }

    // Only return if confidence meets threshold
    if (position.confidence < this.minConfidenceThreshold) {
      console.log(
        `Low confidence position for ${mac}: ${position.confidence.toFixed(2)}`,
      );
      return null;
    }

    return {
      mac: mac.toLowerCase(),
      x: position.x,
      y: position.y,
      confidence: position.confidence,
      endpointIds: readings.map((r) => r.endpointId),
    };
  }

  /**
   * Calculate positions for all recently detected devices
   * @returns {Promise<Array>} Array of calculated positions
   */
  async calculateAllPositions() {
    const cutoffTime = new Date(Date.now() - this.maxReadingAge * 1000);

    // Get all unique MAC addresses from recent readings
    const recentReadings = await prisma.reading.findMany({
      where: {
        localTime: { gte: cutoffTime },
      },
      distinct: ["mac"],
      select: {
        mac: true,
      },
    });

    const positions = [];

    for (const reading of recentReadings) {
      const position = await this.calculatePositionForDevice(reading.mac);
      if (position) {
        positions.push(position);
      }
    }

    return positions;
  }

  /**
   * Save calculated position to database
   * @param {Object} position - Position object {mac, x, y, confidence, endpointIds}
   * @returns {Promise<Object>} Saved position
   */
  async savePosition(position) {
    // Get userId from the first endpoint
    const endpoint = await prisma.endpoint.findUnique({
      where: { id: position.endpointIds[0] },
      select: { userId: true },
    });

    if (!endpoint) {
      throw new Error(
        `Endpoint ${position.endpointIds[0]} not found for position`,
      );
    }

    // Find or create Device for this MAC address and user
    let device = await prisma.device.findFirst({
      where: {
        mac: position.mac,
        userId: endpoint.userId,
      },
    });

    if (!device) {
      device = await prisma.device.create({
        data: {
          mac: position.mac,
          userId: endpoint.userId,
        },
      });
    }

    // Create DevicePosition linked to Device
    return await prisma.devicePosition.create({
      data: {
        deviceId: device.id,
        x: position.x,
        y: position.y,
        endpointIds: position.endpointIds,
      },
    });
  }

  /**
   * Calculate and save positions for all devices
   * @returns {Promise<Array>} Array of saved positions
   */
  async processAllDevices() {
    const positions = await this.calculateAllPositions();
    const savedPositions = [];

    for (const position of positions) {
      try {
        const saved = await this.savePosition(position);
        savedPositions.push(saved);
      } catch (error) {
        console.error(`Error saving position for ${position.mac}:`, error);
      }
    }

    console.log(`Processed ${savedPositions.length} device positions`);
    return savedPositions;
  }
}

module.exports = new Trilateration();
