const floorPlanRepository = require("./floorplan.repository");
const fs = require("fs").promises;
const path = require("path");
const sharp = require("sharp");

/**
 * Service for managing floor plans
 * Handles floor plan creation, updates, and coordinate calculations
 */
class FloorPlanService {
    serializeFloorPlan(fp) {
        if (!fp) return fp;
        return {
            ...fp,
            imageUrl: `${process.env.SERVER_PUBLIC_URL}${fp.imageUrl}`,
        };
    }

    /**
     * Create a new floor plan with uploaded image
     * @param {string} userId - User ID who is uploading the floor plan
     * @param {string} filename - Uploaded file name (from Multer)
     * @param {string} name - Floor plan name
     * @param {?number} widthMeters - Optional room width in meters
     * @param {?number} heightMeters - Optional room height in meters
     * @returns {Promise<Object>} Created floor plan
     */
    async createFloorPlan(userId, filename, name, widthMeters, heightMeters) {
        const imageUrl = `/uploads/floorplans/${filename}`;
        const imagePath = path.join(
            __dirname,
            "../../../public/uploads/floorplans",
            filename
        );

        // Get image dimensions using sharp
        const metadata = await sharp(imagePath).metadata();

        const widthPixels = metadata.width || 0;
        const heightPixels = metadata.height || 0;

        const widthMetersValue = widthMeters ?? 0;
        const heightMetersValue = heightMeters ?? 0;

        let pixelsPerMeter = 0;
        if (
            widthMetersValue > 0 &&
            heightMetersValue > 0 &&
            widthPixels &&
            heightPixels
        ) {
            const ppmX = widthPixels / widthMetersValue;
            const ppmY = heightPixels / heightMetersValue;
            pixelsPerMeter = (ppmX + ppmY) / 2;
        }

        const floorPlan = await floorPlanRepository.create({
            userId,
            name,
            imageUrl,
            widthPixels,
            heightPixels,
            widthMeters: widthMetersValue,
            heightMeters: heightMetersValue,
            pixelsPerMeter,
            isActive: false,
        });

        return this.serializeFloorPlan(floorPlan);
    }

    /**
     * Set floor plan dimensions and calculate scale
     * @param {number} id - Floor plan ID
     * @param {number} widthMeters - Room width in meters
     * @param {number} heightMeters - Room height in meters
     * @returns {Promise<Object>} Updated floor plan
     */
    async setDimensions(id, widthMeters, heightMeters) {
        const floorPlan = await floorPlanRepository.findById(id);

        if (!floorPlan) {
            throw new Error("Floor plan not found");
        }

        if (widthMeters <= 0 || heightMeters <= 0) {
            throw new Error("Dimensions must be positive numbers");
        }

        const { widthPixels, heightPixels } = floorPlan;

        let pixelsPerMeter = 0;
        if (widthPixels > 0 && heightPixels > 0) {
            const ppmX = widthPixels / widthMeters;
            const ppmY = heightPixels / heightMeters;
            pixelsPerMeter = (ppmX + ppmY) / 2;
        }

        return await floorPlanRepository.update(id, {
            widthMeters,
            heightMeters,
            pixelsPerMeter,
        });
    }

    /**
     * Activate a floor plan (deactivates others)
     * @param {number} id - Floor plan ID to activate
     * @returns {Promise<Object>} Activated floor plan
     */
    async activateFloorPlan(id) {
        // Deactivate all floor plans
        await floorPlanRepository.updateMany(
            { isActive: true },
            { isActive: false }
        );

        // Activate the selected one
        return await floorPlanRepository.update(id, { isActive: true });
    }

    /**
     * Higher-level workflow for upload:
     * create a floor plan and optionally activate it.
     *
     * This is what the upload endpoint should call.
     */
    async createAndOptionallyActivateFP(
        userId,
        filename,
        name,
        widthMeters,
        heightMeters,
        isActive
    ) {
        const floorPlan = await this.createFloorPlan(
            userId,
            filename,
            name,
            widthMeters,
            heightMeters
        );
        if (isActive) {
            await this.activateFloorPlan(floorPlan.id);
            floorPlan.isActive = true;
        }

        return this.serializeFloorPlan(floorPlan);
    }

    /**
     * Get active floor plan
     * @returns {Promise<Object|null>} Active floor plan or null
     */
    async getActiveFloorPlan() {
        const fp = await floorPlanRepository.findFirst({ isActive: true });
        return this.serializeFloorPlan(fp);
    }

    /**
     * Get all floor plans
     * @returns {Promise<Array>} List of floor plans
     */
    async getAllFloorPlans() {
        return (
            await floorPlanRepository.findAll({
                orderBy: { createdAt: "desc" },
            })
        ).map(this.serializeFloorPlan);
    }

    /**
     * Get floor plan by ID
     * @param {number} id - Floor plan ID
     * @returns {Promise<Object|null>} Floor plan or null
     */
    async getFloorPlanById(id) {
        const fp = await floorPlanRepository.findById(id);
        return this.serializeFloorPlan(fp);
    }

    /**
     * Delete floor plan and associated image file
     * @param {number} id - Floor plan ID
     * @returns {Promise<Object>} Deleted floor plan
     */
    async deleteFloorPlan(id) {
        const floorPlan = await floorPlanRepository.findById(id);

        if (!floorPlan) {
            throw new Error("Floor plan not found");
        }

        // Compute the actual file path for the stored image.
        // imageUrl is like "/uploads/floorplans/<filename>"
        const fileName = path.basename(floorPlan.imageUrl);
        const imagePath = path.join(
            __dirname,
            "../../../public/uploads/floorplans",
            fileName
        );

        try {
            await fs.unlink(imagePath);
        } catch (error) {
            console.error("Error deleting image file:", error);
            // Continue with database deletion even if file deletion fails
        }

        // Delete from database
        return await floorPlanRepository.delete(id);
    }

    /**
     * Convert meter coordinates to pixel coordinates
     * @param {number} floorPlanId - Floor plan ID
     * @param {number} x - X coordinate in meters
     * @param {number} y - Y coordinate in meters
     * @returns {Promise<Object>} Pixel coordinates { pixelX, pixelY }
     */
    async metersToPixels(floorPlanId, x, y) {
        const floorPlan = await this.getFloorPlanById(floorPlanId);

        if (!floorPlan || floorPlan.pixelsPerMeter === 0) {
            throw new Error("Floor plan not configured");
        }

        return {
            pixelX: Math.round(x * floorPlan.pixelsPerMeter),
            pixelY: Math.round(y * floorPlan.pixelsPerMeter),
        };
    }
}

module.exports = new FloorPlanService();
