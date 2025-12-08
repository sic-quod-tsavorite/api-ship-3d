// Imports
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import fs from "fs";
import path from "path";

// Project imports
import { ApiResponse } from "./test.list";

type TestVessel = {
  _id: string;
  name: string;
  description: string;
  category: string;
  image: string;
  object: string;
};

export default function vessels(): void {
  // Worker-specific super user credentials (to avoid parallel conflicts)
  let superUser: {
    email: string;
    password: string;
  };

  let admin: {
    name: string;
    email: string;
    password: string;
    id?: string;
  };

  let vessel: {
    name: string;
    description: string;
    category: string;
  };

  test.describe("Vessel API", () => {
    // Register unique user per worker/browser at the start of vessel tests
    test.beforeAll(async ({ request }, testInfo) => {
      const projectName = testInfo.project.name
        .replace(/\s+/g, "-")
        .toLowerCase(); // sanitize project name
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(7);
      const nanoTime = process.hrtime()[1];

      // Use project-specific super admin to avoid parallel conflicts
      // Hash the project name to get a consistent identifier
      const projectHash = testInfo.project.name
        .split("")
        .reduce(
          (hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) | 0,
          0
        );
      const superId = Math.abs(projectHash) % 7; // Map to 0-6 range
      superUser = {
        email: `super-worker-${superId}@example.com`,
        password: "Super123!",
      };

      admin = {
        name: faker.person.fullName(),
        email: `vesseluser-${projectName}-${timestamp}-${nanoTime}-${randomId}@example.com`,
        password: "Password123!",
      };

      vessel = {
        name: `Vessel ${faker.word.noun()} ${projectName}-${timestamp}`,
        description: faker.lorem.sentence(),
        category: faker.word.adjective(),
      };

      // Login as super admin to create the test user
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const reg = await request.post("/api-ship-3d/user/register", {
        data: {
          name: admin.name,
          email: admin.email,
          password: admin.password,
          role: "admin",
        },
      });
      expect(reg.status()).toBe(200);
      const regJson = (await reg.json()) as ApiResponse;
      admin.id = String(regJson.data);

      // Logout super admin
      await request.post("/api-ship-3d/user/logout");

      // Small delay to ensure DB write completes
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    test("should require auth for creating vessel", async ({ request }) => {
      const response = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
          category: vessel.category,
        },
      });
      expect(response.status()).toBe(401);
    });

    test("should fail creating vessel without required files", async ({
      request,
    }) => {
      // ensure logged in for this test
      await request.post("/api-ship-3d/user/login", {
        data: { email: admin.email, password: admin.password },
      });
      const response = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
          category: vessel.category,
        },
      });
      expect([400, 500]).toContain(response.status());
    });

    test("create, list, get, update, and delete a vessel", async ({
      request,
    }) => {
      const testFilesDir = path.join(__dirname, "testFiles");
      const imageBuffer = fs.readFileSync(
        path.join(testFilesDir, "image_test.png")
      );
      const objectBuffer = fs.readFileSync(
        path.join(testFilesDir, "object_test.glb")
      );

      // LOGIN regular admin user
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: admin.email, password: admin.password },
      });
      expect(loginResponse.status()).toBe(200);

      // CREATE vessel
      const createResponse = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
          category: vessel.category,
          image: {
            name: "image_test.png",
            mimeType: "image/png",
            buffer: imageBuffer,
          },
          object: {
            name: "object_test.glb",
            mimeType: "model/gltf-binary",
            buffer: objectBuffer,
          },
        },
      });

      expect([200, 201]).toContain(createResponse.status());
      const createdVessel = (await createResponse.json()) as TestVessel;
      expect(createdVessel._id).toBeTruthy();
      expect(createdVessel.name).toBe(vessel.name);
      expect(createdVessel.description).toBe(vessel.description);
      expect(createdVessel.category).toBe(vessel.category);
      expect(typeof createdVessel.image).toBe("string");
      expect(typeof createdVessel.object).toBe("string");
      const createdVesselId = createdVessel._id;

      // LIST vessels
      const listResponse = await request.get("/api-ship-3d/vessels");
      expect(listResponse.status()).toBe(200);
      const vessels = (await listResponse.json()) as TestVessel[];
      expect(Array.isArray(vessels)).toBe(true);
      const found = vessels.find((v) => v._id === createdVesselId);
      expect(found).toBeTruthy();

      // Small delay to ensure MongoDB write consistency
      await new Promise((resolve) => setTimeout(resolve, 50));

      // GET vessel by id
      const getResponse = await request.get(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(getResponse.status()).toBe(200);
      const fetchedVessel = (await getResponse.json()) as TestVessel;
      expect(fetchedVessel._id).toBe(createdVesselId);

      // UPDATE vessel (this should delete old files and upload new ones)
      const updated = {
        name: `${vessel.name} Updated`,
        description: `${vessel.description} Updated`,
        category: "Updated Category",
      };

      const newImageBuffer = fs.readFileSync(
        path.join(testFilesDir, "image_test.png")
      );
      const newObjectBuffer = fs.readFileSync(
        path.join(testFilesDir, "object_test.glb")
      );

      const updateResponse = await request.put(
        `/api-ship-3d/vessels/${createdVesselId}`,
        {
          multipart: {
            ...updated,
            image: {
              name: "image_updated.png",
              mimeType: "image/png",
              buffer: newImageBuffer,
            },
            object: {
              name: "object_updated.glb",
              mimeType: "model/gltf-binary",
              buffer: newObjectBuffer,
            },
          },
        }
      );
      expect(updateResponse.status()).toBe(200);
      const updatedVessel = (await updateResponse.json()) as TestVessel;
      expect(updatedVessel.name).toBe(updated.name);
      expect(updatedVessel.description).toBe(updated.description);
      expect(updatedVessel.category).toBe(updated.category);

      // VERIFY old files are deleted - the old image and object URLs should now return 404
      const oldImageUrl = createdVessel.image.replace(
        /^.*\/api-ship-3d/,
        "/api-ship-3d"
      );
      const oldObjectUrl = createdVessel.object.replace(
        /^.*\/api-ship-3d/,
        "/api-ship-3d"
      );

      const oldImageResponse = await request.get(oldImageUrl);
      expect(oldImageResponse.status()).toBe(404);

      const oldObjectResponse = await request.get(oldObjectUrl);
      expect(oldObjectResponse.status()).toBe(404);

      // VERIFY new files exist
      const newImageUrl = updatedVessel.image.replace(
        /^.*\/api-ship-3d/,
        "/api-ship-3d"
      );
      const newObjectUrl = updatedVessel.object.replace(
        /^.*\/api-ship-3d/,
        "/api-ship-3d"
      );

      const newImageResponse = await request.get(newImageUrl);
      expect(newImageResponse.status()).toBe(200);

      const newObjectResponse = await request.get(newObjectUrl);
      expect(newObjectResponse.status()).toBe(200);

      // DELETE vessel (this should also delete the associated image and object files)
      const deleteResponse = await request.delete(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(deleteResponse.status()).toBe(200);
      const deleteJson = (await deleteResponse.json()) as ApiResponse;
      expect(deleteJson.error).toBeNull();
      expect(deleteJson.message).toBe("Vessel deleted");

      // VERIFY deletion
      const get404Response = await request.get(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(get404Response.status()).toBe(404);

      // VERIFY files are deleted - attempting to access them should fail
      const imageUrl = createdVessel.image.replace(
        /^.*\/api-ship-3d/,
        "/api-ship-3d"
      );
      const objectUrl = createdVessel.object.replace(
        /^.*\/api-ship-3d/,
        "/api-ship-3d"
      );

      const imageResponse = await request.get(imageUrl);
      expect(imageResponse.status()).toBe(404);

      const objectResponse = await request.get(objectUrl);
      expect(objectResponse.status()).toBe(404);

      // Logout vessel user
      await request.post("/api-ship-3d/user/logout");

      // DELETE test user (cleanup) - login as super admin first
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const deleteUserResponse = await request.delete(
        `/api-ship-3d/user/${admin.id}`
      );
      expect(deleteUserResponse.status()).toBe(200);
      const deleteUserJson = (await deleteUserResponse.json()) as ApiResponse;
      expect(deleteUserJson.error).toBeNull();
      expect(deleteUserJson.message).toBe("User deleted successfully");
    });
  });
}
