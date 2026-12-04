
import { Request, Response, NextFunction } from "express";
import { authService } from "./auth.service";
import AppError from "../../utils/appError";


const register = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, email, password, role } = req.body ?? {};

        const errors: { field: string; message: string }[] = [];

        if (typeof name !== "string" || !name.trim()) {
            errors.push({
                field: "name",
                message: "Name is required",
            });
        }

        if (
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            errors.push({
                field: "email",
                message: "Please provide a valid email",
            });
        }

        if (typeof password !== "string" || !password) {
            errors.push({
                field: "password",
                message: "Password is required",
            });
        }

        if (
            role !== undefined &&
            role !== "attendee" &&
            role !== "organizer"
        ) {
            errors.push({
                field: "role",
                message: "Role must be attendee or organizer",
            });
        }

        if (errors.length > 0) {
            throw new AppError("Validation failed", 400, errors);
        }

        const result = await authService.register({
            name: name.trim(),
            email: email.trim(),
            password,
            role,
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};


const login = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { email, password } = req.body ?? {};

        const errors: { field: string; message: string }[] = [];

        if (
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            errors.push({
                field: "email",
                message: "Please provide a valid email",
            });
        }

        if (typeof password !== "string" || !password) {
            errors.push({
                field: "password",
                message: "Password is required",
            });
        }

        if (errors.length > 0) {
            throw new AppError("Validation failed", 400, errors);
        }

        const result = await authService.login(
            email.trim(),
            password
        );

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const authController = {
    register,
    login,
};
