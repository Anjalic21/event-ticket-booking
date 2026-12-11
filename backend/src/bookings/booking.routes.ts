import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { listUserBookings } from "./booking.service.js";

export const bookingRouter = Router();

bookingRouter.get(
  "/me",
  authenticate,
  async (_req, res) => {
    try {
      const bookings = await listUserBookings(
        res.locals.user.id
      );

      res.status(200).json({
        bookings,
      });
    } catch {
      res.status(500).json({
        message: "Unable to retrieve bookings",
      });
    }
  }
);
