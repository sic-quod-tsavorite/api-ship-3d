// Imports
import Joi, { ValidationResult } from "joi";

// Project imports
import { User } from "../interfaces/userInterface";

/**
 * Validate user registration info (name, email, password)
 * @param data
 * @returns
 */
export function validateUserRegistrationInfo(data: {
  name: string;
  email: string;
  password: string;
  role?: string;
}): ValidationResult {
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
    role: Joi.string().valid("super", "admin").optional(),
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

/**
 * Validate password update info (currentPassword, newPassword)
 * @param data
 * @returns
 */
export function validatePasswordUpdate(data: {
  currentPassword: string;
  newPassword: string;
}): ValidationResult {
  const schema = Joi.object({
    currentPassword: Joi.string().min(8).max(70).required(),
    newPassword: Joi.string()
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
 * Validate user password reset by super admin (newPassword only)
 * @param data
 * @returns
 */
export function validateAdminPasswordReset(data: {
  newPassword: string;
}): ValidationResult {
  const schema = Joi.object({
    newPassword: Joi.string()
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
