// Imports
import { Router, Request, Response } from "express";

// Project imports
import {
  loginUser,
  registerUser,
  deleteUser,
  logoutUser,
  checkAuth,
  updatePassword,
} from "./controllers/authController";
import { verifyToken } from "./middlewares/authMiddleware";
import { upload } from "./utils/upload";
import {
  createVessel,
  listVessels,
  getVessel,
  updateVessel,
  deleteVessel,
} from "./controllers/vesselController";
import { validateVessel } from "./middlewares/vesselValidator";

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
 *             $ref: "#/components/schemas/UserCreate"
 *           examples:
 *             sample:
 *               value:
 *                 name: "Alice Example"
 *                 email: "alice@example.com"
 *                 password: "P@ssw0rd123"
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/UserResponse"
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 */
router.post("/user/register", verifyToken, registerUser);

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
 *             $ref: "#/components/schemas/UserLogin"
 *           examples:
 *             sample:
 *               value:
 *                 email: "alice@example.com"
 *                 password: "P@ssw0rd123"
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

/**
 * @swagger
 * /user/update-password:
 *   put:
 *     tags:
 *       - User Routes
 *     summary: Update user password
 *     description: Updates the authenticated user's password
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 maxLength: 70
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 maxLength: 70
 *           examples:
 *             sample:
 *               value:
 *                 currentPassword: "OldP@ssw0rd123"
 *                 newPassword: "NewP@ssw0rd456"
 *     responses:
 *       200:
 *         description: Password updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: null
 *                 message:
 *                   type: string
 *       400:
 *         description: Validation error or incorrect current password
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.put("/user/update-password", verifyToken, updatePassword);

// Vessel routes
/**
 * @swagger
 * /vessels:
 *   post:
 *     tags:
 *       - Vessel Routes
 *     summary: Upload a vessel with an image and 3D object
 *     description: Uploads an image and a 3D object (glb/gltf) and creates a vessel record with URLs to these files.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               object:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Vessel created successfully
 *       400:
 *         description: Validation error or missing files
 */
router.post(
  "/vessels",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "object", maxCount: 1 },
  ]),
  verifyToken,
  validateVessel,
  createVessel
);

/**
 * @swagger
 * /vessels:
 *   get:
 *     tags:
 *       - Vessel Routes
 *     summary: List all vessels
 *     responses:
 *       200:
 *         description: Array of vessel objects
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: "#/components/schemas/Vessel"
 */
router.get("/vessels", listVessels);

/**
 * @swagger
 * /vessels/{id}:
 *   get:
 *     tags:
 *       - Vessel Routes
 *     summary: Get a vessel by id
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Vessel object
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Vessel"
 *       404:
 *         description: Vessel not found
 */
router.get("/vessels/:id", getVessel);

/**
 * @swagger
 * /vessels/{id}:
 *   put:
 *     tags:
 *       - Vessel Routes
 *     summary: Update a vessel (name/description and optionally files)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: "#/components/schemas/VesselUpdate"
 *     responses:
 *       200:
 *         description: Updated vessel
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Vessel"
 *       404:
 *         description: Vessel not found
 */
router.put(
  "/vessels/:id",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "object", maxCount: 1 },
  ]),
  verifyToken,
  updateVessel
);

/**
 * @swagger
 * /vessels/{id}:
 *   delete:
 *     tags:
 *       - Vessel Routes
 *     summary: Delete a vessel by id
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Vessel deleted successfully
 *       404:
 *         description: Vessel not found
 */
router.delete("/vessels/:id", verifyToken, deleteVessel);

export default router;
