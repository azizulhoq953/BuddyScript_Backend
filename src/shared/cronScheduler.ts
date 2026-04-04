import cron from "node-cron";
import axios from "axios";
import { logger } from "./logger";


export const startCronScheduler = () => {
    const baseUrl = process.env.BASE_URL || `http://0.0.0.0:${process.env.PORT || 3300}`;
    
    // Run every 5 minutes
    cron.schedule("*/5 * * * *", async () => {
        try {
            const response = await axios.get(`${baseUrl}/health`, {
                timeout: 5000
            });
            logger.info(`🔄 Cron: Server health check successful - ${response.data.timestamp}`);
        } catch (error) {
            logger.error(`❌ Cron: Failed to ping health endpoint - ${error}`);
        }
    });

    logger.info("✅ Cron scheduler started - Server ping every 5 minutes");
};
