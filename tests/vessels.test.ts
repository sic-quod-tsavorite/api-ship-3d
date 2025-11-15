import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";
import fs from "fs";
import path from "path";

export default function vessels() {
  const user = {
    name: faker.person.fullName(),
    email: faker.internet.email(),
    password: "Password123!",
  };

  const vessel = {
    name: `Vessel ${faker.word.noun()}`,
    description: faker.lorem.sentence(),
  };

  let createdVesselId: string | undefined;

  test.describe("Vessel API", () => {
    test("should require auth for creating vessel", async ({ request }) => {
      const response = await request.post("/api-ship-3d/vessels", {
        multipart: {
          name: vessel.name,
          description: vessel.description,
        },
      });
      expect(response.status()).toBe(401);
    });

    test("register and login a user", async ({ request }) => {
      const reg = await request.post("/api-ship-3d/user/register", {
        data: user,
      });
      expect(reg.status()).toBe(200);

      const login = await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      expect(login.status()).toBe(200);
      const json = await login.json();
      expect(json.error).toBeNull();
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

    test("create a vessel with image and object", async ({ request }) => {
      const testFilesDir = path.join(__dirname, "testFiles");
      const imageBuffer = fs.readFileSync(
        path.join(testFilesDir, "image_test.png")
      );
      const objectBuffer = fs.readFileSync(
        path.join(testFilesDir, "object_test.glb")
      );

      // ensure logged in for this test
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      const response = await request.post("/api-ship-3d/vessels", {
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

      expect([200, 201]).toContain(response.status());
      const json = await response.json();
      expect(json._id).toBeTruthy();
      expect(json.name).toBe(vessel.name);
      expect(json.description).toBe(vessel.description);
      expect(typeof json.image).toBe("string");
      expect(typeof json.object).toBe("string");
      createdVesselId = json._id as string;
    });

    test("list vessels includes the created vessel", async ({ request }) => {
      const response = await request.get("/api-ship-3d/vessels");
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(Array.isArray(json)).toBe(true);
      const found = json.find((v: any) => v._id === createdVesselId);
      expect(found).toBeTruthy();
    });

    test("get vessel by id returns the vessel", async ({ request }) => {
      const response = await request.get(
        `/api-ship-3d/vessels/${createdVesselId}`
      );
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(json._id).toBe(createdVesselId);
    });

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
