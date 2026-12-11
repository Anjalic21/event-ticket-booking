import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { listUserBookings, cancelUserBooking, BookingCancellationError } from "./booking.service.js";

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

bookingRouter.post(
  "/:id/cancel",
  authenticate,
  async (req, res) => {
    try {
      const booking = await cancelUserBooking(
        req.params.id,
        res.locals.user.id
      );

      res.status(200).json({
        message: "Booking cancelled successfully",
        booking,
      });
    } catch (error) {
      if (error instanceof BookingCancellationError) {
        res.status(error.statusCode).json({
          message: error.message,
        });
        return;
      }

      res.status(500).json({
        message: "Unable to cancel booking",
      });
    }
  }
);
