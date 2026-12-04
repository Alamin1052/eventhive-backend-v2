export type AuthUser = {
    id: number;
    role: "attendee" | "organizer";
};

export type AuthenticatedRequest = Express.Request & {
    user: AuthUser;
};