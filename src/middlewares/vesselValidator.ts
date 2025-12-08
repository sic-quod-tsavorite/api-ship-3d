// Imports
import { Request, Response, NextFunction } from "express";
import Joi from "joi";

const vesselSchema = Joi.object({
  name: Joi.string().min(1).max(200).required(),
  description: Joi.string().allow("", null).max(2000),
  category: Joi.string().allow("", null).max(200),
});

export function validateVessel(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { error } = vesselSchema.validate(req.body);
  if (error) {
    res
      .status(400)
      .json({ error: error.details.map((d) => d.message).join(", ") });
    return;
  }

  const files = req.files as
    | { [fieldname: string]: Express.Multer.File[] }
    | undefined;
  if (!files?.image.length || !files.object.length) {
    res
      .status(400)
      .json({ error: "Both 'image' and 'object' files are required" });
    return;
  }

  next();
}
