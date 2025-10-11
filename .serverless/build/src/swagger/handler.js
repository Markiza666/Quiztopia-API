"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/swagger/handler.ts
var handler_exports = {};
__export(handler_exports, {
  swaggerHandler: () => swaggerHandler
});
module.exports = __toCommonJS(handler_exports);
var openApiSpec = {
  openapi: "3.0.0",
  info: {
    title: "Quiztopia API - Serverless Project",
    version: "1.0.0",
    description: "The API for a geo-quiz application built with Serverless, TypeScript, and DynamoDB (Single Table Design). Includes all mandatory (VG) requirements like JWT auth and Leaderboard."
  },
  servers: [
    {
      // Server URL är placeholder och kommer att uppdateras dynamiskt
      url: "https://PLACEHOLDER.execute-api.eu-north-1.amazonaws.com",
      description: "Live API Gateway Endpoint"
    }
  ],
  paths: {
    "/signup": {
      "post": {
        "summary": "1. User Registration",
        "description": "Registers a new user.",
        "tags": ["Authentication"],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": { "username": { "type": "string", "example": "testuser" }, "password": { "type": "string", "example": "securepassword123" } },
                "required": ["username", "password"]
              }
            }
          }
        },
        "responses": { "201": { "description": "User created successfully" } }
      }
    },
    "/login": {
      "post": {
        "summary": "2. User Login",
        "description": "Authenticates a user and returns a JSON Web Token (JWT).",
        "tags": ["Authentication"],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "type": "object", "properties": { "username": { "type": "string", "example": "testuser" }, "password": { "type": "string", "example": "securepassword123" } }, "required": ["username", "password"] }
            }
          }
        },
        "responses": { "200": { "description": "Successfully logged in", "content": { "application/json": { "schema": { "type": "object", "properties": { "token": { "type": "string", "description": "Your access token" } } } } } }, "401": { "description": "Invalid credentials" } }
      }
    },
    "/quizzes": {
      "post": {
        "summary": "3. Create Quiz (Protected)",
        "description": "Creates a new quiz. Requires valid JWT.",
        "tags": ["Quizzes"],
        "security": [{ "bearerAuth": [] }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "title": { "type": "string", "example": "The Great Stockholm Quiz" } } } } } },
        "responses": { "201": { "description": "Quiz created" } }
      },
      "get": { "summary": "4. Get All Quizzes (Public)", "description": "Retrieves a list of all existing quizzes.", "tags": ["Quizzes"], "responses": { "200": { "description": "List of quizzes" } } }
    },
    "/quizzes/{quizId}/questions": {
      "post": {
        "summary": "5. Add Question to Quiz (Protected, Owner only)",
        "description": "Adds a new question to a quiz. Requires valid JWT AND user must be the quiz owner.",
        "tags": ["Quizzes"],
        "security": [{ "bearerAuth": [] }],
        "parameters": [{ "name": "quizId", "in": "path", "required": true, "schema": { "type": "string", "format": "uuid" } }],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "question": { "type": "string", "example": "What famous statue is located here?" },
                  "answer": { "type": "string", "example": "The little mermaid" },
                  "longitude": { "type": "number", "example": 12.593 },
                  "latitude": { "type": "number", "example": 55.688 }
                }
              }
            }
          }
        },
        "responses": { "201": { "description": "Question added" } }
      },
      "get": { "summary": "6. Get Quiz Questions (Public)", "description": "Retrieves all questions for a specific quiz.", "tags": ["Quizzes"], "parameters": [{ "name": "quizId", "in": "path", "required": true, "schema": { "type": "string", "format": "uuid" } }], "responses": { "200": { "description": "List of questions" } } }
    },
    "/leaderboard/{quizId}": {
      "post": {
        "summary": "7. Submit Score (VG-Krav, Protected)",
        "description": "Submits a user's score for a quiz. Requires valid JWT.",
        "tags": ["Leaderboard (VG-Krav)"],
        "security": [{ "bearerAuth": [] }],
        "parameters": [{ "name": "quizId", "in": "path", "required": true, "schema": { "type": "string", "format": "uuid" } }],
        "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "score": { "type": "number", "example": 500, "description": "The final score achieved in the quiz" } } } } } },
        "responses": { "201": { "description": "Score submitted successfully" } }
      },
      "get": {
        "summary": "8. Get Leaderboard (VG-Krav, Public)",
        "description": "Retrieves the leaderboard for a specific quiz (Top 100 highest scores first).",
        "tags": ["Leaderboard (VG-Krav)"],
        "parameters": [{ "name": "quizId", "in": "path", "required": true, "schema": { "type": "string", "format": "uuid" } }],
        "responses": { "200": { "description": "Leaderboard list of user scores" } }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Enter the JWT obtained from the /login endpoint in the format: Bearer [token]"
      }
    }
  }
};
var SWAGGER_HTML_CONTENT = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Quiztopia API Documentation</title>
    <link rel="stylesheet" type="text/css" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/3.52.0/swagger-ui.css" >
    <style>
        body { margin: 0; padding: 0; background-color: #FAFAFA; }
        .swagger-ui .topbar { background-color: #333; }
        .swagger-ui .topbar .download-url-wrapper { display: none; }
        .swagger-ui .info .title { font-size: 2em; color: #4CAF50; }
    </style>
</head>
<body>
    <div id="swagger-ui"></div>
    
    <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/3.52.0/swagger-ui-bundle.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/3.52.0/swagger-ui-standalone-preset.js"></script>
    
    <script>
        const swaggerJsonUrl = 'YOUR_API_BASE_URL/swagger.json';
        SwaggerUIBundle({
            url: swaggerJsonUrl, 
            dom_id: '#swagger-ui',
            presets: [ SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset ],
            layout: "StandaloneLayout", deepLinking: true, defaultModelsExpandDepth: -1
        });
    </script>
</body>
</html>`;
async function swaggerHandler(event) {
  const isJsonRequest = event.path.endsWith(".json");
  const apiBaseUrl = `https://${event.headers.Host}/${event.requestContext.stage}`;
  if (isJsonRequest) {
    const spec = JSON.parse(JSON.stringify(openApiSpec));
    spec.servers[0].url = apiBaseUrl;
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(spec)
    };
  }
  const finalHtml = SWAGGER_HTML_CONTENT.replace("YOUR_API_BASE_URL", apiBaseUrl);
  return {
    statusCode: 200,
    headers: { "Content-Type": "text/html" },
    body: finalHtml
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  swaggerHandler
});
//# sourceMappingURL=handler.js.map
