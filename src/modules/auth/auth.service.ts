import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type IAuth from "./auth.interface";
import AppError from "../../utils/AppError";
import type { LoginCredentials } from "../../types";
import jwt, { type SignOptions } from "jsonwebtoken";
import config from "../../config/env";
import { authSchemas } from "./auth.schemas";

async function registerUserIntoDb(payload: unknown) {
  const parsed = authSchemas.registerUserSchemas.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Validation Failure";
    throw new AppError(message, 400);
  }

  const { name, email, password, role } = parsed.data;
  const userExists = await pool.query(
    `
      SELECT * FROM users WHERE email=$1
    `,
    [email],
  );
  if (userExists.rowCount !== 0) {
    throw new AppError("Email already exists!", 409);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
      RETURNING *
    `,
    [name, email, hashPassword, role],
  );

  delete result.rows[0].password;
  return result;
}

async function loginUserIntoDb(payload: unknown) {
  const parsed = authSchemas.loginUserSchemas.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Validation Failure";
    throw new AppError(message, 400);
  }

  const { email, password } = parsed.data;

  const result = await pool.query(
    `SELECT id, name, email, role, password FROM users WHERE email=$1`,
    [email],
  );
  if (result.rowCount === 0) {
    throw new AppError("Invalid email or password", 401);
  }

  const user = result.rows[0];
  const verifyPassword = await bcrypt.compare(password, user.password);
  if (!verifyPassword) {
    throw new AppError("Invalid email or password", 401);
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };
  const token = jwt.sign(jwtPayload, config.jwtSecret, {
    expiresIn: Number(config.jwtExpiresIn),
  });

  delete user.password;
  return { token, user };
}

export const authServices = { registerUserIntoDb, loginUserIntoDb };
