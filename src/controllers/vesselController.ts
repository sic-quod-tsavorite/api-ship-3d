import { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { isValidImage, isValidObject } from "../services/fileValidation";
import { vesselModel } from "../models/vesselModel";
import { connect, disconnect } from "../repository/database";
import { uploadsPaths } from "../utils/upload";
import type { VesselUpdate, VesselBody } from "../interfaces/vesselInterface";

// size limits enforced server-side
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_OBJECT_BYTES = 50 * 1024 * 1024; // 50 MB

type MulterFiles = { [fieldname: string]: Express.Multer.File[] };

export async function createVessel(req: Request, res: Response): Promise<void> {
  try {
    await connect();

    const files = req.files as
      | { [fieldname: string]: Express.Multer.File[] }
      | undefined;

    if (!files?.image.length || !files.object.length) {
      res.status(400).json({ error: "image and object files are required" });
      return;
    }
    const imageFile = files.image[0];
    const objectFile = files.object[0];

    const baseUrl = `${req.protocol}://${req.get("host")}${req.baseUrl || ""}`;

    const imageStat = fs.statSync(imageFile.path);
    const objectStat = fs.statSync(objectFile.path);
    if (imageStat.size > MAX_IMAGE_BYTES) {
      fs.unlinkSync(imageFile.path);
      fs.unlinkSync(objectFile.path);
      res.status(400).json({
        error:
          "Image file too large (max " +
          MAX_IMAGE_BYTES / (1024 * 1024) +
          "MB)",
      });
      return;
    }
    if (objectStat.size > MAX_OBJECT_BYTES) {
      fs.unlinkSync(imageFile.path);
      fs.unlinkSync(objectFile.path);
      res.status(400).json({
        error:
          "3D object file too large (max " +
          MAX_OBJECT_BYTES / (1024 * 1024) +
          "MB)",
      });
      return;
    }

    if (!(await isValidImage(imageFile.path))) {
      fs.unlinkSync(imageFile.path);
      fs.unlinkSync(objectFile.path);
      res.status(400).json({ error: "Invalid or corrupted image file" });
      return;
    }

    if (!(await isValidObject(objectFile.path, objectFile.originalname))) {
      fs.unlinkSync(imageFile.path);
      fs.unlinkSync(objectFile.path);
      res.status(400).json({ error: "Invalid or corrupted 3D object file" });
      return;
    }

    const imageUrl = `${baseUrl}/uploads/images/${imageFile.filename}`;
    const objectUrl = `${baseUrl}/uploads/objects/${objectFile.filename}`;

    const body = req.body as VesselBody;
    const { name, description } = body;
    if (!name) {
      res.status(400).json({ error: "name is required" });
      return;
    }

    const created = await vesselModel.create({
      name,
      description: description ?? "",
      image: imageUrl,
      object: objectUrl,
    });

    res.status(201).json(created);
  } catch (error: unknown) {
    console.error("Error creating vessel:", error);

    try {
      const files = req.files as
        | { [fieldname: string]: Express.Multer.File[] }
        | undefined;
      if (files?.image && files.image.length > 0) {
        fs.unlink(files.image[0].path, () => {});
      }
      if (files?.object && files.object.length > 0) {
        fs.unlink(files.object[0].path, () => {});
      }
    } catch (cleanupErr) {
      console.warn("Failed to cleanup uploaded files:", cleanupErr);
    }

    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal error",
    });
  } finally {
    await disconnect();
  }
}

function filePathFromUrl(url?: string): string | null {
  if (!url) return null;
  const idx = url.indexOf("/uploads/");
  if (idx === -1) return null;
  const rel = url.substring(idx + 9);
  return path.join(uploadsPaths.base, rel);
}

export async function listVessels(req: Request, res: Response): Promise<void> {
  try {
    await connect();
    const vessels = await vesselModel.find().sort({ registeredAt: -1 }).exec();
    res.status(200).json(vessels);
  } catch (err: unknown) {
    console.error("Error listing vessels:", err);
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : "Internal error" });
  } finally {
    await disconnect();
  }
}

export async function getVessel(req: Request, res: Response): Promise<void> {
  try {
    await connect();
    const id = req.params.id;
    const vessel = await vesselModel.findById(id).exec();
    if (!vessel) {
      res.status(404).json({ error: "Vessel not found" });
      return;
    }
    res.status(200).json(vessel);
  } catch (err: unknown) {
    console.error("Error getting vessel:", err);
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : "Internal error" });
  } finally {
    await disconnect();
  }
}

export async function updateVessel(req: Request, res: Response): Promise<void> {
  try {
    await connect();
    const id = req.params.id;
    const existing = await vesselModel.findById(id).exec();
    if (!existing) {
      res.status(404).json({ error: "Vessel not found" });
      return;
    }

    const files = req.files as
      | { [fieldname: string]: Express.Multer.File[] }
      | undefined;

    const update: VesselUpdate = {};
    const body = req.body as VesselBody;
    if (body.name) update.name = body.name;
    if (body.description) update.description = body.description;

    const baseUrl = `${req.protocol}://${req.get("host")}${req.baseUrl || ""}`;

    if (files?.image && files.image.length > 0) {
      const imageFile = files.image[0];
      const imageStat = fs.statSync(imageFile.path);
      if (imageStat.size > MAX_IMAGE_BYTES) {
        fs.unlinkSync(imageFile.path);
        res.status(400).json({ error: "Image file too large (max 10MB)" });
        return;
      }
      if (!(await isValidImage(imageFile.path))) {
        fs.unlinkSync(imageFile.path);
        res.status(400).json({ error: "Invalid image file" });
        return;
      }
      update.image = `${baseUrl}/uploads/images/${imageFile.filename}`;
      const oldImagePath = filePathFromUrl(existing.image);
      if (oldImagePath && fs.existsSync(oldImagePath))
        fs.unlinkSync(oldImagePath);
    }

    if (files?.object && files.object.length > 0) {
      const objectFile = files.object[0];
      const objectStat = fs.statSync(objectFile.path);
      if (objectStat.size > MAX_OBJECT_BYTES) {
        fs.unlinkSync(objectFile.path);
        res.status(400).json({ error: "3D object file too large (max 50MB)" });
        return;
      }
      if (!(await isValidObject(objectFile.path, objectFile.originalname))) {
        fs.unlinkSync(objectFile.path);
        res.status(400).json({ error: "Invalid 3D object file" });
        return;
      }
      update.object = `${baseUrl}/uploads/objects/${objectFile.filename}`;
      const oldObjectPath = filePathFromUrl(existing.object);
      if (oldObjectPath && fs.existsSync(oldObjectPath))
        fs.unlinkSync(oldObjectPath);
    }

    const updated = await vesselModel
      .findByIdAndUpdate(id, update, { new: true })
      .exec();
    res.status(200).json(updated);
  } catch (err: unknown) {
    console.error("Error updating vessel:", err);
    try {
      const files = req.files as MulterFiles | undefined;
      if (files?.image && files.image.length > 0)
        fs.unlink(files.image[0].path, () => {});
      if (files?.object && files.object.length > 0)
        fs.unlink(files.object[0].path, () => {});
    } catch (cleanupErr) {
      console.warn(
        "Failed to cleanup uploaded files on update error:",
        cleanupErr
      );
    }
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : "Internal error" });
  } finally {
    await disconnect();
  }
}

export async function deleteVessel(req: Request, res: Response): Promise<void> {
  try {
    await connect();
    const id = req.params.id;
    const deleted = await vesselModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      res.status(404).json({ error: "Vessel not found" });
      return;
    }

    const imagePath = filePathFromUrl(deleted.image);
    const objectPath = filePathFromUrl(deleted.object);
    try {
      if (imagePath && fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
    } catch (e) {
      console.warn("Failed to delete image file:", e);
    }
    try {
      if (objectPath && fs.existsSync(objectPath)) fs.unlinkSync(objectPath);
    } catch (e) {
      console.warn("Failed to delete object file:", e);
    }

    res.status(200).json({ error: null, message: "Vessel deleted" });
  } catch (err: unknown) {
    console.error("Error deleting vessel:", err);
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : "Internal error" });
  } finally {
    await disconnect();
  }
}
