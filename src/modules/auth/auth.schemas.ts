import { z } from "zod";

const registerUserSchemas = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name is too long"),
  email: z.email("Enter a valid email").toLowerCase(),
  password: z
    .string()
    .trim()
    .min(5, "Password must be at least 5 characters long")
    .max(100, "Password too long"),
  role: z
    .enum(
      ["attendee", "organizer"],
      "Role must be either attendee or organizer",
    )
    .optional(),
});

const loginUserSchemas = z.object({
  email: z.email("Enter a valid email").toLowerCase(),
  password: z
    .string()
    .trim()
    .min(5, "Password must be at least 5 characters long")
    .max(100, "Password too long"),
});

export const authSchemas = {
  registerUserSchemas,
  loginUserSchemas,
};
