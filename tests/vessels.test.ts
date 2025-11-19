import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import fs from "fs";
import path from "path";

export default function vessels() {
  let user: {
    name: string;
    email: string;
    password: string;
  };

  let vessel: {
    name: string;
    description: string;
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

      user = {
        name: faker.person.fullName(),
        email: `vesseluser-${projectName}-${timestamp}-${nanoTime}-${randomId}@example.com`,
        password: "Password123!",
      };

      vessel = {
        name: `Vessel ${faker.word.noun()} ${projectName}-${timestamp}`,
        description: faker.lorem.sentence(),
      };

      const reg = await request.post("/api-ship-3d/user/register", {
        data: user,
      });
      expect(reg.status()).toBe(200);

      // Small delay to ensure DB write completes
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    test("should require auth for creating vessel", async ({ request }) => {
      const response = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
        },
      });
      expect(response.status()).toBe(401);
    });

    test("should fail creating vessel without required files", async ({
      request,
    }) => {
      // ensure logged in for this test
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      const response = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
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

      // LOGIN user
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      expect(loginResponse.status()).toBe(200);

      // CREATE vessel
      const createResponse = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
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
      const createdVessel = await createResponse.json();
      expect(createdVessel._id).toBeTruthy();
      expect(createdVessel.name).toBe(vessel.name);
      expect(createdVessel.description).toBe(vessel.description);
      expect(typeof createdVessel.image).toBe("string");
      expect(typeof createdVessel.object).toBe("string");
      const createdVesselId = createdVessel._id as string;

      // LIST vessels
      const listResponse = await request.get("/api-ship-3d/vessels");
      expect(listResponse.status()).toBe(200);
      const vessels = await listResponse.json();
      expect(Array.isArray(vessels)).toBe(true);
      const found = vessels.find((v: any) => v._id === createdVesselId);
      expect(found).toBeTruthy();

      // Small delay to ensure MongoDB write consistency
      await new Promise((resolve) => setTimeout(resolve, 50));

      // GET vessel by id
      const getResponse = await request.get(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(getResponse.status()).toBe(200);
      const fetchedVessel = await getResponse.json();
      expect(fetchedVessel._id).toBe(createdVesselId);

    test("update vessel name and description", async ({ request }) => {
      const updated = {
        name: `${vessel.name} Updated`,
        description: `${vessel.description} Updated`,
      };

      // ensure logged in for this test
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      const response = await request.put(
        `/api-ship-3d/vessels/${createdVesselId}`,
        {
          multipart: updated,
        }
      );
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(json.name).toBe(updated.name);
      expect(json.description).toBe(updated.description);
    });

    test("delete vessel", async ({ request }) => {
      // ensure logged in for this test
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      const response = await request.delete(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(json.error).toBeNull();
      expect(json.message).toBe("Vessel deleted");
    });

    test("get deleted vessel returns 404", async ({ request }) => {
      const response = await request.get(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(response.status()).toBe(404);
    });
  });
}
