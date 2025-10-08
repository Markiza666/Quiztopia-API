"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLeaderboardHandler = exports.submitScoreHandler = void 0;
const core_1 = __importDefault(require("@middy/core"));
const http_json_body_parser_1 = __importDefault(require("@middy/http-json-body-parser"));
const http_error_handler_1 = __importDefault(require("@middy/http-error-handler"));
const http_errors_1 = __importDefault(require("http-errors"));
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const dynamodb_1 = require("../services/dynamodb");
const auth_1 = require("../middleware/auth");
// Handler to submit a score for a quiz
async function submitScore(event) {
    const { quizId } = event.pathParameters;
    const { score } = event.body;
    const userId = event.auth?.userId;
    if (!score || typeof score !== 'number') {
        throw new http_errors_1.default.BadRequest('A valid score is required');
    }
    const scoreEntry = {
        PK: `QUIZ#${quizId}`,
        SK: `USER#${userId}`,
        GSI1PK: `QUIZ#${quizId}`,
        GSI1SK: `SCORE#${score}#${userId}`, // GSI1SK for sorting by score
        score,
        createdAt: new Date().toISOString(),
    };
    const command = new lib_dynamodb_1.PutCommand({
        TableName: dynamodb_1.TABLE_NAME,
        Item: scoreEntry,
    });
    await dynamodb_1.docClient.send(command);
    return {
        statusCode: 201,
        body: JSON.stringify({ message: 'Score submitted successfully' }),
    };
}
// Handler to get the leaderboard for a quiz
async function getLeaderboard(event) {
    const { quizId } = event.pathParameters;
    const command = new lib_dynamodb_1.QueryCommand({
        TableName: dynamodb_1.TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
            ':gsi1pk': `QUIZ#${quizId}`,
        },
        // We want the highest score first
        ScanIndexForward: false,
        Limit: 100,
    });
    const { Items: scores } = await dynamodb_1.docClient.send(command);
    return {
        statusCode: 200,
        body: JSON.stringify(scores),
    };
}
// Middy wrappers
exports.submitScoreHandler = (0, core_1.default)(submitScore)
    .use((0, auth_1.authMiddleware)())
    .use((0, http_json_body_parser_1.default)())
    .use((0, http_error_handler_1.default)());
exports.getLeaderboardHandler = (0, core_1.default)(getLeaderboard)
    .use((0, http_error_handler_1.default)());
