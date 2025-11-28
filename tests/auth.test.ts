// Imports
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";

// Project imports
import { ApiResponse } from "./test.list";

export default function auth(): void {
  // Generate unique user per worker/browser using test info
  let user: {
    name: string;
    email: string;
    password: string;
  };

  test.beforeAll(({}, testInfo) => {
    const projectName = testInfo.project.name
      .replace(/\s+/g, "-")
      .toLowerCase(); // sanitize project name
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(7);
    // Add process.hrtime for extra uniqueness
    const nanoTime = process.hrtime()[1];

    user = {
      name: faker.person.fullName(),
      email: `testuser-${projectName}-${timestamp}-${nanoTime}-${randomId}@example.com`,
      password: "Password123!",
    };
  });

  test.describe("User Registration", () => {
    // Test case: should fail with an invalid email
    test("should fail with an invalid email", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: user.name,
          email: "not-an-email",
          password: user.password,
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json).toContain('"email" must be a valid email');
    });

    // Test case: should fail with a password with no lowercase letter
    test("should fail with a password with no lowercase letter", async ({
      request,
    }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: user.name,
          email: user.email,
          password: "PASSWORD123!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should fail with a password with no uppercase letter
    test("should fail with a password with no uppercase letter", async ({
      request,
    }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: user.name,
          email: user.email,
          password: "password123!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should fail with a password with no number
    test("should fail with a password with no number", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: user.name,
          email: user.email,
          password: "Password!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should fail with a password with no symbol
    test("should fail with a password with no symbol", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: user.name,
          email: user.email,
          password: "Password123",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should register a user successfully
    test("should register a user successfully", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: user,
      });
      expect(response.status()).toBe(200);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();
    });

    // Test case: should fail to register a user with an existing email
    test("should fail to register a user with an existing email", async ({
      request,
    }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: user,
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Email already exists");
    });
  });

  // Test for user login
  test.describe("User Login", () => {
    // Test case: should fail with wrong email
    test("should fail with wrong email", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/login", {
        data: {
          email: "wrong@email.com",
          password: user.password,
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Email or password is incorrect");
    });

    // Test case: should fail with wrong password
    test("should fail with wrong password", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/login", {
        data: {
          email: user.email,
          password: "wrongpassword",
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Email or password is incorrect");
    });

    // Test case: should login a user successfully and delete the user
    test("should login successfully", async ({ request }) => {
      // Login
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      expect(loginResponse.status()).toBe(200);
      const loginJson = (await loginResponse.json()) as ApiResponse;
      expect(loginJson.error).toBeNull();
    });
  });

  // Test for password update
  test.describe("User Password Update", () => {
    // Test case: should fail without authentication
    test("should fail without authentication", async ({ request }) => {
      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: user.password,
          newPassword: "NewPassword123!",
        },
      });
      expect(response.status()).toBe(401);
    });

    // Test case: should fail with incorrect current password
    test("should fail with incorrect current password", async ({ request }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: "WrongPassword123!",
          newPassword: "NewPassword123!",
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Current password is incorrect");
    });

    // Test case: should fail with new password same as current
    test("should fail with new password same as current", async ({
      request,
    }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: user.password,
          newPassword: user.password,
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe(
        "New password must be different from current password"
      );
    });

    // Test case: should fail with invalid new password (no uppercase)
    test("should fail with invalid new password (no uppercase)", async ({
      request,
    }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: user.password,
          newPassword: "newpassword123!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should fail with invalid new password (no lowercase)
    test("should fail with invalid new password (no lowercase)", async ({
      request,
    }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: user.password,
          newPassword: "NEWPASSWORD123!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should fail with invalid new password (no number)
    test("should fail with invalid new password (no number)", async ({
      request,
    }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: user.password,
          newPassword: "NewPassword!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should fail with invalid new password (no symbol)
    test("should fail with invalid new password (no symbol)", async ({
      request,
    }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: user.password,
          newPassword: "NewPassword123",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: should update password successfully
    test("should update password successfully", async ({ request }) => {
      const newPassword = "NewPassword123!";

      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      // Update password
      const updateResponse = await request.put(
        "/api-ship-3d/user/update-password",
        {
          data: {
            currentPassword: user.password,
            newPassword: newPassword,
          },
        }
      );
      expect(updateResponse.status()).toBe(200);
      const updateJson = (await updateResponse.json()) as ApiResponse;
      expect(updateJson.error).toBeNull();
      expect(updateJson.message).toBe("Password updated successfully");

      // Logout
      await request.post("/api-ship-3d/user/logout");

      // Try to login with old password (should fail)
      const oldPasswordLogin = await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      expect(oldPasswordLogin.status()).toBe(400);

      // Try to login with new password (should succeed)
      const newPasswordLogin = await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: newPassword },
      });
      expect(newPasswordLogin.status()).toBe(200);
      const loginJson = (await newPasswordLogin.json()) as ApiResponse;
      expect(loginJson.error).toBeNull();

      // Update user password back for cleanup
      user.password = newPassword;
    });

    // Test case: should delete the user successfully
    test("should delete the user successfully", async ({ request }) => {
      // Login
      await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });

      // Delete user (should send cookie)
      const deleteResponse = await request.delete("/api-ship-3d/user/delete");
      expect(deleteResponse.status()).toBe(200);
      const deleteJson = (await deleteResponse.json()) as ApiResponse;
      expect(deleteJson.error).toBeNull();
      expect(deleteJson.message).toBe("User deleted successfully");
    });
  });
}
