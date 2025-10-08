"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });

const core_1 = __importDefault(require("@middy/core"));
const http_json_body_parser_1 = __importDefault(require("@middy/http-json-body-parser"));
const http_error_handler_1 = __importDefault(require("@middy/http-error-handler"));
const http_errors_1 = __importDefault(require("http-errors"));
import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { TABLE_NAME, docClient } from "../services/dynamodb";
import { authMiddleware } from "../middleware/auth";
// Handler to submit a score for a quiz
async function submitScore(event) {
    const { quizId } = event.pathParameters;
    const { score } = event.body;
    const userId = event.auth?.userId;
    if (typeof score !== 'number' || score < 0) { 
        throw new http_errors_1.default.BadRequest('Valid score is required (must be 0 or greater)');
    }
    const scoreEntry = {
        PK: `QUIZ#${quizId}`,
        SK: `USER#${userId}`,
        GSI1PK: `QUIZ#${quizId}`,
        GSI1SK: `SCORE#${score}#${userId}`, // GSI1SK for sorting by score
        score,
        createdAt: new Date().toISOString(),
    };
    const command = new PutCommand({
        TableName: TABLE_NAME,
        Item: scoreEntry,
    });
    await docClient.send(command);
    return {
        statusCode: 201,
        body: JSON.stringify({ message: 'Score submitted successfully' }),
    };
}
// Handler to get the leaderboard for a quiz
async function getLeaderboard(event) {
    const { quizId } = event.pathParameters;
    const command = new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
            ':gsi1pk': `QUIZ#${quizId}`,
        },
        // We want the highest score first
        ScanIndexForward: false,
        Limit: 100,
    });
    const { Items: scores } = await docClient.send(command);
    return {
        statusCode: 200,
        body: JSON.stringify(scores),
    };
}
export const registerQuizScoreHandler = middy(submitScore)
    .use(authMiddleware())
    .use(http_json_body_parser_1())
    .use(http_error_handler_1());

export const getLeaderboardHandler = middy(getLeaderboard)
    .use(http_error_handler_1());
