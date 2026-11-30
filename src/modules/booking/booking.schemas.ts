import { z } from "zod";

const addBookingSchemas = z.object({
  event_id: z.number(),
  tickets_booked: z.number().min(1, "At least 1 ticket must be booked"),
});

export const bookingSchemas = { addBookingSchemas };
