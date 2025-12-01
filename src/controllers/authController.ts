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
  validateAdminPasswordReset,
} from "../middlewares/authValidator";

/**
 * Register a new user
 * @param req Request
 * @param res Response
 * @returns
 */
export async function registerUser(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password, role } = req.body as {
      name: string;
      email: string;
      password: string;
      role?: "super" | "admin";
    };

    // validate the user and password info
    const { error } = validateUserRegistrationInfo({ name, email, password });

    if (error != null) {
      res.status(400).json(error.details[0].message);
      return;
    }

    await connect();

    // check if the email is already registered
    const emailExists = await userModel.findOne({ email });

    if (emailExists != null) {
      res.status(400).json({ error: "Email already exists" });
      return;
    }

    // hash the password
    const salt = await bcrypt.genSalt(12);
    const passwordHashed = await bcrypt.hash(password, salt);

    // create a user object and save it to the database
    // role defaults to "admin" if not provided
    const userObject = new userModel({
      name,
      email,
      password: passwordHashed,
      role: role ?? "admin",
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
          role: userFromDb.role,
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
    user: {
      id: req.user?.id,
      name: req.user?.name,
      email: req.user?.email,
      role: req.user?.role,
    },
  });
}

/**
 * Delete a user by ID (super only)
 * @param req
 * @param res
 * @returns
 */
export async function deleteUser(req: Request, res: Response): Promise<void> {
  try {
    const userIdToDelete = req.params.id;

    if (!userIdToDelete) {
      res.status(400).json({ error: "User ID is required" });
      return;
    }

    await connect();

    // First, find the user to check their role
    const userToDelete = await userModel.findById(userIdToDelete);

    if (!userToDelete) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Prevent deletion of super admin users
    if (userToDelete.role === "super") {
      res.status(403).json({
        error:
          "Cannot delete super admin users. Super admins must be deleted directly in the database.",
      });
      return;
    }

    // Delete the user
    await userModel.findByIdAndDelete(userIdToDelete);

    res.status(200).json({ error: null, message: "User deleted successfully" });
  } catch (err) {
    // Handle invalid ObjectId format
    if ((err as Error).name === "CastError") {
      res.status(404).json({ error: "User not found" });
      return;
    }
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

/**
 * Update a user's password (Super admin only)
 * Allows super admins to reset/update the password of regular users
 * @param req
 * @param res
 * @returns
 */
export async function updateUserPasswordBySuper(
  req: Request,
  res: Response
): Promise<void> {
  try {
    // Verify the requester is a super admin (middleware handles this)
    if (!req.user?.id) {
      res
        .status(401)
        .json({ error: "Unauthorized: User ID not found in token" });
      return;
    }

    if (req.user.role !== "super") {
      res
        .status(403)
        .json({ error: "Forbidden: Super admin privileges required" });
      return;
    }

    const targetUserId = req.params.id;
    if (!targetUserId) {
      res.status(400).json({ error: "User ID is required" });
      return;
    }

    const { newPassword } = req.body as {
      newPassword: string;
    };

    // Validate the new password
    const { error } = validateAdminPasswordReset({ newPassword });

    if (error) {
      res.status(400).json({ error: error.details[0].message });
      return;
    }

    await connect();

    // Find the target user
    const targetUser = await userModel.findById(targetUserId);

    if (!targetUser) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Verify the target user is an admin (not another super)
    if (targetUser.role === "super") {
      res.status(403).json({
        error: "Cannot update password of another super admin",
      });
      return;
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(12);
    const newPasswordHashed = await bcrypt.hash(newPassword, salt);

    // Update the password
    targetUser.password = newPasswordHashed;
    await targetUser.save();

    res.status(200).json({
      error: null,
      message: `Password updated successfully for user ${targetUser.email}`,
    });
  } catch (err) {
    // Handle invalid ObjectId format
    if ((err as Error).name === "CastError") {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.status(500).send({
      error: "Error updating user password. Error: " + (err as Error).message,
    });
  }
}

/**
 * List all users (Super admin only)
 * @param req
 * @param res
 * @returns
 */
export async function listUsers(req: Request, res: Response): Promise<void> {
  try {
    await connect();

    // Fetch all users, excluding password field
    const users = await userModel
      .find()
      .select("-password")
      .sort({ registeredAt: -1 })
      .exec();

    res.status(200).json({ error: null, data: users });
  } catch (err) {
    res
      .status(500)
      .send("Error listing users. Error: " + (err as Error).message);
  }
}
