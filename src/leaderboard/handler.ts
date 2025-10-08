import { APIGatewayProxyResult, APIGatewayProxyEvent } from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import createError from 'http-errors';
import { PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

import { docClient, TABLE_NAME } from '../services/dynamodb';
import { authMiddleware, AuthenticatedEvent } from '../middleware/auth';

// Handler to submit a score for a quiz
async function submitScore(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;
    const { score } = event.body as any;
    const userId = event.auth?.userId;
    const username = event.auth?.username; 

    // Validering för poäng: måste vara ett nummer OCH 0 eller större
    if (typeof score !== 'number' || score < 0) { 
        throw new createError.BadRequest('Valid score is required (must be 0 or greater)');
    }
    
    // Vi använder UpdateCommand för att garantera att endast HÖGRE poäng sparas
    const command = new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
            PK: `QUIZ#${quizId}`, // Ändrad till QUIZ#<quizId> för att matcha ditt schema
            SK: `USER#${userId}`,
        },
        UpdateExpression: 'SET score = :newScore, #uName = :username, recordedAt = :now, GSI1PK = :gsi1pk, GSI1SK = :gsi1sk', 
        
        // KRITISK LOGIK: Uppdatera endast om poängfältet INTE finns, ELLER om den nya poängen är högre
        ConditionExpression: 'attribute_not_exists(score) OR :newScore > score',
        
        ExpressionAttributeNames: { 
            '#uName': 'username',
        },
        ExpressionAttributeValues: {
            ':newScore': score,
            ':username': username || 'Okänd Spelare', 
            ':now': new Date().toISOString(),
            ':gsi1pk': `QUIZ#${quizId}`, 
            // Noll-padding (padStart) är bra för att säkerställa korrekt sortering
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
    } catch (error) {
        if (typeof error === 'object' && error !== null && 'name' in error && (error as any).name === 'ConditionalCheckFailedException') {
            return {
                statusCode: 409, // 409 Conflict är lämpligt här
                body: JSON.stringify({ message: 'Score not registered: Current score is higher or equal.' }),
            };
        }
        throw error;
    }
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
export const registerQuizScoreHandler = middy(submitScore)
  .use(authMiddleware())
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());

export const getLeaderboardHandler = middy(getLeaderboard)
  .use(httpErrorHandler());
