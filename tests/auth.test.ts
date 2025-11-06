import { test, expect } from "@playwright/test";
import { faker } from "@faker-js/faker";

export default function auth() {
  let user: {
    name: string;
    email: string;
    password: string;
    token?: string;
  } = {
    name: faker.person.fullName(),
    email: faker.internet.email(),
    password: "Password123!",
  };

  // Test for user registration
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
      const json = await response.json();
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
      const json = await response.json();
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
      const json = await response.json();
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
      const json = await response.json();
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
      const json = await response.json();
      expect(json.error).toBe("Email or password is incorrect");
    });

    // Test case: should login a user successfully
    test("should login a user successfully", async ({ request }) => {
      const response = await request.post("/api-ship-3d/user/login", {
        data: { email: user.email, password: user.password },
      });
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(json.error).toBeNull();
      expect(json.data.token).toBeDefined();
      user.token = json.data.token;
    });

    // Test case: should delete the user successfully
    test("should delete the user successfully", async ({ request }) => {
      if (!user.token) {
        throw new Error("Login token not available for delete test");
      }

      const response = await request.delete("/api-ship-3d/user/delete", {
        headers: {
          "auth-token": user.token,
        },
      });
      expect(response.status()).toBe(200);
      const json = await response.json();
      expect(json.error).toBeNull();
      expect(json.message).toBe("User deleted successfully");
      user.token = undefined;
    });
  });
}
