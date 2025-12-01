// Imports
import bcrypt from "bcrypt";

// Project imports
import { connect, disconnect } from "../src/repository/database";
import { userModel } from "../src/models/userModel";

/**
 * Options for creating an admin user
 */
interface CreateAdminUserOptions {
  name?: string;
  email?: string;
  password?: string;
  silent?: boolean;
}

/**
 * Create an admin user with given credentials
 * @param options - Admin user options
 * @returns Promise that resolves when user is created
 */
export async function createAdminUser(
  options: CreateAdminUserOptions = {}
): Promise<void> {
  const silent = options.silent ?? false;

  try {
    if (!silent) {
      console.log("Creating admin user...");
    }

    // Get user details from options, environment variables, or use defaults
    const adminName = options.name ?? process.env.ADMIN_NAME ?? "Admin User";
    const adminEmail =
      options.email ?? process.env.ADMIN_EMAIL ?? "admin@example.com";
    const adminPassword =
      options.password ?? process.env.ADMIN_PASSWORD ?? "Admin123!";

    // Validate password meets requirements
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&'*(),.?":{}|<>½§¾£€¥+~;=`_\-]).{8,70}$/;
    if (!passwordRegex.test(adminPassword)) {
      throw new Error(
        "Password does not meet requirements: must be 8-70 characters with lowercase, uppercase, number, and special character"
      );
    }

    // Connect to database
    await connect();

    // Check if admin already exists
    const existingAdmin = await userModel.findOne({ email: adminEmail });
    if (existingAdmin) {
      if (!silent) {
        console.log(`Admin user with email ${adminEmail} already exists.`);
      }
      await disconnect();
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    // Create admin user
    const adminUser = new userModel({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
    });

    await adminUser.save();

    if (!silent) {
      console.log("✅ Admin user created successfully!");
      console.log(`Name: ${adminName}`);
      console.log(`Email: ${adminEmail}`);
      console.log("Password: [hidden for security]");
      console.log("\nYou can now login with these credentials.");
    }

    await disconnect();
  } catch (error) {
    if (!silent) {
      console.error("Error creating admin user:", error);
    }
    await disconnect();
    throw error;
  }
}

/**
 * CLI entry point
 */
async function main(): Promise<void> {
  try {
    await createAdminUser();
  } catch (error) {
    console.error("Failed to create admin user:", error);
    process.exit(1);
  }
}

// Run the script if called directly
if (require.main === module) {
  void main();
}
