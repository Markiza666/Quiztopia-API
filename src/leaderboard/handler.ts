import { APIGatewayProxyResult, APIGatewayProxyEvent } from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import createError from 'http-errors';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

import { docClient, TABLE_NAME } from '../services/dynamodb';
import { authMiddleware, AuthenticatedEvent } from '../middleware/auth';

// Handler to submit a score for a quiz
async function submitScore(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
  const { quizId } = event.pathParameters as any;
  const { score } = event.body as any;
  const userId = event.auth?.userId;

  if (!score || typeof score !== 'number') {
    throw new createError.BadRequest('A valid score is required');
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
async function getLeaderboard(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const { quizId } = event.pathParameters as any;
  
  const command = new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: 'GSI1', // 
    KeyConditionExpression: 'GSI1PK = :gsi1pk AND begins_with(GSI1SK, :gsi1skPrefix)',
    ExpressionAttributeValues: {
      ':gsi1pk': `QUIZ#${quizId}`, // 
      ':gsi1skPrefix': `SCORE#`, // 
    },
    ScanIndexForward: false, // 
    Limit: 10, //
  });
  
  const { Items: topScores } = await docClient.send(command);

  return {
    statusCode: 200,
    body: JSON.stringify(topScores),
  };
}

// Middy wrappers
export const submitScoreHandler = middy(submitScore)
  .use(authMiddleware())
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());

export const getLeaderboardHandler = middy(getLeaderboard)
  .use(httpErrorHandler());
