
type ValidationError = {
    field: string;
    message: string;
};

class AppError extends Error {
    public statusCode: number;
    public errors?: ValidationError[];

    constructor(
        message: string,
        statusCode: number,
        errors?: ValidationError[]
    ) {
        super(message);

        this.statusCode = statusCode;
        this.errors = errors;

        this.name = "AppError";

        Error.captureStackTrace(this, this.constructor);
    }
}

export default AppError;
