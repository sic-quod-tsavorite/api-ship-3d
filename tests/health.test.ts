// Imports
import { test, expect } from "@playwright/test";

export default function health() {
  test("Health check", async ({ request }) => {
    const response = await request.get("/api-ship-3d/");
    const json = await response.json();

    expect(response.status()).toBe(200);
    expect(json).toEqual({ message: "Ship 3D API is running!" });
  });
}
