import { Router } from "express";
import { Prisma } from "@prisma/client";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/admin.middleware.js";
import { createEventSchema, searchEventSchema } from "./event.schema.js";
import { createEvent, listUpcomingEvents, searchEvents, updateEvent, deleteEvent } from "./event.service.js";

export const eventRouter = Router();

eventRouter.post(
  "/",
  authenticate,
  requireAdmin,
  async (req, res) => {
    const result = createEventSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        message: "Invalid event details",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const event = await createEvent(result.data);

      res.status(201).json({
        message: "Event created successfully",
        event,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        res.status(409).json({
          message: "Event code already exists",
        });
        return;
      }

      res.status(500).json({
        message: "Unable to create event",
      });
    }
  }
);

eventRouter.get(
  "/",
  authenticate,
  async (_req, res) => {
    try {
      const events = await listUpcomingEvents();

      res.status(200).json({
        events,
      });
    } catch {
      res.status(500).json({
        message: "Unable to retrieve events",
      });
    }
  }
);

eventRouter.get(
  "/search",
  authenticate,
  async (req, res) => {
    const result = searchEventSchema.safeParse(
      req.query
    );

    if (!result.success) {
      res.status(400).json({
        message: "Invalid event search filters",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const events = await searchEvents(result.data);

      res.status(200).json({
        events,
      });
    } catch {
      res.status(500).json({
        message: "Unable to search events",
      });
    }
  }
);

eventRouter.put(
  "/:id",
  authenticate,
  requireAdmin,
  async (req, res) => {
    const result = createEventSchema.safeParse(
      req.body
    );

    if (!result.success) {
      res.status(400).json({
        message: "Invalid event details",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const event = await updateEvent(
        req.params.id,
        result.data
      );

      res.status(200).json({
        message: "Event updated successfully",
        event,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === "P2025") {
          res.status(404).json({
            message: "Event not found",
          });
          return;
        }

        if (error.code === "P2002") {
          res.status(409).json({
            message: "Event code already exists",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Unable to update event",
      });
    }
  }
);

eventRouter.delete(
  "/:id",
  authenticate,
  requireAdmin,
  async (req, res) => {
    try {
      await deleteEvent(req.params.id);

      res.status(200).json({
        message: "Event deleted successfully",
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientUnknownRequestError &&
        error.message.includes('code: "23001"') &&
        error.message.includes("Booking_eventId_fkey")
      ) {
        res.status(409).json({
          message: "Cannot delete an event with existing bookings",
        });
        return;
      }


      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === "P2025") {
          res.status(404).json({
            message: "Event not found",
          });
          return;
        }

        if (error.code === "P2003") {
          res.status(409).json({
            message: "Cannot delete an event with existing bookings",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Unable to delete event",
      });
    }
  }
);
