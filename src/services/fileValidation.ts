import fs from "fs/promises";
import path from "path";

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const JPEG_SIG_START = Buffer.from([0xff, 0xd8]);

export async function isValidImage(filePath: string): Promise<boolean> {
  try {
    const buf = await fs.readFile(filePath);
    if (buf.length < 12) return false;

    if (buf.subarray(0, 4).equals(PNG_SIG)) return true;
    if (buf.subarray(0, 2).equals(JPEG_SIG_START)) return true;
    if (buf.subarray(0, 4).toString("ascii") === "GIF8") return true;
    if (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    )
      return true;

    return false;
  } catch (e) {
    console.warn("Image validation failed:", e);
    return false;
  }
}

export async function isValidObject(
  filePath: string,
  originalName: string
): Promise<boolean> {
  try {
    const ext = path.extname(originalName).toLowerCase();
    const buf = await fs.readFile(filePath);

    try {
      type ValidationIssues = { numErrors?: number; [k: string]: unknown };
      type ValidationReport = { issues?: ValidationIssues } | null;

      const gltfValidator = (await import("gltf-validator")) as unknown as {
        validateBytes: (
          bytes: Uint8Array,
          options?: { maxIssues?: number }
        ) => Promise<ValidationReport>;
      };

      const u8 = new Uint8Array(buf);
      const report = await gltfValidator.validateBytes(u8, { maxIssues: 1000 });

      if (report?.issues?.numErrors === 0) {
        return true;
      }

      console.warn("gltf-validator reported issues:", report?.issues);
      return false;
    } catch (_e) {
      if (ext === ".glb") {
        if (buf.length < 4) return false;
        const magic = buf.subarray(0, 4).toString("ascii");
        return magic === "glTF";
      }
      if (ext === ".gltf") {
        const text = buf.toString("utf8");
        try {
          const parsed: unknown = JSON.parse(text);

          const hasAsset =
            typeof parsed === "object" &&
            parsed !== null &&
            "asset" in (parsed as Record<string, unknown>);

          return !!hasAsset;
        } catch (_err) {
          return false;
        }
      }
      return false;
    }
  } catch (e) {
    console.warn("Object validation failed:", e);
    return false;
  }
}
