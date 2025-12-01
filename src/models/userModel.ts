// Imports
import { Schema, model } from "mongoose";

// Project imports
import { User } from "../interfaces/userInterface";

/**
 * Define the User schema for ts
 */
const userSchema = new Schema<User>({
  name: { type: String, required: true, min: 6, max: 100 },
  email: { type: String, required: true, min: 6, max: 254, unique: true },
  password: { type: String, required: true, min: 8, max: 256 },
  role: {
    type: String,
    required: true,
    enum: ["super", "admin"],
    default: "admin",
  },
  registeredAt: { type: Date, required: true, default: Date.now },
});

export const userModel = model<User>("User", userSchema);
