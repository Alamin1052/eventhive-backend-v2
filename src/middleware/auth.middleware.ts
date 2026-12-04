/// <reference path="../types/express.d.ts" />
import { RequestHandler } from "express";
import { jwtHelpers } from "../utils/jwtHelpers";
import AppError from "../utils/appError";
import { AuthUser } from "../types/auth";

const verifyToken: RequestHandler = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        next(new AppError("Access Denied! Token not found!", 401));
        return;
    }

    let token = authHeader.trim();

    if (/^Bearer\s+/i.test(token)) {
        token = token.replace(/^Bearer\s+/i, "").trim();
    }

    if (!token || /\s/.test(token)) {
        next(new AppError("Invalid token", 401));
        return;
    }

    try {
        const decoded = jwtHelpers.verifyToken(token);

        if (
            typeof decoded === "string" ||
            typeof decoded.id !== "number" ||
            (decoded.role !== "attendee" &&
                decoded.role !== "organizer")
        ) {
            throw new Error("Invalid JWT payload");
        }

        req.user = {
            id: decoded.id,
            role: decoded.role,
        };

        next();
    } catch {
        next(new AppError("Invalid or expired token", 401));
    }
};

const authorizedRoles = (
    ...roles: AuthUser["role"][]
): RequestHandler => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            next(
                new AppError(
                    "Forbidden: You don't have access!",
                    403
                )
            );
            return;
        }

        next();
    };
};

export const authMiddleware = {
    verifyToken,
    authorizedRoles,
};
