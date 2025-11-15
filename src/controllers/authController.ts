// imports
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import Joi, { ValidationResult } from "joi";

// Project imports
import { userModel } from "../models/userModel";
import { User } from "../interfaces/userInterface";
// Extend the Request interface to include a user property
declare module "express-serve-static-core" {
  interface Request {
    user?: {
      id: string;
      name: string;
      email: string;
    };
  }
}
import { connect, disconnect } from "../repository/database";

/**
 * Register a new user
 * @param req Request
 * @param res Response
 * @returns
 */
export async function registerUser(req: Request, res: Response): Promise<void> {
  try {
    const user = req.body as User;
    // validate the user and password info
    const { error } = validateUserRegistrationInfo(user);

    if (error != null) {
      res.status(400).json(error.details[0].message);
      return;
    }

    await connect();

    // check if the email is already registered
    const emailExists = await userModel.findOne({ email: user.email });

    if (emailExists != null) {
      res.status(400).json({ error: "Email already exists" });
      return;
    }

    // hash the password
    const salt = await bcrypt.genSalt(12);
    const passwordHashed = await bcrypt.hash(user.password, salt);

    // create a user object and save it to the database
    const userObject = new userModel({
      name: user.name,
      email: user.email,
      password: passwordHashed,
    });

    // Use mongoose save function
    const savedUser = await userObject.save();

    res.status(200).json({ error: null, data: savedUser._id });
  } catch (err) {
    res
      .status(500)
      .send("Error registering user. Error: " + (err as Error).message);
  } finally {
    await disconnect();
  }
}

/**
 * Login an existing user
 * @param req
 * @param res
 * @returns
 */
export async function loginUser(req: Request, res: Response): Promise<void> {
  try {
    const user = req.body as User;
    // validate user login info
    const { error } = validateUserLoginInfo(user);

    if (error) {
      res.status(400).json({ error: error.details[0].message });
      return;
    }

    // find the user in the repository
    await connect();

    const userFromDb: User | null = await userModel.findOne({
      email: user.email,
    });

    if (!userFromDb) {
      res.status(400).json({ error: "Email or password is incorrect" });
      return;
    } else {
      // create auth(jwt) token and send it back
      const validPassword: boolean = await bcrypt.compare(
        user.password,
        userFromDb.password
      );

      if (!validPassword) {
        res.status(400).json({ error: "Email or password is incorrect" });
        return;
      }

      const userId: string = userFromDb.id;
      const token: string = jwt.sign(
        {
          // payload
          name: userFromDb.name,
          email: userFromDb.email,
          id: userId,
        },
        process.env.TOKEN_SECRET as string,
        { expiresIn: "2h" }
      );

      // attach the token as a cookie and send it back to the client
      res
        .status(200)
        .cookie("auth-token", token, {
          httpOnly: true,
          secure:
            process.env.NODE_ENV === "development" ||
            process.env.NODE_ENV === "test"
              ? false
              : true, // not secure in development or test
          sameSite:
            process.env.NODE_ENV === "development" ||
            process.env.NODE_ENV === "test"
              ? "lax"
              : "strict", // not strict in development or test
        })
        .json({ error: null, data: { userId } });
    }
  } catch (err) {
    res
      .status(500)
      .send("Error logging in user. Error: " + (err as Error).message);
  } finally {
    await disconnect();
  }
}

/**
 * Logout an existing user
 * @param req
 * @param res
 */
export function logoutUser(req: Request, res: Response): void {
  res.clearCookie("auth-token").status(200).json({ message: "Logged out" });
}

/**
 * Middleware logic to verify the client jwt token
 * @param req
 * @param res
 * @param next
 */
export function verifyToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = req.cookies["auth-token"] as string;

  if (!token) {
    res.status(401).json({ error: "Access denied" });
    return;
  }

  try {
    const payload = jwt.verify(token, process.env.TOKEN_SECRET as string);

    if (typeof payload === "object") {
      req.user = {
        id: String(payload.id ?? ""),
        name: String(payload.name ?? ""),
        email: String(payload.email ?? ""),
      };
      next();
      return;
    }

    res.status(400).json({ error: "Invalid token payload" });
  } catch (err) {
    res
      .status(400)
      .json({ error: "Invalid token. Error: " + (err as Error).message });
  }
}

/**
 * Check if user is authenticated
 * @param req
 * @param res
 */
export function checkAuth(req: Request, res: Response): void {
  res.status(200).json({
    isAuthenticated: true,
    user: { id: req.user?.id, name: req.user?.name, email: req.user?.email },
  });
}

/**
 * Delete an existing user
 * @param req
 * @param res
 * @returns
 */
export async function deleteUser(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.id) {
      res
        .status(401)
        .json({ error: "Unauthorized: User ID not found in token" });
      return;
    }
    const userId = req.user.id;
    await connect();
    const deletedUser = await userModel.findByIdAndDelete(userId);
    if (!deletedUser) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.status(200).json({ error: null, message: "User deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .send("Error deleting user. Error: " + (err as Error).message);
  } finally {
    await disconnect();
  }
}

/**
 * Validate user registration info (name, email, password)
 * @param data
 * @returns
 */
export function validateUserRegistrationInfo(data: User): ValidationResult {
  const schema = Joi.object({
    name: Joi.string().min(6).max(100).required(),
    email: Joi.string()
      .email()
      .min(6)
      .max(254)
      .required()
      .pattern(new RegExp("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$")),
    password: Joi.string()
      .min(8)
      .max(70)
      .required()
      .pattern(new RegExp("^(?=.*[a-z])"))
      .pattern(new RegExp("^(?=.*[A-Z])"))
      .pattern(new RegExp("^(?=.*[0-9])"))
      .pattern(new RegExp(`^(?=.*[!@#$%^&'*(),.?":{}|<>½§¾£€¥+~;=\`_\\-])`)),
  });

  return schema.validate(data);
}

/**
 * Validate user login info (email, password)
 * @param data
 * @returns
 */
export function validateUserLoginInfo(data: User): ValidationResult {
  const schema = Joi.object({
    email: Joi.string()
      .email()
      .min(6)
      .max(254)
      .required()
      .pattern(new RegExp("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$")),
    password: Joi.string().min(8).max(70).required(),
  });

  return schema.validate(data);
}
