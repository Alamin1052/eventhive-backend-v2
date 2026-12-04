
import { pool } from "../../config/db";
import AppError from "../../utils/appError";

export type CreateEventPayload = {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
};

export type UpdateEventPayload = Partial<CreateEventPayload>;


const createEvent = async (
    payload: CreateEventPayload,
    organizerId: number
) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    } = payload;

    const result = await pool.query(
        `INSERT INTO events (
            title,
            description,
            category,
            date,
            location,
            total_seats,
            available_seats,
            price,
            organizer_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *`,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
            organizerId,
        ]
    );

    return result.rows[0];
};


const getAllEvents = async (search: string) => {
    const result = await pool.query(
        `SELECT *
         FROM events
         WHERE
            $1 = ''
            OR title ILIKE '%' || $1 || '%'
            OR description ILIKE '%' || $1 || '%'
         ORDER BY created_at DESC`,
        [search]
    );

    return result.rows;
};


const getSingleEvent = async (eventId: number) => {
    const result = await pool.query(
        `SELECT
            e.*,
            json_build_object(
                'id', u.id,
                'name', u.name,
                'email', u.email
            ) AS organizer
         FROM events e
         JOIN users u ON e.organizer_id = u.id
         WHERE e.id = $1`,
        [eventId]
    );

    if (result.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    return result.rows[0];
};


const updateEvent = async (
    eventId: number,
    organizerId: number,
    payload: UpdateEventPayload
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        
        const eventResult = await client.query(
            `SELECT id, organizer_id
             FROM events
             WHERE id = $1
             FOR UPDATE`,
            [eventId]
        );

        if (eventResult.rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        
        if (eventResult.rows[0].organizer_id !== organizerId) {
            throw new AppError(
                "You are not allowed to update this event",
                403
            );
        }

        const setClauses: string[] = [];
        const values: unknown[] = [];

        const addField = (column: string, value: unknown) => {
            values.push(value);
            setClauses.push(`${column} = $${values.length}`);
        };

        if (payload.title !== undefined) {
            addField("title", payload.title);
        }

        if (payload.description !== undefined) {
            addField("description", payload.description);
        }

        if (payload.category !== undefined) {
            addField("category", payload.category);
        }

        if (payload.date !== undefined) {
            addField("date", payload.date);
        }

        if (payload.location !== undefined) {
            addField("location", payload.location);
        }

        if (payload.price !== undefined) {
            addField("price", payload.price);
        }

       
        if (payload.total_seats !== undefined) {
            const soldResult = await client.query(
                `SELECT COALESCE(
                    SUM(tickets_booked), 0
                ) AS sold
                 FROM bookings
                 WHERE event_id = $1
                 AND status = 'confirmed'`,
                [eventId]
            );

            const sold = Number(soldResult.rows[0].sold);

            if (payload.total_seats < sold) {
                throw new AppError(
                    "Total seats cannot be less than tickets already sold",
                    400
                );
            }

            addField("total_seats", payload.total_seats);
            addField(
                "available_seats",
                payload.total_seats - sold
            );
        }

        values.push(eventId);

        const updateResult = await client.query(
            `UPDATE events
             SET ${setClauses.join(", ")},
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $${values.length}
             RETURNING *`,
            values
        );

        await client.query("COMMIT");

        return updateResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


const deleteEvent = async (
    eventId: number,
    organizerId: number
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        
        const eventResult = await client.query(
            `SELECT id, organizer_id
             FROM events
             WHERE id = $1
             FOR UPDATE`,
            [eventId]
        );

        if (eventResult.rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        
        if (eventResult.rows[0].organizer_id !== organizerId) {
            throw new AppError(
                "You are not allowed to delete this event",
                403
            );
        }

        
        const bookingResult = await client.query(
            `SELECT EXISTS (
                SELECT 1
                FROM bookings
                WHERE event_id = $1
                AND status = 'confirmed'
            ) AS has_confirmed_bookings`,
            [eventId]
        );

        if (bookingResult.rows[0].has_confirmed_bookings) {
            throw new AppError(
                "Cannot delete event with confirmed bookings",
                400
            );
        }

        await client.query(
            "DELETE FROM events WHERE id = $1",
            [eventId]
        );

        await client.query("COMMIT");

        return null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const eventService = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
