const positionRepository = require("./position.repository");
const prisma = require("../../db");

/**
 * Service for querying device positions
 * Handles fetching position data for frontend display
 */
class PositionService {
  /**
   * Get the latest position for each device
   * @param {number} withinSeconds - Only get positions calculated within this time window
   * @param {number} minConfidence - Minimum confidence threshold (0-1)
   * @returns {Promise<Array>} Array of latest positions with device MAC addresses
   */
  async getLatestPositions(withinSeconds = 60, minConfidence = 0.3) {
    const cutoffTime = new Date(Date.now() - withinSeconds * 1000);

    // Get active floorplan dimensions for bounds checking
    const floorplan = await prisma.floorPlan.findFirst({
      where: { isActive: true },
      select: { widthMeters: true, heightMeters: true },
    });

    // Get all unique devices with recent positions
    const devices = await prisma.devicePosition.findMany({
      where: {
        timestamp: { gte: cutoffTime },
      },
      distinct: ["deviceId"],
      select: {
        deviceId: true,
      },
    });

    // For each device, get its most recent position
    const positions = [];

    for (const deviceRecord of devices) {
      const position = await prisma.devicePosition.findFirst({
        where: {
          deviceId: deviceRecord.deviceId,
          timestamp: { gte: cutoffTime },
        },
        orderBy: {
          timestamp: "desc",
        },
        include: {
          device: {
            select: {
              mac: true,
            },
          },
        },
      });

      if (position) {
        // Calculate confidence based on endpoint count
        const confidence = Math.min(1.0, position.endpointIds.length / 4);

        // Filter out positions outside floorplan bounds
        // Apply a small margin (5%) to account for whitespace in the image
        const margin = 0.05;
        const inBounds = floorplan
          ? position.x >= floorplan.widthMeters * margin &&
            position.x <= floorplan.widthMeters * (1 - margin) &&
            position.y >= floorplan.heightMeters * margin &&
            position.y <= floorplan.heightMeters * (1 - margin)
          : true; // If no floorplan, include all positions

        if (confidence >= minConfidence && inBounds) {
          positions.push({
            ...position,
            mac: position.device.mac,
            confidence,
          });
        }
      }
    }

    return positions;
  }

  /**
   * Get position history for a specific device
   * @param {string} mac - Device MAC address
   * @param {number} limit - Maximum number of positions to return
   * @returns {Promise<Array>} Array of positions ordered by timestamp (newest first)
   */
  async getPositionHistory(mac, limit = 100) {
    // Find device by MAC
    const device = await prisma.device.findFirst({
      where: {
        mac: mac.toLowerCase(),
      },
    });

    if (!device) {
      return [];
    }

    const positions = await prisma.devicePosition.findMany({
      where: {
        deviceId: device.id,
      },
      orderBy: {
        timestamp: "desc",
      },
      take: limit,
      include: {
        device: {
          select: {
            mac: true,
          },
        },
      },
    });

    // Add confidence scores and MAC address
    return positions.map((p) => ({
      ...p,
      mac: p.device.mac,
      confidence: Math.min(1.0, p.endpointIds.length / 4),
    }));
  }

  /**
   * Get positions within a time range
   * @param {Date} startTime - Start of time range
   * @param {Date} endTime - End of time range
   * @param {string} mac - Optional: filter by specific device
   * @returns {Promise<Array>} Array of positions
   */
  async getPositionsByTimeRange(startTime, endTime, mac = null) {
    const where = {
      timestamp: {
        gte: startTime,
        lte: endTime,
      },
    };

    // If filtering by MAC, find the device first
    if (mac) {
      const device = await prisma.device.findFirst({
        where: {
          mac: mac.toLowerCase(),
        },
      });

      if (!device) {
        return [];
      }

      where.deviceId = device.id;
    }

    const positions = await prisma.devicePosition.findMany({
      where,
      orderBy: {
        timestamp: "desc",
      },
      include: {
        device: {
          select: {
            mac: true,
          },
        },
      },
    });

    // Add confidence scores and MAC address
    return positions.map((p) => ({
      ...p,
      mac: p.device.mac,
      confidence: Math.min(1.0, p.endpointIds.length / 4),
    }));
  }

  /**
   * Get aggregated device count by area (for heatmap)
   * Divides the space into a grid and counts devices in each cell
   * @param {number} gridSize - Size of each grid cell in meters
   * @param {number} withinSeconds - Only count positions within this time window
   * @returns {Promise<Array>} Array of {x, y, count} objects
   */
  async getDeviceDensityGrid(gridSize = 1.0, withinSeconds = 60) {
    // Get latest positions (this already filters by time)
    const positions = await this.getLatestPositions(withinSeconds);

    // Create grid
    const grid = new Map();

    for (const position of positions) {
      // Snap to grid
      const gridX = Math.floor(position.x / gridSize) * gridSize;
      const gridY = Math.floor(position.y / gridSize) * gridSize;
      const key = `${gridX},${gridY}`;

      if (!grid.has(key)) {
        grid.set(key, { x: gridX, y: gridY, count: 0 });
      }

      grid.get(key).count++;
    }

    return Array.from(grid.values());
  }

  /**
   * Delete old positions (cleanup)
   * @param {number} olderThanHours - Delete positions older than this many hours
   * @returns {Promise<number>} Number of positions deleted
   */
  async deleteOldPositions(olderThanHours = 24) {
    const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000);

    const result = await positionRepository.deleteMany({
      timestamp: { lt: cutoffTime },
    });

    return result.count;
  }
}

module.exports = new PositionService();
