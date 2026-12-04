
import { pool } from "../../config/db";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import AppError from "../../utils/appError";


const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role?: "attendee" | "organizer";
}) => {
    const { name, email, password } = payload;
    const role = payload.role ?? "attendee";

    const hashedPassword = await passwordHelpers.hashPassword(password);

    try {
        const result = await pool.query(
            `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role, created_at, updated_at`,
            [name, email, hashedPassword, role]
        );

        return result.rows[0];
    } catch (error) {
        if (
            error &&
            typeof error === "object" &&
            "code" in error &&
            error.code === "23505"
        ) {
            throw new AppError("Email already registered", 409);
        }

        throw error;
    }
};


const login = async (email: string, password: string) => {
    const result = await pool.query(
        `SELECT id, name, email, password, role
         FROM users
         WHERE email = $1`,
        [email]
    );

    const user = result.rows[0];

    if (
        !user ||
        !(await passwordHelpers.compareHash(password, user.password))
    ) {
        throw new AppError("Invalid email or password", 401);
    }

    const token = jwtHelpers.generateToken({
        id: user.id,
        role: user.role,
    });

    const { password: _password, ...userWithoutPassword } = user;

    return {
        token,
        user: userWithoutPassword,
    };
};

export const authService = {
    register,
    login,
};
