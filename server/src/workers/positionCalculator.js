const positioningService = require("../services/trilaterationService");

/**
 * Worker that periodically calculates positions for all detected devices
 * Runs on a configurable interval to batch position calculations
 */
class PositionCalculator {
    /**
     * Create position calculator worker
     * @param {number} intervalSeconds - How often to calculate positions (default: 10 seconds)
     */
    constructor(intervalSeconds = 10) {
        this.intervalSeconds = intervalSeconds;
        this.intervalId = null;
        this.isProcessing = false;
    }

    /**
     * Start the position calculator
     */
    start() {
        // Run immediately on start
        this.calculatePositions();

        // Then run on interval
        this.intervalId = setInterval(() => {
            this.calculatePositions();
        }, this.intervalSeconds * 1000);

        console.log(
            `Position calculator started (interval: ${this.intervalSeconds}s)`
        );
    }

    /**
     * Stop the position calculator
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.log("Position calculator stopped");
        }
    }

    /**
     * Calculate positions for all devices
     * Prevents overlapping executions
     */
    async calculatePositions() {
        // Prevent overlapping calculations
        if (this.isProcessing) {
            console.log(
                "Position calculation already in progress, skipping..."
            );
            return;
        }

        this.isProcessing = true;

        try {
            const startTime = Date.now();
            const positions = await positioningService.processAllDevices();
            const duration = Date.now() - startTime;

            if (positions.length > 0) {
                console.log(
                    `Calculated ${positions.length} positions in ${duration}ms`
                );
            }
        } catch (error) {
            console.error("Error calculating positions:", error);
        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Get current status of the calculator
     * @returns {Object} Status object
     */
    getStatus() {
        return {
            isRunning: this.intervalId !== null,
            isProcessing: this.isProcessing,
            intervalSeconds: this.intervalSeconds,
        };
    }
}

module.exports = PositionCalculator;
