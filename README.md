# API-SHIP-3D

This is the API backend for the [SHIP-3D-SITE](https://github.com/sic-quod-tsavorite/ship-3d-site) project. It serves data about maritime items to the frontend application.

![Github actions build status](https://github.com/sic-quod-tsavorite/api-ship-3d/actions/workflows/main.yaml/badge.svg)

## Documentation for tools used in this project

Here are the primary technologies used in this project. Check out their documentation to learn more:

- [Express.js](https://expressjs.com/): The web framework used.
- [Mongoose](https://mongoosejs.com/docs/guide.html): Object Data Modeling (ODM) library for MongoDB.
- [Playwright](https://playwright.dev/docs/intro): For end-to-end testing.
- [Swagger](https://swagger.io/docs/): For API documentation and testing, using "swagger-jsdoc" and "swagger-ui-express".
- [TypeScript](https://www.typescriptlang.org/docs/): Superset of JavaScript that adds static types.

## Recommended

Use Visual Studio Code with recommended plugins from ".vscode" directory. Or an IDE with similar capabilities and plugins.

## Setup

Make sure to install dependencies:

```bash
npm install
```

### Environment Variables

This project uses "dotenv-flow" to manage environment variables. Create ".env", ".env.development" and ".env.test" files in the root of the project.

Example ".env" file:

```
PORT=4000
TOKEN_SECRET=your_token_secret
```

Example ".env.development" file:

```
DBHOST=mongodb:url:devDB
```

Example ".env.test" file:

```
DBHOST=mongodb:url:testDB
```

## Development Server

To start the development server with auto-reloading on file changes, run:

```bash
npm run start-dev
```

The server will be running on the port specified in your environment variables.

## Testing

Run Playwright tests on the application:

```bash
npm run test
```

## Production

Run lint on the application and check for errors/warnings:

```bash
npm run lint
```

Build the application for production. This will compile the TypeScript files into JavaScript in the "dist" directory.

```bash
npm run build
```
