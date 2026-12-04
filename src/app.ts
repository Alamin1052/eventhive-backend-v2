
import express from "express";
import cors from "cors";
import globalErrorHandler from "./middleware/error.middleware";
import authRouter from "./modules/auth/auth.route";
import eventRouter from "./modules/event/event.route";
import bookingRouter from "./modules/booking/booking.route";


const app = express();

app.use(cors());
app.use(express.json());


app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "EventHive API is running",
    });
});

app.use(globalErrorHandler);

export default app;
