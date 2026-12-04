import app from "./app";
import { pool } from "./config/db";
import env from "./config/env";
import { initDatabase } from "./config/initDb";

const startServer = async () => {
    try {
        await pool.query("SELECT 1");

        console.log("Database connected successfully!");

        await initDatabase();

        app.listen(env.port, () => {
            console.log(`Server running on port ${env.port}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};


if (process.env.VERCEL !== "1") {
    startServer();
}


export default app;
