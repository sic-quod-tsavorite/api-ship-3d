// imports
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

// Project imports
import { userModel } from "../models/userModel";
import { User } from "../interfaces/userInterface";
import { connect } from "../repository/database";
import {
  validateUserRegistrationInfo,
  validateUserLoginInfo,
  validatePasswordUpdate,
} from "../middlewares/authValidator";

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
  }
}

/**
 * Update user password
 * @param req
 * @param res
 * @returns
 */
export async function updatePassword(
  req: Request,
  res: Response
): Promise<void> {
  try {
    if (!req.user?.id) {
      res
        .status(401)
        .json({ error: "Unauthorized: User ID not found in token" });
      return;
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    // Validate password update info
    const { error } = validatePasswordUpdate({ currentPassword, newPassword });

    if (error) {
      res.status(400).json({ error: error.details[0].message });
      return;
    }

    const userId = req.user.id;
    await connect();

    // Find the user
    const userFromDb = await userModel.findById(userId);

    if (!userFromDb) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Verify current password
    const validPassword = await bcrypt.compare(
      currentPassword,
      userFromDb.password
    );

    if (!validPassword) {
      res.status(400).json({ error: "Current password is incorrect" });
      return;
    }

    // Check if new password is same as current password
    const samePassword = await bcrypt.compare(newPassword, userFromDb.password);

    if (samePassword) {
      res.status(400).json({
        error: "New password must be different from current password",
      });
      return;
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(12);
    const newPasswordHashed = await bcrypt.hash(newPassword, salt);

    // Update the password
    userFromDb.password = newPasswordHashed;
    await userFromDb.save();

    res
      .status(200)
      .json({ error: null, message: "Password updated successfully" });
  } catch (err) {
    res
      .status(500)
      .send("Error updating password. Error: " + (err as Error).message);
  }
}
