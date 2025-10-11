import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import createError from 'http-errors';
import { QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../services/dynamodb.js';
import { authMiddleware } from '../middleware/auth.js';
// Handler to submit a score for a quiz
async function submitScore(event) {
    const { quizId } = event.pathParameters;
    const { score } = event.body;
    const userId = event.auth?.userId;
    const username = event.auth?.username;
    if (typeof score !== 'number' || score < 0) {
        throw new createError.BadRequest('Valid score is required (must be 0 or greater)');
    }
    const command = new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
            PK: `SCORE#${quizId}`,
            SK: `USER#${userId}`,
        },
        UpdateExpression: 'SET score = :newScore, #uName = :username, recordedAt = :now, GSI1PK = :gsi1pk, GSI1SK = :gsi1sk',
        ConditionExpression: 'attribute_not_exists(score) OR :newScore > score',
        ExpressionAttributeNames: {
            '#uName': 'username',
        },
        ExpressionAttributeValues: {
            ':newScore': score,
            ':username': username || 'Okänd Spelare',
            ':now': new Date().toISOString(),
            ':gsi1pk': `QUIZ#${quizId}`,
            ':gsi1sk': `SCORE#${String(score).padStart(5, '0')}#${userId}`,
        },
        ReturnValues: 'ALL_NEW',
    });
    try {
        await docClient.send(command);
        return {
            statusCode: 200,
            body: JSON.stringify({ message: 'Score successfully registered/updated to high score.' }),
        };
    }
    catch (error) {
        if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'ConditionalCheckFailedException') {
            return {
                statusCode: 409,
                body: JSON.stringify({ message: 'Score not registered: Current score is higher or equal.' }),
            };
        }
        throw error;
    }
}
async function getLeaderboard(event) {
    const { quizId } = event.pathParameters;
    const command = new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk AND begins_with(GSI1SK, :gsi1skPrefix)',
        ExpressionAttributeValues: {
            ':gsi1pk': `QUIZ#${quizId}`,
            ':gsi1skPrefix': `SCORE#`,
        },
        ScanIndexForward: false,
        Limit: 10,
    });
    const { Items: topScores } = await docClient.send(command);
    return {
        statusCode: 200,
        body: JSON.stringify(topScores),
    };
}
// Middy wrappers
export const registerQuizScoreHandler = middy(submitScore)
    .use(authMiddleware())
    .use(httpJsonBodyParser())
    .use(httpErrorHandler());
export const getLeaderboardHandler = middy(getLeaderboard)
    .use(httpErrorHandler());
