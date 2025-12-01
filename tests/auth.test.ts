// Imports
import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";

// Project imports
import { ApiResponse } from "./test.list";

export default function auth(): void {
  // Worker-specific super admin user credentials (to avoid parallel conflicts)
  let superUser: {
    email: string;
    password: string;
  };

  // Generate unique regular user per worker/browser using test info
  let adminUser: {
    name: string;
    email: string;
    password: string;
    id?: string;
  };

  let secondUser: {
    name: string;
    email: string;
    password: string;
    id?: string;
  };

  test.beforeAll(({}, testInfo) => {
    const projectName = testInfo.project.name
      .replace(/\s+/g, "-")
      .toLowerCase(); // sanitize project name
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(7);
    // Add process.hrtime for extra uniqueness
    const nanoTime = process.hrtime()[1];

    // Use project-specific super admin to avoid parallel conflicts
    // Hash the project name to get a consistent identifier
    const projectHash = testInfo.project.name
      .split("")
      .reduce((hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) | 0, 0);
    const superId = Math.abs(projectHash) % 7; // Map to 0-6 range
    superUser = {
      email: `super-worker-${superId}@example.com`,
      password: "Super123!",
    };

    adminUser = {
      name: faker.person.fullName(),
      email: `testuser-${projectName}-${timestamp}-${nanoTime}-${randomId}@example.com`,
      password: "Password123!",
    };

    secondUser = {
      name: faker.person.fullName(),
      email: `testuser2-${projectName}-${timestamp}-${nanoTime}-${randomId}@example.com`,
      password: "Password456!",
    };
  });

  test.describe("User Registration (Super Admin Only)", () => {
    // Test case: should fail without authentication
    test("should fail without authentication", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: adminUser.name,
          email: adminUser.email,
          password: adminUser.password,
        },
      });
      expect(response.status()).toBe(401);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Access denied");
    });

    // Test case: should fail with non-super user
    test("should fail when non-super tries to create user", async ({
      request,
    }) => {
      // First, create a regular user as super
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const createResponse = await request.post("/api-ship-3d/user/register", {
        data: {
          name: adminUser.name,
          email: adminUser.email,
          password: adminUser.password,
          role: "admin",
        },
      });
      expect(createResponse.status()).toBe(200);
      const createJson = (await createResponse.json()) as ApiResponse;
      adminUser.id = String(createJson.data);

      // Logout super user
      await request.post("/api-ship-3d/user/logout");

      // Login as regular admin user
      await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });

      // Try to create another user (should fail)
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Another User",
          email: "another@example.com",
          password: "AnotherP@ss123",
        },
      });
      expect(response.status()).toBe(403);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Forbidden: Higher admin privileges required");

      // Logout regular user
      await request.post("/api-ship-3d/user/logout");
    });

    // Test case: super admin should fail with invalid email
    test("super admin should fail with invalid email", async ({ request }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Test User",
          email: "not-an-email",
          password: "Password123!",
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json).toContain('"email" must be a valid email');
    });

    // Test case: super admin should fail with password with no lowercase letter
    test("super admin should fail with password with no lowercase letter", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Test User",
          email: "test@example.com",
          password: "PASSWORD123!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: super admin should fail with password with no uppercase letter
    test("super admin should fail with password with no uppercase letter", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Test User",
          email: "test@example.com",
          password: "password123!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: super admin should fail with password with no number
    test("super admin should fail with password with no number", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Test User",
          email: "test@example.com",
          password: "Password!",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: super admin should fail with password with no symbol
    test("super admin should fail with password with no symbol", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Test User",
          email: "test@example.com",
          password: "Password123",
        },
      });
      expect(response.status()).toBe(400);
    });

    // Test case: super admin should register a user successfully
    test("super admin should register a user successfully", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: secondUser.name,
          email: secondUser.email,
          password: secondUser.password,
          role: "admin",
        },
      });
      expect(response.status()).toBe(200);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();
      secondUser.id = String(json.data);
    });

    // Test case: super admin should fail to register user with existing email
    test("super admin should fail to register user with existing email", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: adminUser.name,
          email: adminUser.email,
          password: adminUser.password,
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Email already exists");
    });

    // Test case: super admin can create another super user
    test("super admin can create another super user", async ({ request }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const newSuperEmail = `super-${Date.now()}@example.com`;
      const response = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "New Super",
          email: newSuperEmail,
          password: "SuperPass123!",
          role: "super",
        },
      });
      expect(response.status()).toBe(200);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();

      // Clean up - delete the created super admin
      await request.delete(`/api-ship-3d/user/${String(json.data)}`);
    });
  });

  // Test for user login
  test.describe("User Login", () => {
    // Test case: should fail with wrong email
    test("should fail with wrong email", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/login", {
        data: {
          email: "wrong@email.com",
          password: adminUser.password,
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
          email: adminUser.email,
          password: "wrongpassword",
        },
      });
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Email or password is incorrect");
    });

    // Test case: regular admin user should login successfully
    test("regular admin user should login successfully", async ({
      request,
    }) => {
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });
      expect(loginResponse.status()).toBe(200);
      const loginJson = (await loginResponse.json()) as ApiResponse;
      expect(loginJson.error).toBeNull();
    });

    // Test case: super admin user should login successfully
    test("super admin user should login successfully", async ({ request }) => {
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });
      expect(loginResponse.status()).toBe(200);
      const loginJson = (await loginResponse.json()) as ApiResponse;
      expect(loginJson.error).toBeNull();
    });
  });

  // Test for check auth
  test.describe("Check Authentication", () => {
    // Test case: should return admin role for regular admin user
    test("should return user role for regular user", async ({ request }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });

      const response = await request.get("/api-ship-3d/user/check-auth");
      expect(response.status()).toBe(200);
      const json = (await response.json()) as {
        isAuthenticated: boolean;
        user: { id: string; name: string; email: string; role: string };
      };
      expect(json.isAuthenticated).toBe(true);
      expect(json.user.role).toBe("admin");
      expect(json.user.email).toBe(adminUser.email);
    });

    // Test case: should return super role for super user
    test("should return super role for super user", async ({ request }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.get("/api-ship-3d/user/check-auth");
      expect(response.status()).toBe(200);
      const json = (await response.json()) as {
        isAuthenticated: boolean;
        user: { id: string; name: string; email: string; role: string };
      };
      expect(json.isAuthenticated).toBe(true);
      expect(json.user.role).toBe("super");
      expect(json.user.email).toBe(superUser.email);
    });
  });

  // Test for list users (Super admin only)
  test.describe("List Users (Super Only)", () => {
    // Test case: should fail without authentication
    test("should fail without authentication", async ({ request }) => {
      const response = await request.get("/api-ship-3d/users");
      expect(response.status()).toBe(401);
    });

    // Test case: should fail when non-super tries to list users
    test("should fail when non-super tries to list users", async ({
      request,
    }) => {
      // Login as regular admin user
      await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });

      // Try to list users (should fail)
      const response = await request.get("/api-ship-3d/users");
      expect(response.status()).toBe(403);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Forbidden: Higher admin privileges required");
    });

    // Test case: super admin should list all users successfully
    test("super admin should list all users successfully", async ({
      request,
    }) => {
      // Login as super admin
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      // List users
      const response = await request.get("/api-ship-3d/users");
      expect(response.status()).toBe(200);
      const json = (await response.json()) as {
        error: null;
        data: Array<{
          _id: string;
          name: string;
          email: string;
          role: string;
          registeredAt: string;
          password?: string;
        }>;
      };
      expect(json.error).toBeNull();
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data.length).toBeGreaterThan(0);

      // Verify passwords are not included in response
      json.data.forEach((user) => {
        expect(user.password).toBeUndefined();
        expect(user._id).toBeTruthy();
        expect(user.email).toBeTruthy();
        expect(user.role).toBeTruthy();
        expect(["super", "admin"]).toContain(user.role);
      });

      // Verify our test users are in the list
      const adminUserInList = json.data.find(
        (u) => u.email === adminUser.email
      );
      expect(adminUserInList).toBeTruthy();
      expect(adminUserInList?.role).toBe("admin");
      expect(adminUserInList?.name).toBe(adminUser.name);

      const superUserInList = json.data.find(
        (u) => u.email === superUser.email
      );
      expect(superUserInList).toBeTruthy();
      expect(superUserInList?.role).toBe("super");
    });
  });

  // Test for password update
  test.describe("User Password Update", () => {
    // Test case: should fail without authentication
    test("should fail without authentication", async ({ request }) => {
      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: adminUser.password,
          newPassword: "NewPassword123!",
        },
      });
      expect(response.status()).toBe(401);
    });

    // Test case: should fail with incorrect current password
    test("should fail with incorrect current password", async ({ request }) => {
      // Login first
      await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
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
        data: { email: adminUser.email, password: adminUser.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: adminUser.password,
          newPassword: adminUser.password,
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
        data: { email: adminUser.email, password: adminUser.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: adminUser.password,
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
        data: { email: adminUser.email, password: adminUser.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: adminUser.password,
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
        data: { email: adminUser.email, password: adminUser.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: adminUser.password,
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
        data: { email: adminUser.email, password: adminUser.password },
      });

      const response = await request.put("/api-ship-3d/user/update-password", {
        data: {
          currentPassword: adminUser.password,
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
        data: { email: adminUser.email, password: adminUser.password },
      });

      // Update password
      const updateResponse = await request.put(
        "/api-ship-3d/user/update-password",
        {
          data: {
            currentPassword: adminUser.password,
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
        data: { email: adminUser.email, password: adminUser.password },
      });
      expect(oldPasswordLogin.status()).toBe(400);

      // Try to login with new password (should succeed)
      const newPasswordLogin = await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: newPassword },
      });
      expect(newPasswordLogin.status()).toBe(200);
      const loginJson = (await newPasswordLogin.json()) as ApiResponse;
      expect(loginJson.error).toBeNull();

      // Update user password back for cleanup
      adminUser.password = newPassword;
    });

    // Test case: super admin can also update their password
    test("super admin can also update their password", async ({ request }) => {
      // Create a temporary super user to avoid conflicts with shared super admin
      const tempSuperEmail = `temp-super-${Date.now()}-${Math.random()}@example.com`;
      const tempSuperPassword = "TempSuper123!";
      const newSuperPassword = "NewSuper123!";

      // Login as main super admin to create temp super admin
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      // Create temporary super user
      const createResponse = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Temporary Super",
          email: tempSuperEmail,
          password: tempSuperPassword,
          role: "super",
        },
      });
      expect(createResponse.status()).toBe(200);
      const createJson = (await createResponse.json()) as ApiResponse;
      const tempSuperId = String(createJson.data);

      // Logout main super admin
      await request.post("/api-ship-3d/user/logout");

      // Login as temp super admin
      await request.post("/api-ship-3d/user/login", {
        data: { email: tempSuperEmail, password: tempSuperPassword },
      });

      // Update password
      const updateResponse = await request.put(
        "/api-ship-3d/user/update-password",
        {
          data: {
            currentPassword: tempSuperPassword,
            newPassword: newSuperPassword,
          },
        }
      );
      expect(updateResponse.status()).toBe(200);
      const updateJson = (await updateResponse.json()) as ApiResponse;
      expect(updateJson.error).toBeNull();

      // Logout
      await request.post("/api-ship-3d/user/logout");

      // Login with new password (verify password was changed)
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: tempSuperEmail, password: newSuperPassword },
      });
      expect(loginResponse.status()).toBe(200);

      // Cleanup - login as main super admin and delete temp super admin
      await request.post("/api-ship-3d/user/logout");
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });
      await request.delete(`/api-ship-3d/user/${tempSuperId}`);
    });
  });

  // Test for super admin updating admin user password
  test.describe("Super Admin Update Admin User Password", () => {
    // Test case: should fail without authentication
    test("should fail without authentication", async ({ request }) => {
      const response = await request.put(
        `/api-ship-3d/user/${adminUser.id}/password`,
        {
          data: {
            newPassword: "NewPassword123!",
          },
        }
      );
      expect(response.status()).toBe(401);
    });

    // Test case: should fail when non-super tries to update another user's password
    test("should fail when non-super tries to update another user's password", async ({
      request,
    }) => {
      // Login as regular admin user
      await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });

      // Try to update another user's password (should fail)
      const response = await request.put(
        `/api-ship-3d/user/${secondUser.id}/password`,
        {
          data: {
            newPassword: "NewPassword123!",
          },
        }
      );
      expect(response.status()).toBe(403);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Forbidden: Higher admin privileges required");
    });

    // Test case: should fail with invalid user ID
    test("should fail with invalid user ID", async ({ request }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.put(
        "/api-ship-3d/user/invaliduserid123/password",
        {
          data: {
            newPassword: "NewPassword123!",
          },
        }
      );
      expect(response.status()).toBe(404);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("User not found");
    });

    // Test case: should fail with invalid new password (no uppercase)
    test("should fail with invalid new password (no uppercase)", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.put(
        `/api-ship-3d/user/${adminUser.id}/password`,
        {
          data: {
            newPassword: "newpassword123!",
          },
        }
      );
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeTruthy();
    });

    // Test case: should fail with invalid new password (no lowercase)
    test("should fail with invalid new password (no lowercase)", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.put(
        `/api-ship-3d/user/${adminUser.id}/password`,
        {
          data: {
            newPassword: "NEWPASSWORD123!",
          },
        }
      );
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeTruthy();
    });

    // Test case: should fail with invalid new password (no number)
    test("should fail with invalid new password (no number)", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.put(
        `/api-ship-3d/user/${adminUser.id}/password`,
        {
          data: {
            newPassword: "NewPassword!",
          },
        }
      );
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeTruthy();
    });

    // Test case: should fail with invalid new password (no symbol)
    test("should fail with invalid new password (no symbol)", async ({
      request,
    }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.put(
        `/api-ship-3d/user/${adminUser.id}/password`,
        {
          data: {
            newPassword: "NewPassword123",
          },
        }
      );
      expect(response.status()).toBe(400);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBeTruthy();
    });

    // Test case: should fail when trying to update another super admin's password
    test("should fail when trying to update another super admin's password", async ({
      request,
    }) => {
      // Create a temporary super user
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const tempSuperEmail = `temp-super-${Date.now()}-${Math.random()}@example.com`;
      const createResponse = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Temp Super Admin",
          email: tempSuperEmail,
          password: "TempSuper123!",
          role: "super",
        },
      });
      expect(createResponse.status()).toBe(200);
      const createJson = (await createResponse.json()) as ApiResponse;
      const tempSuperId = String(createJson.data);

      // Try to update the temporary super admin's password (should fail)
      const updateResponse = await request.put(
        `/api-ship-3d/user/${tempSuperId}/password`,
        {
          data: {
            newPassword: "NewTempSuper123!",
          },
        }
      );
      expect(updateResponse.status()).toBe(403);
      const updateJson = (await updateResponse.json()) as ApiResponse;
      expect(updateJson.error).toBe(
        "Cannot update password of another super admin"
      );

      // Cleanup - delete temp super user
      await request.delete(`/api-ship-3d/user/${tempSuperId}`);
    });

    // Test case: super admin should successfully update admin user's password
    test("super admin should successfully update admin user's password", async ({
      request,
    }) => {
      const newPassword = "UpdatedPassword123!";

      // Login as super admin
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      // Update the admin user's password
      const updateResponse = await request.put(
        `/api-ship-3d/user/${adminUser.id}/password`,
        {
          data: {
            newPassword: newPassword,
          },
        }
      );
      expect(updateResponse.status()).toBe(200);
      const updateJson = (await updateResponse.json()) as ApiResponse;
      expect(updateJson.error).toBeNull();
      expect(updateJson.message).toContain("Password updated successfully");
      expect(updateJson.message).toContain(adminUser.email);

      // Logout super admin
      await request.post("/api-ship-3d/user/logout");

      // Verify the admin user can login with the new password
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: newPassword },
      });
      expect(loginResponse.status()).toBe(200);
      const loginJson = (await loginResponse.json()) as ApiResponse;
      expect(loginJson.error).toBeNull();

      // Verify the admin user cannot login with the old password
      await request.post("/api-ship-3d/user/logout");
      const oldLoginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });
      expect(oldLoginResponse.status()).toBe(400);

      // Update adminUser.password for subsequent tests
      adminUser.password = newPassword;
    });
  });

  // Test for user deletion (Super only)
  test.describe("User Deletion (Super Only)", () => {
    // Test case: should fail without authentication
    test("should fail without authentication", async ({ request }) => {
      const response = await request.delete(
        `/api-ship-3d/user/${adminUser.id}`
      );
      expect(response.status()).toBe(401);
    });

    // Test case: should fail when non-super tries to delete user
    test("should fail when non-super tries to delete user", async ({
      request,
    }) => {
      // Login as regular admin user
      await request.post("/api-ship-3d/user/login", {
        data: { email: adminUser.email, password: adminUser.password },
      });

      // Try to delete another user (should fail)
      const response = await request.delete(
        `/api-ship-3d/user/${secondUser.id}`
      );
      expect(response.status()).toBe(403);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("Forbidden: Higher admin privileges required");
    });

    // Test case: should fail with invalid user ID
    test("should fail with invalid user ID", async ({ request }) => {
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const response = await request.delete(
        "/api-ship-3d/user/invaliduserid123"
      );
      expect(response.status()).toBe(404);
      const json = (await response.json()) as ApiResponse;
      expect(json.error).toBe("User not found");
    });

    // Test case: should fail when trying to delete another super admin
    test("should fail when trying to delete another super admin", async ({
      request,
    }) => {
      // Create a temporary super user
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const tempSuperEmail = `temp-super-delete-${Date.now()}-${Math.random()}@example.com`;
      const createResponse = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Temp Super Admin for Delete Test",
          email: tempSuperEmail,
          password: "TempSuper123!",
          role: "super",
        },
      });
      expect(createResponse.status()).toBe(200);
      const createJson = (await createResponse.json()) as ApiResponse;
      const tempSuperId = String(createJson.data);

      // Try to delete the temporary super admin (should fail)
      const deleteResponse = await request.delete(
        `/api-ship-3d/user/${tempSuperId}`
      );
      expect(deleteResponse.status()).toBe(403);
      const deleteJson = (await deleteResponse.json()) as ApiResponse;
      expect(deleteJson.error).toBe(
        "Cannot delete super admin users. Super admins must be deleted directly in the database."
      );

      // Verify the super admin user still exists by logging in with it
      await request.post("/api-ship-3d/user/logout");
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: tempSuperEmail, password: "TempSuper123!" },
      });
      expect(loginResponse.status()).toBe(200);

      // Note: We cannot delete this temp super user via API, it will remain in the test database
      // In a real scenario, this would be cleaned up directly in the database
    });

    // Test case: should fail when super admin tries to delete themselves
    test("should fail when super admin tries to delete themselves", async ({
      request,
    }) => {
      // Create a temporary super user for this test
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      const selfDeleteSuperEmail = `temp-super-self-${Date.now()}-${Math.random()}@example.com`;
      const createResponse = await request.post("/api-ship-3d/user/register", {
        data: {
          name: "Temp Super Admin for Self Delete Test",
          email: selfDeleteSuperEmail,
          password: "TempSuper123!",
          role: "super",
        },
      });
      expect(createResponse.status()).toBe(200);
      const createJson = (await createResponse.json()) as ApiResponse;
      const tempSuperId = String(createJson.data);

      // Logout and login as the newly created super admin
      await request.post("/api-ship-3d/user/logout");
      await request.post("/api-ship-3d/user/login", {
        data: { email: selfDeleteSuperEmail, password: "TempSuper123!" },
      });

      // Try to delete self (should fail)
      const deleteResponse = await request.delete(
        `/api-ship-3d/user/${tempSuperId}`
      );
      expect(deleteResponse.status()).toBe(403);
      const deleteJson = (await deleteResponse.json()) as ApiResponse;
      expect(deleteJson.error).toBe(
        "Cannot delete super admin users. Super admins must be deleted directly in the database."
      );

      // Verify the super admin user still exists by checking authentication
      const checkAuthResponse = await request.get(
        "/api-ship-3d/user/check-auth"
      );
      expect(checkAuthResponse.status()).toBe(200);
      const authJson = (await checkAuthResponse.json()) as {
        isAuthenticated: boolean;
        user: { id: string; name: string; email: string; role: string };
      };
      expect(authJson.user.email).toBe(selfDeleteSuperEmail);
      expect(authJson.user.role).toBe("super");

      // Note: We cannot delete this temp super user via API, it will remain in the test database
    });

    // Test case: super admin should delete user successfully
    test("super admin should delete user successfully", async ({ request }) => {
      // Login as super admin
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      // Delete second user
      const deleteResponse = await request.delete(
        `/api-ship-3d/user/${secondUser.id}`
      );
      expect(deleteResponse.status()).toBe(200);
      const deleteJson = (await deleteResponse.json()) as ApiResponse;
      expect(deleteJson.error).toBeNull();
      expect(deleteJson.message).toBe("User deleted successfully");

      // Verify user cannot login anymore
      await request.post("/api-ship-3d/user/logout");
      const loginResponse = await request.post("/api-ship-3d/user/login", {
        data: { email: secondUser.email, password: secondUser.password },
      });
      expect(loginResponse.status()).toBe(400);
    });

    // Test case: cleanup - delete test regular admin user
    test("cleanup - delete test regular user", async ({ request }) => {
      // Login as super admin
      await request.post("/api-ship-3d/user/login", {
        data: { email: superUser.email, password: superUser.password },
      });

      // Delete regular admin user
      const deleteResponse = await request.delete(
        `/api-ship-3d/user/${adminUser.id}`
      );
      expect(deleteResponse.status()).toBe(200);
      const deleteJson = (await deleteResponse.json()) as ApiResponse;
      expect(deleteJson.error).toBeNull();
      expect(deleteJson.message).toBe("User deleted successfully");
    });
  });
}
