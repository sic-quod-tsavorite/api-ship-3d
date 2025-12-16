// Imports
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
        url: process.env.ONLINE_API,
        description: "Online server",
      },
      {
        url: "http://localhost:" + process.env.PORT + "/api-ship-3d/",
        description: "Local development server",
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
        // User schema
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
        // Schema used when creating a user (request body) - does not include generated fields
        UserCreate: {
          type: "object",
          properties: {
            name: { type: "string", example: "Alice Example" },
            email: {
              type: "string",
              format: "email",
              example: "alice@example.com",
            },
            password: { type: "string", example: "P@ssw0rd123" },
          },
          required: ["name", "email", "password"],
        },
        // Response schema for users (returned from the API)
        UserResponse: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            registeredAt: { type: "string", format: "date-time" },
          },
        },
        // Login payload
        UserLogin: {
          type: "object",
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "alice@example.com",
            },
            password: { type: "string", example: "P@ssw0rd123" },
          },
          required: ["email", "password"],
        },
        // Vessel schema
        Vessel: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
            category: { type: "string" },
            image: { type: "string", format: "uri" },
            object: { type: "string", format: "uri" },
            registeredAt: { type: "string", format: "date-time" },
          },
          required: ["name", "image      // Fallback: basic checks", "object"],
        },
        // Schema used when creating a vessel (request body)
        VesselCreate: {
          type: "object",
          properties: {
            name: { type: "string", example: "HMS Example" },
            description: { type: "string", example: "A test vessel" },
            category: { type: "string", example: "Maintenance" },
            image: {
              type: "string",
              format: "binary",
              description: "Image file (png/jpg)",
            },
            object: {
              type: "string",
              format: "binary",
              description: "3D model file (glb/gltf)",
            },
          },
          required: ["name", "image", "object"],
        },
        // Schema used when updating a vessel (request body)
        VesselUpdate: {
          type: "object",
          properties: {
            name: { type: "string", example: "HMS Updated" },
            description: { type: "string", example: "Updated description" },
            category: { type: "string", example: "Supply Services" },
            image: {
              type: "string",
              format: "binary",
              description: "Image file (png/jpg) - optional",
            },
            object: {
              type: "string",
              format: "binary",
              description: "3D model file (glb/gltf) - optional",
            },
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

  // custom css to switch swagger-ui into a dark theme
  const customCss = `
    .swagger-ui, .swagger-ui .opblock, .swagger-ui .opblock-summary, .swagger-ui .info, .swagger-ui .responses-wrapper {
      background: #0b1220 !important;
      color: #e6eef6 !important;
    }
    .swagger-ui .topbar { background: #071226 !important; }
    .swagger-ui .topbar a { color: #e6eef6 !important; }
    .swagger-ui .opblock.opblock-post .opblock-summary-method { background: #1f6feb !important; color: #fff !important; }
    .swagger-ui .opblock-summary { border-color: #1f2937 !important; }
    .swagger-ui .opblock .opblock-summary-method, .swagger-ui .opblock .opblock-summary-description { color: #e6eef6 !important; }
    .swagger-ui .parameters, .swagger-ui .response-col_description__inner, .swagger-ui .responses-inner { background: #071226 !important; color: #dbeafe !important; }
    .swagger-ui .scheme-container { background: transparent !important; }
    .swagger-ui .try-out, .swagger-ui .execute { background: #1f2937 !important; color: #e6eef6 !important; }
    span, tr.parameters td div, h1, p, td { color: #e6eef6 !important; }
  `;

  // create docs route (with dark custom css)
  app.use(
    "/api-ship-3d/docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customCss,
      customSiteTitle: "3D Ships API Docs (Dark)",
    })
  );
}
