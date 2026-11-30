import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { bookingSchemas } from "./booking.schemas";

async function addBookingToDb(attendeeId: string, payload: unknown) {
  const parsed = bookingSchemas.addBookingSchemas.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Validation Failure";
    throw new AppError(message, 400);
  }

  const { event_id, tickets_booked } = parsed.data;
  const event = await pool.query(
    `
    SELECT * FROM events WHERE id=$1
  `,
    [event_id],
  );

  const chosenEvent = event.rows[0];

  if (event.rowCount === 0) {
    throw new AppError("Event not found", 404);
  } else if (chosenEvent.organizer_id === attendeeId) {
    throw new AppError("Organizer can't book own event", 403);
  } else if (chosenEvent.date < new Date()) {
    throw new AppError("Event is already finished", 400);
  } else if (chosenEvent.available_seats < tickets_booked) {
    throw new AppError("Insufficient seats", 400);
  }

  const ticketPrice = chosenEvent.price * tickets_booked;
  const result = await pool.query(
    `
    INSERT INTO bookings (event_id, tickets_booked, attendee_id, total_price)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `,
    [event_id, tickets_booked, attendeeId, ticketPrice],
  );

  const remainingSeats = chosenEvent.available_seats - tickets_booked;
  await pool.query(
    `
    UPDATE events
    SET available_seats = $1
    WHERE id=$2
  `,
    [remainingSeats, event.rows[0].id],
  );

  return result;
}

async function getBookingsFromDb(userId: string) {
  const result = await pool.query(
    `
    SELECT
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
    FROM bookings AS b
    INNER JOIN events AS e
      ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC
  `,
    [userId],
  );

  return result;
}

async function cancelBookingFromDb(bookingId: string, userId: string) {
  const booking = await pool.query(
    `
    SELECT * FROM bookings WHERE id=$1
  `,
    [bookingId],
  );
  if (booking.rowCount === 0) {
    throw new AppError("Booking not found", 404);
  }

  const userBooking = booking.rows[0];

  if (userId !== userBooking.attendee_id) {
    throw new AppError("You are not the owner of this booking", 403);
  } else if (userBooking.status === "cancelled") {
    throw new AppError("Booking already cancelled", 409);
  }

  const event = await pool.query(
    `
    SELECT * FROM events WHERE id=$1
  `,
    [userBooking.event_id],
  );

  if (event.rows[0].date < new Date()) {
    throw new AppError("The event has already passed", 400);
  }

  const ticketsBooked = userBooking.tickets_booked;
  const availableTickets = event.rows[0].available_seats + ticketsBooked;

  await pool.query(
    `
    UPDATE events SET
      available_seats=$1,
      updated_at=NOW()
      WHERE id=$2
    `,
    [availableTickets, userBooking.event_id],
  );

  const result = await pool.query(
    `
      UPDATE bookings SET
        status='cancelled',
        updated_at=NOW()
        WHERE id=$1
      RETURNING *
    `,
    [userBooking.id],
  );

  return result;
}

export const bookingServices = {
  addBookingToDb,
  getBookingsFromDb,
  cancelBookingFromDb,
};
