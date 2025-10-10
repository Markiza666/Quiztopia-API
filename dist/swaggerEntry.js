// --- 1. OPENAPI SPECIFICATION AS A COMPACT JSON STRING ---
// We use a single, compressed string to minimize the risk of hidden characters (like BOMs 
// or corrupted line endings) being introduced by the bundler/runtime environment, 
// which has been the root cause of the "Parser error on line 8".
const openApiSpecObject = {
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
                                required: [
                                    "username",
                                    "password"
                                ],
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
                                    title: {
                                        type: "string",
                                        example: "The Great Stockholm Quiz"
                                    },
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
        "/quizzes/{quizId}": {
            get: {
                summary: "Get Single Quiz (Public)",
                description: "Retrieves metadata for a specific quiz.",
                tags: ["Quizzes"],
                parameters: [
                    {
                        name: "quizId",
                        in: "path",
                        required: true,
                        schema: {
                            type: "string",
                            format: "uuid"
                        },
                    },
                ],
                responses: {
                    200: { description: "Quiz metadata" },
                    404: { description: "Quiz not found" }
                },
            },
            delete: {
                summary: "Delete Quiz (Protected, Owner only)", // OBS! Ändra nummer om det behövs
                description: "Deletes a quiz and all associated questions/scores. Requires valid JWT AND user must be the quiz owner.",
                tags: ["Quizzes"],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "quizId",
                        in: "path",
                        required: true,
                        schema: {
                            type: "string",
                            format: "uuid"
                        },
                    },
                ],
                responses: {
                    204: { description: "Quiz successfully deleted (No Content)" },
                    403: { description: "Forbidden: You do not own this quiz" },
                    404: { description: "Quiz not found" }
                },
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
                        schema: {
                            type: "string",
                            format: "uuid"
                        },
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
                responses: {
                    201: { description: "Score submitted successfully" }
                },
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
                        schema: {
                            type: "string",
                            format: "uuid"
                        },
                    },
                ],
                responses: {
                    200: { description: "Leaderboard list of user scores" }
                },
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
export async function swaggerHandler(event) {
    const pathToCheck = event.path || '';
    const isJsonRequest = pathToCheck.endsWith('/spec.json');
    // --- 3. ROBUST HOSTNAME RETRIEVAL ---
    const stage = event.requestContext?.stage ?? '';
    const normalizedStage = (stage === '$default' || stage === '') ? '' : `/${stage}`;
    const host = event.headers?.['X-Forwarded-Host'] ||
        event.requestContext?.domainName ||
        event.headers?.Host ||
        '';
    const apiBaseUrl = host ? `https://${host}${normalizedStage}` : `https://fallback.api.com`;
    // --- 1. DYNAMICALLY UPDATE THE SERVER URL IN THE SPEC ---
    // We deep clone the spec object to avoid mutating the original.
    const dynamicSpec = JSON.parse(JSON.stringify(openApiSpecObject));
    dynamicSpec.servers[0].url = apiBaseUrl;
    // 2. Convert the spec object to a JSON string for embedding in HTML
    const specJsonString = JSON.stringify(dynamicSpec);
    if (isJsonRequest) {
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: specJsonString,
        };
    }
    // --- 3. RENDER THE HTML PAGE WITH SWAGGER UI ---
    // The HTML includes embedded Swagger UI with custom styling.
    // We use a CDN for Swagger UI assets to simplify deployment.
    let finalHtml = `<!DOCTYPE html>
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
                    const swaggerSpec = ${specJsonString}; 
                    
                    SwaggerUIBundle({
                        spec: swaggerSpec,
                        dom_id: '#swagger-ui',
                        presets: [ 
                            SwaggerUIBundle.presets.apis, 
                            SwaggerUIStandalonePreset 
                        ],
                        layout: "StandaloneLayout", 
                        deepLinking: true, 
                        defaultModelsExpandDepth: -1,
                        docExpansion: 'none', 
                    });
                </script>
            </body>
        </html>`;
    finalHtml = finalHtml.replace('YOUR_API_BASE_URL', apiBaseUrl);
    return {
        statusCode: 200,
        headers: { 'Content-Type': 'text/html' },
        body: finalHtml,
    };
}
