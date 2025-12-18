# API-SHIP-3D

![Github actions build status](https://github.com/sic-quod-tsavorite/api-ship-3d/actions/workflows/main.yaml/badge.svg)

This is the REST API backend for the [SHIP-3D-SITE](https://github.com/sic-quod-tsavorite/ship-3d-site) project. It provides a complete backend solution for managing 3D vessel models, built with strict TypeScript and the Express.js framework. The API handles user authentication, vessel data management, and file storage for both preview images and 3D model files (GLB/GLTF format). It includes built-in validation for uploaded 3D models to ensure file integrity before storage.

### Key Features

- User authentication with JWT (httpOnly cookies)
- Vessel CRUD operations
- Image and 3D model file uploads with validation
- Static file serving for uploaded assets
- Interactive API documentation via Swagger UI

## Technologies Used

**Runtime & Framework:**
- Node.js
- Express.js
- TypeScript (strict mode)

**Database:**
- MongoDB
- Mongoose ODM

**Authentication & Security:**
- JSON Web Tokens (jsonwebtoken)
- bcrypt for password hashing
- Cookie-parser for httpOnly cookies
- CORS
- Helmet for security headers

**File Handling:**
- Multer for file uploads
- gltf-validator for 3D model validation

**Validation:**
- Joi for request validation

**Documentation:**
- Swagger (swagger-jsdoc + swagger-ui-express)

**Testing:**
- Playwright for E2E testing
- Faker.js for test data generation

**Development Tools:**
- ESLint + Prettier
- Nodemon
- dotenv-flow for environment management

## Recommended

Use Visual Studio Code with recommended plugins from ".vscode" directory. Or an IDE with similar capabilities and plugins.

## How to Run

### Install Dependencies

Using your preferred package manager:

```bash
npm install
# or
bun install
# or
pnpm install
# or
yarn install
```

### Environment Variables

This project uses "dotenv-flow" to manage environment variables. Create `.env`, `.env.development`, `.env.test`, and `.env.production` files in the root of the project as needed.

Example `.env` file:

```
PORT=4000
TOKEN_SECRET=your_token_secret
FRONTEND_URL=http://frontend.url

# Can be used for create admin script (optional)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin123!
```

Example `.env.development` file:

```
DBHOST=mongodb:url:devDB
```

Example `.env.test` file:

```
DBHOST=mongodb:url:testDB
PORT=4001
```

Example `.env.production` file:

```
DBHOST=mongodb:url:prodDB
```

### Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Development | `npm run start-dev` | Start dev server with auto-reload |
| Development (Bun) | `bun run start-dev:bun` | Start dev server with Bun (requires Bun runtime) |
| Test Server | `npm run start-test` | Start server in test mode |
| Production | `npm run start-prod` | Start server in production mode |
| Build | `npm run build` | Compile TypeScript to `dist/` |
| Preview | `npm run preview` | Run compiled build |
| Preview (Bun) | `bun run preview:bun` | Run compiled build with Bun (requires Bun runtime) |
| Lint | `npm run lint` | Run ESLint with auto-fix |
| Test | `npm run test` | Run Playwright tests |
| Create Admin | `npm run create-admin` | Create super user (dev only) |
| Cleanup Test DB | `npm run cleanup-test-db` | Clean up test database |

### API Documentation

When the server is running, Swagger UI is available at the `/api-ship-3d/docs` endpoint.
