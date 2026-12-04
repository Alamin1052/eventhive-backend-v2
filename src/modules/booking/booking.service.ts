
import { pool } from "../../config/db";
import AppError from "../../utils/appError";


const createBooking = async (
    attendeeId: number,
    payload: {
        event_id: number;
        tickets_booked: number;
    }
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

  
        const eventResult = await client.query(
            `SELECT id, organizer_id, date, price, available_seats
             FROM events
             WHERE id = $1
             FOR UPDATE`,
            [payload.event_id]
        );

        if (eventResult.rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        const event = eventResult.rows[0];

        if (Number(event.organizer_id) === attendeeId) {
            throw new AppError("Organizers cannot book their own events", 403);
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError("Cannot book an event that has already started", 400);
        }

        if (Number(event.available_seats) < payload.tickets_booked) {
            throw new AppError("Sold out or insufficient seats available", 400);
        }

        const totalPrice =
            Number(event.price) * payload.tickets_booked;


        await client.query(
            `UPDATE events
             SET available_seats = available_seats - $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [payload.tickets_booked, payload.event_id]
        );

   
        const bookingResult = await client.query(
            `INSERT INTO bookings (
                event_id,
                attendee_id,
                tickets_booked,
                total_price,
                status
            )
            VALUES ($1, $2, $3, $4, 'confirmed')
            RETURNING *`,
            [
                payload.event_id,
                attendeeId,
                payload.tickets_booked,
                totalPrice,
            ]
        );

        await client.query("COMMIT");

        return bookingResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


const getMyBookings = async (attendeeId: number) => {
    const result = await pool.query(
        `SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
         FROM bookings b
         JOIN events e ON b.event_id = e.id
         WHERE b.attendee_id = $1
         ORDER BY b.created_at DESC`,
        [attendeeId]
    );

    return result.rows;
};


const cancelBooking = async (
    bookingId: number,
    attendeeId: number
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");


        const bookingResult = await client.query(
            `SELECT *
             FROM bookings
             WHERE id = $1
             FOR UPDATE`,
            [bookingId]
        );

        if (bookingResult.rows.length === 0) {
            throw new AppError("Booking not found", 404);
        }

        const booking = bookingResult.rows[0];

        if (Number(booking.attendee_id) !== attendeeId) {
            throw new AppError("You are not allowed to cancel this booking", 403);
        }

        if (booking.status === "cancelled") {
            throw new AppError("Booking is already cancelled", 409);
        }


        const eventResult = await client.query(
            `SELECT id, date
             FROM events
             WHERE id = $1
             FOR UPDATE`,
            [booking.event_id]
        );

        const event = eventResult.rows[0];

        if (!event) {
            throw new AppError("Event not found", 404);
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError("Cannot cancel booking after event has started", 400);
        }


        await client.query(
            `UPDATE events
             SET available_seats = available_seats + $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [booking.tickets_booked, booking.event_id]
        );

        
        const updateResult = await client.query(
            `UPDATE bookings
             SET status = 'cancelled',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1
             RETURNING *`,
            [bookingId]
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

export const bookingService = {
    createBooking,
    getMyBookings,
    cancelBooking,
};
