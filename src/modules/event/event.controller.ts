/// <reference path="../../types/express.d.ts" />
import { Request, Response, NextFunction } from "express";
import { eventService, UpdateEventPayload } from "./event.service";
import AppError from "../../utils/appError";

const validateEventId = (id: string | string[]): number => {
    if (typeof id !== "string") {
        throw new AppError("Invalid event ID", 400);
    }

    const eventId = Number(id);

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
        throw new AppError("Invalid event ID", 400);
    }

    return eventId;
};


const isValidDate = (date: unknown): date is string => {
    return (
        typeof date === "string" &&
        date.trim().length > 0 &&
        !Number.isNaN(Date.parse(date))
    );
};


const createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const body = req.body;

        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body)
        ) {
            throw new AppError("Validation failed", 400);
        }

        const {
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
        } = body;

        const errors: { field: string; message: string }[] = [];

        if (typeof title !== "string" || !title.trim()) {
            errors.push({
                field: "title",
                message: "Title is required",
            });
        }

        if (
            typeof description !== "string" ||
            !description.trim()
        ) {
            errors.push({
                field: "description",
                message: "Description is required",
            });
        }

        if (typeof category !== "string" || !category.trim()) {
            errors.push({
                field: "category",
                message: "Category is required",
            });
        }

        if (!isValidDate(date)) {
            errors.push({
                field: "date",
                message: "Please provide a valid date",
            });
        }

        if (typeof location !== "string" || !location.trim()) {
            errors.push({
                field: "location",
                message: "Location is required",
            });
        }

        if (
            !Number.isInteger(total_seats) ||
            total_seats <= 0
        ) {
            errors.push({
                field: "total_seats",
                message: "Total seats must be a positive integer",
            });
        }

        if (
            typeof price !== "number" ||
            !Number.isFinite(price) ||
            price < 0 ||
            Math.round(price * 100) !== price * 100
        ) {
            errors.push({
                field: "price",
                message: "Price must be a non-negative number with at most 2 decimal places",
            });
        }

        if (errors.length > 0) {
            throw new AppError("Validation failed", 400, errors);
        }

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const result = await eventService.createEvent(
            {
                title: title.trim(),
                description: description.trim(),
                category: category.trim(),
                date,
                location: location.trim(),
                total_seats,
                price,
            },
            req.user.id
        );

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};


const getAllEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const search = req.query.search ?? "";

        if (typeof search !== "string") {
            throw new AppError(
                "Search must be a string",
                400
            );
        }

        const result = await eventService.getAllEvents(search);

        res.status(200).json({
            success: true,
            message: "Events retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};


const getSingleEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const eventId = validateEventId(req.params.id);

        const result = await eventService.getSingleEvent(eventId);

        res.status(200).json({
            success: true,
            message: "Event retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};


const updateEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const eventId = validateEventId(req.params.id);
        const body = req.body;

        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body)
        ) {
            throw new AppError("Validation failed", 400);
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "date",
            "location",
            "total_seats",
            "price",
        ];

        const errors: { field: string; message: string }[] = [];
        const bodyKeys = Object.keys(body);

        if (bodyKeys.length === 0) {
            throw new AppError(
                "At least one field is required to update",
                400
            );
        }

        
        for (const key of bodyKeys) {
            if (!allowedFields.includes(key)) {
                errors.push({
                    field: key,
                    message: "This field cannot be updated",
                });
            }
        }

        if (
            body.title !== undefined &&
            (typeof body.title !== "string" || !body.title.trim())
        ) {
            errors.push({
                field: "title",
                message: "Title must be a non-empty string",
            });
        }

        if (
            body.description !== undefined &&
            (
                typeof body.description !== "string" ||
                !body.description.trim()
            )
        ) {
            errors.push({
                field: "description",
                message: "Description must be a non-empty string",
            });
        }

        if (
            body.category !== undefined &&
            (
                typeof body.category !== "string" ||
                !body.category.trim()
            )
        ) {
            errors.push({
                field: "category",
                message: "Category must be a non-empty string",
            });
        }

        if (
            body.date !== undefined &&
            !isValidDate(body.date)
        ) {
            errors.push({
                field: "date",
                message: "Please provide a valid date",
            });
        }

        if (
            body.location !== undefined &&
            (
                typeof body.location !== "string" ||
                !body.location.trim()
            )
        ) {
            errors.push({
                field: "location",
                message: "Location must be a non-empty string",
            });
        }

        if (
            body.total_seats !== undefined &&
            (
                !Number.isInteger(body.total_seats) ||
                body.total_seats <= 0
            )
        ) {
            errors.push({
                field: "total_seats",
                message: "Total seats must be a positive integer",
            });
        }

        if (
            body.price !== undefined &&
            (
                typeof body.price !== "number" ||
                !Number.isFinite(body.price) ||
                body.price < 0 ||
                Math.round(body.price * 100) !== body.price * 100
            )
        ) {
            errors.push({
                field: "price",
                message: "Price must be a non-negative number with at most 2 decimal places",
            });
        }

        if (errors.length > 0) {
            throw new AppError("Validation failed", 400, errors);
        }

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        const payload: UpdateEventPayload = {};

        if (body.title !== undefined) {
            payload.title = body.title.trim();
        }

        if (body.description !== undefined) {
            payload.description = body.description.trim();
        }

        if (body.category !== undefined) {
            payload.category = body.category.trim();
        }

        if (body.date !== undefined) {
            payload.date = body.date;
        }

        if (body.location !== undefined) {
            payload.location = body.location.trim();
        }

        if (body.total_seats !== undefined) {
            payload.total_seats = body.total_seats;
        }

        if (body.price !== undefined) {
            payload.price = body.price;
        }

        const result = await eventService.updateEvent(
            eventId,
            req.user.id,
            payload
        );

        res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};


const deleteEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const eventId = validateEventId(req.params.id);

        if (!req.user) {
            throw new AppError("Unauthorized", 401);
        }

        await eventService.deleteEvent(
            eventId,
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (error) {
        next(error);
    }
};

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
