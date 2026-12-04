/// <reference path="../../types/express.d.ts" />
import { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";
import AppError from "../../utils/appError";

// Validate booking ID
const validateBookingId = (id: string | string[]): number => {
    if (typeof id !== "string") {
        throw new AppError("Invalid booking ID", 400);
    }

    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
        throw new AppError("Invalid booking ID", 400);
    }

    return bookingId;
};

// 1. Book Event Tickets
const createBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { event_id, tickets_booked } = req.body ?? {};
        const errors: { field: string; message: string }[] = [];

        if (
            typeof event_id !== "number" ||
            !Number.isSafeInteger(event_id) ||
            event_id <= 0
        ) {
            errors.push({
                field: "event_id",
                message: "A valid event ID is required",
            });
        }

        if (
            typeof tickets_booked !== "number" ||
            !Number.isSafeInteger(tickets_booked) ||
            tickets_booked <= 0
        ) {
            errors.push({
                field: "tickets_booked",
                message: "Tickets booked must be a positive integer",
            });
        }

        if (errors.length > 0) {
            throw new AppError("Validation failed", 400, errors);
        }

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const result = await bookingService.createBooking(
            req.user.id,
            { event_id, tickets_booked }
        );

        res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

// 2. Get User Bookings
const getMyBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const result = await bookingService.getMyBookings(req.user.id);

        res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

// 3. Cancel Booking
const cancelBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const bookingId = validateBookingId(req.params.id);

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const result = await bookingService.cancelBooking(
            bookingId,
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const bookingController = {
    createBooking,
    getMyBookings,
    cancelBooking,
};
