import { Router, /*Request, */ Response } from "express";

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
router.get("/", (/*req: Request, */ res: Response) => {
  res.status(200).send({ message: "Alt apps API is running!" });
});

export default router;
