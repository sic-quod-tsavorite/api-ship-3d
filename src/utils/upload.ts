// Imports
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { Request } from "express";

// Use UPLOADS_PATH from env, or fallback to projectfolder (local development)
const uploadsBase = process.env.UPLOADS_PATH
  ? path.resolve(process.env.UPLOADS_PATH)
  : path.resolve(__dirname, "..", "uploads");
const imagesDir = path.join(uploadsBase, "images");
const objectsDir = path.join(uploadsBase, "objects");

// Ensure directories exist
[uploadsBase, imagesDir, objectsDir].forEach((d) => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

const storage = multer.diskStorage({
  destination: function (_req: Request, file, cb) {
    if (file.fieldname === "image") cb(null, imagesDir);
    else cb(null, objectsDir);
  },
  filename: function (_req: Request, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = crypto.randomBytes(12).toString("hex");
    const filename = `${Date.now()}-${name}${ext}`;
    cb(null, filename);
  },
});

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype;
  if (file.fieldname === "image") {
    const allowedExt = [".png", ".jpg", ".jpeg", ".webp"];
    const allowedMime = ["image/png", "image/jpeg", "image/webp"];
    if (allowedExt.includes(ext) && allowedMime.includes(mime))
      return cb(null, true);
    return cb(new Error("Invalid image file type or mime"));
  }

  if (file.fieldname === "object") {
    const allowedExt = [".glb", ".gltf"];
    const allowedMime = [
      "model/gltf-binary",
      "model/gltf+json",
      "application/octet-stream",
      "application/json",
    ];
    if (allowedExt.includes(ext) && allowedMime.includes(mime))
      return cb(null, true);
    return cb(new Error("Invalid 3D object file type or mime"));
  }

  cb(new Error("Unknown file field"));
}

// Global limit set to 60MB; controllers will enforce per-type size checks
export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 60 * 1024 * 1024 }, // 60MB
});

export const uploadsPaths = {
  base: uploadsBase,
  images: imagesDir,
  objects: objectsDir,
};
