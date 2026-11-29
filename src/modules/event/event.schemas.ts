import { z } from "zod";

const addEventSchemas = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(255, "Title too long"),
  description: z.string().trim().min(1, "Description is required"),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(255, "Category too long"),
  date: z.string().trim().min(1, "Date and time is required"),
  location: z
    .string()
    .trim()
    .min(1, "Location is required")
    .max(255, "Location too long"),
  total_seats: z
    .number()
    .int("Total seats must be a whole number")
    .min(1, "Total seats must be at least 1"),
  price: z.number().min(0, "Price cannot be negative"),
});

const updateEventSchemas = addEventSchemas.partial();

export const eventSchemas = { addEventSchemas, updateEventSchemas };
