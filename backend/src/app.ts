import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { authRouter } from "./auth/auth.routes.js";
import { eventRouter } from "./events/event.routes.js";
import { bookingRouter } from "./bookings/booking.routes.js";
import { validateConfig } from "./config/env.js";

const config = validateConfig(process.env);

export const app = express();

app.use(helmet());

app.use(
  cors({
    origin: config.corsOrigin,
  })
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Event Ticket Booking API is running",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/events", eventRouter);
app.use("/api/bookings", bookingRouter);
