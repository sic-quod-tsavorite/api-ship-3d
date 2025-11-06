import swaggerUi from "swagger-ui-express";
import swaggerJSDoc from "swagger-jsdoc";
import { Application } from "express";

/**
 * Setup Swagger documentation
 * @param app
 */
export function setupDocs(app: Application): void {
  // swagger definition
  const swaggerDefinition = {
    openapi: "3.0.0",
    info: {
      title: "3D Ships API, Swagger",
      version: "1.0.0",
      description: "Description",
    },
    servers: [
      {
        url: "http://localhost:" + process.env.PORT + "/api-ship-3d/",
        description: "Local development server",
      },
      {
        url: "#",
        description: "On render development server",
      },
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "auth-token",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            email: { type: "string" },
            password: { type: "string" },
            registerDate: { type: "string" },
          },
        },
      },
    },
  };

  // swagger options
  const options = {
    swaggerDefinition,

    // Path to the files containing OpenAPI definitions
    apis: ["**/*.ts"],
  };

  // swagger specifications
  const swaggerSpec = swaggerJSDoc(options);

  // create docs route
  app.use("/api-ship-3d/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}
