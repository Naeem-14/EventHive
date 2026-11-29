import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type IAuth from "./auth.interface";
import AppError from "../../utils/AppError";
import type { LoginCredentials } from "../../types";
import jwt, { type SignOptions } from "jsonwebtoken";
import config from "../../config/env";

async function registerUserIntoDb(payload: IAuth) {
  const { name, email, password, role } = payload;
  if (!name || !email || !password) {
    throw new AppError("Validation Failure", 400);
  }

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

async function loginUserIntoDb(payload: LoginCredentials) {
  const { email, password } = payload;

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
