
import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const eventRouter = Router();

// Public routes
eventRouter.get("/", eventController.getAllEvents);
eventRouter.get("/:id", eventController.getSingleEvent);

// Organizer protected routes
eventRouter.post(
    "/",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.createEvent
);

eventRouter.patch(
    "/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.updateEvent
);

eventRouter.delete(
    "/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.deleteEvent
);

export default eventRouter;
