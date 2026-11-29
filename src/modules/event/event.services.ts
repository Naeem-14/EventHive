import { error } from "node:console";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type IEvent from "./event.interface";
import { eventSchemas } from "./event.schemas";

async function addEventToDb(payload: unknown, organizerId: string) {
  const parsed = eventSchemas.addEventSchemas.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Validation Error";
    throw new AppError(message, 400);
  }

  const { title, description, category, date, location, total_seats, price } =
    parsed.data;

  const result = await pool.query(
    `
    INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result;
}

async function seeEventsFromDb(searchQuery: string) {
  const result = await pool.query(`
    SELECT * FROM events
  `);

  let filteredData = result.rows;

  const search = searchQuery.trim().toLowerCase();
  if (search) {
    filteredData = filteredData.filter(
      (event) =>
        event.title.toLowerCase().includes(search) ||
        event.description.toLowerCase().includes(search),
    );
  }

  return filteredData;
}

async function getSingleEventFromDb(id: string) {
  if (id.trim() === "" || !Number.isInteger(Number(id))) {
    throw new AppError("Invalid Id", 400);
  }

  const event = await pool.query(
    `
    SELECT * FROM events WHERE id=$1
  `,
    [id],
  );

  if (event.rowCount === 0) {
    throw new AppError("Event not found!", 404);
  }

  const organizer = await pool.query(
    `
    SELECT id, name, email FROM users WHERE id=$1
  `,
    [event.rows[0].organizer_id],
  );

  const { created_at, updated_at, ...eventDetails } = event.rows[0];

  const result = {
    ...eventDetails,
    organizer: { ...organizer.rows[0] },
    created_at,
    updated_at,
  };
  return result;
}

async function updateEventFromDb(
  id: string,
  updaterId: string,
  payload: unknown,
) {
  if (id.trim() === "" || !Number.isInteger(Number(id))) {
    throw new AppError("Invalid Id", 400);
  }

  const parsed = eventSchemas.updateEventSchemas.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Validation Error";
    throw new AppError(message, 400);
  }

  if (Object.keys(parsed.data).length === 0) {
    throw new AppError("Empty Body", 400);
  }

  const { title, description, category, date, location, total_seats, price } =
    parsed.data;

  const event = await pool.query(
    `
      SELECT * FROM events WHERE id=$1
    `,
    [id],
  );

  if (event.rowCount === 0) {
    throw new AppError("Event not found", 404);
  } else if (event.rows[0].organizer_id !== updaterId) {
    throw new AppError("You are not the owner of this event!", 403);
  }

  if (
    total_seats !== undefined &&
    total_seats < event.rows[0].total_seats - event.rows[0].available_seats
  ) {
    throw new AppError("Total seats below tickets sold", 400);
  }

  const ticketsSold = event.rows[0].total_seats - event.rows[0].available_seats;
  let remainingSeats = event.rows[0].available_seats;
  if (total_seats !== undefined) {
    remainingSeats = total_seats - ticketsSold;
  }

  const result = await pool.query(
    `
    UPDATE events
    SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      available_seats = $7,
      price = COALESCE($8, price),
      updated_at = NOW()


      WHERE id = $9
      RETURNING *
  `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      remainingSeats,
      price ?? null,
      id,
    ],
  );

  return result;
}

async function deleteEventFromDb(id: string, deletedBy: string) {
  if (id.trim() === "" || !Number.isInteger(Number(id))) {
    throw new AppError("Invalid Id", 400);
  }

  const event = await pool.query(
    `
    SELECT * FROM events WHERE id=$1
  `,
    [id],
  );

  if (event.rowCount === 0) {
    throw new AppError("Event not found", 404);
  } else if (event.rows[0].organizer_id !== deletedBy) {
    throw new AppError("You are not the owner of this event!", 403);
  } else if (event.rows[0].total_seats !== event.rows[0].available_seats) {
    throw new AppError("Event has confirmed bookings!", 401);
  }

  const result = await pool.query(
    `
    DELETE FROM events
    WHERE id=$1
  `,
    [id],
  );

  return result;
}

export const eventServices = {
  addEventToDb,
  seeEventsFromDb,
  getSingleEventFromDb,
  updateEventFromDb,
  deleteEventFromDb,
};
