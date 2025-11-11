import { Router, Request, Response } from "express";

import {
  loginUser,
  registerUser,
  deleteUser,
  verifyToken,
  logoutUser,
  checkAuth,
} from "./controllers/authController";

const router: Router = Router();

// Health check / Welcome route
/**
 * @swagger
 * /:
 *  get:
 *    tags:
 *      - App Routes
 *    summary: Health check
 *    description: Basic route to check if the api is running
 *    responses:
 *      200:
 *        description: Server up and running.
 */
router.get("/", (req: Request, res: Response) => {
  res.status(200).send({ message: "Ship 3D API is running!" });
});

// Auth routes
/**
 * @swagger
 * /user/register:
 *   post:
 *     tags:
 *       - User Routes
 *     summary: Register a new user
 *     description: Takes a user in the body and tries to register it in the database
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/User"
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                 _id:
 *                   type: string
 */
router.post("/user/register", registerUser);

/**
 * @swagger
 * /user/login:
 *   post:
 *     tags:
 *       - User Routes
 *     summary: Login a user
 *     description: Takes a user in the body and tries to login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/User"
 *     responses:
 *       200:
 *         description: User logged in successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 */
router.post("/user/login", loginUser);

/**
 * @swagger
 * /user/logout:
 *   post:
 *     tags:
 *       - User Routes
 *     summary: Logout a user
 *     description: Clears the authentication cookie
 *     responses:
 *       200:
 *         description: User logged out successfully
 */
router.post("/user/logout", logoutUser);

/**
 * @swagger
 * /user/check-auth:
 *   get:
 *     tags:
 *       - User Routes
 *     summary: Check authentication status
 *     description: Checks if the user is authenticated
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User is authenticated
 *       401:
 *         description: Unauthorized
 */
router.get("/user/check-auth", verifyToken, checkAuth);

/**
 * @swagger
 * /user/delete:
 *   delete:
 *     tags:
 *       - User Routes
 *     summary: Delete a user
 *     description: Deletes the authenticated user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.delete("/user/delete", verifyToken, deleteUser);

export default router;
