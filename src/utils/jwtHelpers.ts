import jwt, { SignOptions } from "jsonwebtoken";
import env from "../config/env";

type JwtPayload = {
    id: number;
    role: "attendee" | "organizer";
};

const generateToken = (payload: JwtPayload) => {
    if (!env.jwt_secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(payload, env.jwt_secret, {
        expiresIn: env.jwt_expires_in as SignOptions["expiresIn"],
    });
};

const verifyToken = (token: string) => {
    if (!env.jwt_secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.verify(token, env.jwt_secret);
};

export const jwtHelpers = {
    generateToken,
    verifyToken,
};