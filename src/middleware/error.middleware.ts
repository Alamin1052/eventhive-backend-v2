
import { ErrorRequestHandler } from "express";
import AppError from "../utils/appError";

const globalErrorHandler: ErrorRequestHandler = (
    err,
    req,
    res,
    next
) => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            ...(err.errors && { errors: err.errors }),
        });

        return;
    }

    console.error(err);

    res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
};

export default globalErrorHandler;
