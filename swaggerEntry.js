"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerHandler = swaggerHandler;
// --- 1. OPENAPI SPECIFICATION AS A COMPACT JSON STRING ---
// We use a single, compressed string to minimize the risk of hidden characters (like BOMs 
// or corrupted line endings) being introduced by the bundler/runtime environment, 
// which has been the root cause of the "Parser error on line 8".
var openApiSpecObject = {
    // Information om API:et
    openapi: "3.0.0",
    info: {
        title: "Quiztopia API - Serverless Project",
        version: "1.0.0",
        description: "The API for a geo-quiz application built with Serverless, TypeScript, and DynamoDB (Single Table Design). Includes all mandatory (VG) requirements like JWT auth and Leaderboard.",
    },
    // Dynamic SERVER URL (will be replaced in handler)
    servers: [
        {
            url: "DYNAMIC_API_BASE_URL",
            description: "Live API Gateway Endpoint",
        },
    ],
    // API ENDPOINTS
    paths: {
        "/signup": {
            post: {
                summary: "1. User Registration",
                description: "Registers a new user.",
                tags: ["Authentication"],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    username: { type: "string", example: "testuser" },
                                    password: { type: "string", example: "securepassword123" },
                                },
                                required: ["username", "password"],
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "User created successfully" },
                },
            },
        },
        "/login": {
            post: {
                summary: "2. User Login",
                description: "Authenticates a user and returns a JSON Web Token (JWT).",
                tags: ["Authentication"],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    username: { type: "string", example: "testuser" },
                                    password: { type: "string", example: "securepassword123" },
                                },
                                required: ["username", "password"],
                            },
                        },
                    },
                },
                responses: {
                    200: {
                        description: "Successfully logged in",
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    properties: {
                                        token: { type: "string", description: "Your access token" },
                                    },
                                },
                            },
                        },
                    },
                    401: { description: "Invalid credentials" },
                },
            },
        },
        "/quizzes": {
            post: {
                summary: "3. Create Quiz (Protected)",
                description: "Creates a new quiz. Requires valid JWT.",
                tags: ["Quizzes"],
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    title: { type: "string", example: "The Great Stockholm Quiz" },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: "Quiz created" } },
            },
            get: {
                summary: "4. Get All Quizzes (Public)",
                description: "Retrieves a list of all existing quizzes.",
                tags: ["Quizzes"],
                responses: { 200: { description: "List of quizzes" } },
            },
        },
        "/quizzes/{quizId}/questions": {
            post: {
                summary: "5. Add Question to Quiz (Protected, Owner only)",
                description: "Adds a new question to a quiz. Requires valid JWT AND user must be the quiz owner.",
                tags: ["Quizzes"],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "quizId",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    question: { type: "string", example: "What famous statue is located here?" },
                                    answer: { type: "string", example: "The little mermaid" },
                                    longitude: { type: "number", example: 12.593000 },
                                    latitude: { type: "number", example: 55.688000 },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: "Question added" } },
            },
            get: {
                summary: "6. Get Quiz Questions (Public)",
                description: "Retrieves all questions for a specific quiz.",
                tags: ["Quizzes"],
                parameters: [
                    {
                        name: "quizId",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                responses: { 200: { description: "List of questions" } },
            },
        },
        "/leaderboard/{quizId}": {
            post: {
                summary: "7. Submit Score (Protected)",
                description: "Submits a user's score for a quiz. Requires valid JWT.",
                tags: ["Leaderboard"],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "quizId",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    score: {
                                        type: "number",
                                        example: 500,
                                        description: "The final score achieved in the quiz",
                                    },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: "Score submitted successfully" } },
            },
            get: {
                summary: "8. Get Leaderboard (Public)",
                description: "Retrieves the leaderboard for a specific quiz (Top 100 highest scores first).",
                tags: ["Leaderboard"],
                parameters: [
                    {
                        name: "quizId",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                responses: { 200: { description: "Leaderboard list of user scores" } },
            },
        },
    },
    // Global Security Schemes (for JWT)
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Enter the JWT obtained from the /login endpoint in the format: Bearer [token]",
            },
        },
    },
};
// --- 2. HANDLER FUNCTION ---
function swaggerHandler(event) {
    return __awaiter(this, void 0, void 0, function () {
        var stage, host, normalizedStage, apiBaseUrl, dynamicSpec, specJsonString, finalHtml;
        var _a, _b, _c, _d, _e;
        return __generator(this, function (_f) {
            stage = (_b = (_a = event.requestContext) === null || _a === void 0 ? void 0 : _a.stage) !== null && _b !== void 0 ? _b : '';
            host = ((_c = event.headers) === null || _c === void 0 ? void 0 : _c['X-Forwarded-Host']) ||
                ((_d = event.requestContext) === null || _d === void 0 ? void 0 : _d.domainName) ||
                ((_e = event.headers) === null || _e === void 0 ? void 0 : _e.Host) ||
                '';
            normalizedStage = (stage === '$default' || stage === '') ? '' : "/".concat(stage);
            apiBaseUrl = host ? "https://".concat(host).concat(normalizedStage) : "https://fallback.api.com";
            dynamicSpec = JSON.parse(JSON.stringify(openApiSpecObject));
            dynamicSpec.servers[0].url = apiBaseUrl;
            specJsonString = JSON.stringify(dynamicSpec);
            finalHtml = "<!DOCTYPE html>\n        <html lang=\"en\">\n            <head>\n                <meta charset=\"UTF-8\">\n                <title>Quiztopia API Documentation</title>\n                <link rel=\"stylesheet\" type=\"text/css\" href=\"https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/3.52.0/swagger-ui.css\" >\n                <style>\n                    body { margin: 0; padding: 0; background-color: #FAFAFA; }\n                    .swagger-ui .topbar { background-color: #333; }\n                    .swagger-ui .topbar .download-url-wrapper { display: none; }\n                    .swagger-ui .info .title { font-size: 2em; color: #4CAF50; }\n                </style>\n            </head>\n            <body>\n                <div id=\"swagger-ui\"></div>\n                \n                <script src=\"https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/3.52.0/swagger-ui-bundle.js\"></script>\n                <script src=\"https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/3.52.0/swagger-ui-standalone-preset.js\"></script>\n                \n                <script>\n                    const swaggerSpec = ".concat(specJsonString, "; \n                    \n                    SwaggerUIBundle({\n                        spec: swaggerSpec,\n                        dom_id: '#swagger-ui',\n                        presets: [ \n                            SwaggerUIBundle.presets.apis, \n                            SwaggerUIStandalonePreset \n                        ],\n                        layout: \"StandaloneLayout\", \n                        deepLinking: true, \n                        defaultModelsExpandDepth: -1,\n                        docExpansion: 'none', \n                    });\n                </script>\n            </body>\n        </html>");
            return [2 /*return*/, {
                    statusCode: 200,
                    headers: { 'Content-Type': 'text/html' },
                    body: finalHtml,
                }];
        });
    });
}
