import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import createError from 'http-errors';
import { v4 as uuid } from 'uuid';
import {  
    GetCommand, 
    PutCommand, 
    QueryCommand, 
    UpdateCommand, 
    DeleteCommand 
} from '../services/dynamodb.js'; 

import { authMiddleware, AuthenticatedEvent } from "../middleware/auth.js";
import { TABLE_NAME, docClient } from "../services/dynamodb.js";

// --- HANDLERS ---

async function registerScore(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;
    const { score } = event.body as any; 
    const userId = event.auth?.userId; 
    const username = event.auth?.username; 

    if (typeof score !== 'number' || score < 0) {
        throw new createError.BadRequest('Valid score is required');
    }

    const command = new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
            PK: `SCORE#${quizId}`, 
            SK: `USER#${userId}`,
        },
        UpdateExpression: 'SET score = :newScore, userId = :userId, quizId = :quizId, #uName = :username, recordedAt = :now, GSI1PK = :gsi1pk, GSI1SK = :gsi1sk', 
        ConditionExpression: 'attribute_not_exists(score) OR :newScore > score',
        ExpressionAttributeNames: { 
            '#uName': 'username',
        },
        ExpressionAttributeValues: {
        ':newScore': score,
        ':userId': userId,
        ':quizId': quizId,
        ':username': username || 'Okänd Spelare', 
        ':now': new Date().toISOString(),
        ':gsi1pk': `QUIZ#${quizId}`, 
        ':gsi1sk': `SCORE#${score}`, 
        },
        ReturnValues: 'ALL_NEW',
    });

    try {
        const result = await docClient.send(command);
        return {
            statusCode: 200,
            body: JSON.stringify(result.Attributes),
        };
    } catch (error) {
        if (typeof error === 'object' && error !== null && 'name' in error && (error as any).name === 'ConditionalCheckFailedException') {
            return {
                statusCode: 409, 
                body: JSON.stringify({ message: 'Score not registered: Current score is higher or equal.' }),
            };
        }
        throw error;
    }
}

async function getLeaderboard(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;
    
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

async function createQuiz(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
    const { title } = event.body as any;
    const userId = event.auth?.userId;

    if (!title) {
        throw new createError.BadRequest('Title is required');
    }

    const quizId = uuid();
    const quiz = {
        PK: `QUIZ#${quizId}`,
        SK: `METADATA#${quizId}`,
        GSI1PK: 'QUIZZES', 
        GSI1SK: `QUIZ#${quizId}`,
        ownerId: userId,
        title,
        createdAt: new Date().toISOString(),
    };

    const command = new PutCommand({
        TableName: TABLE_NAME,
        Item: quiz,
    });
    await docClient.send(command);

    return {
        statusCode: 201,
        body: JSON.stringify(quiz),
    };
}

async function getQuizzes(): Promise<APIGatewayProxyResult> {
    const command = new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
            ':gsi1pk': 'QUIZZES',
        },
    });
    const { Items: quizzes } = await docClient.send(command);

    return {
        statusCode: 200,
        body: JSON.stringify(quizzes),
    };
}

    async function getQuiz(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;

    const command = new GetCommand({
        TableName: TABLE_NAME,
        Key: {
            PK: `QUIZ#${quizId}`,
            SK: `METADATA#${quizId}`,
        },
    });
    const { Item: quiz } = await docClient.send(command);

    if (!quiz) {
        throw new createError.NotFound('Quiz not found');
    }

    return {
        statusCode: 200,
        body: JSON.stringify(quiz),
    };
}

async function getQuizQuestions(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;
    
    const command = new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        ExpressionAttributeValues: {
        ':pk': `QUIZ#${quizId}`,
        ':sk': 'QUESTION#', 
        },
    });
    const { Items: questions } = await docClient.send(command);

    if (!questions || questions.length === 0) {
        if (!questions) {
            throw new createError.NotFound('Quiz or questions not found');
        }
    }

    return {
        statusCode: 200,
        body: JSON.stringify(questions),
    };
}

async function createQuizQuestion(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;
    const { questionText, options, correctAnswer } = event.body as any;
    const userId = event.auth?.userId;
    
    const metadataKey = {
        PK: `QUIZ#${quizId}`,
        SK: `METADATA#${quizId}`, 
    };

    const getCommand = new GetCommand({
        TableName: TABLE_NAME,
        Key: metadataKey,
    });
    
    const { Item: quizMetadata } = await docClient.send(getCommand);

    if (!quizMetadata || quizMetadata.ownerId !== userId) {
        throw new createError.NotFound('Quiz not found or you do not own it.');
    }

    if (!questionText || !Array.isArray(options) || options.length < 2 || typeof correctAnswer !== 'number') {
        throw new createError.BadRequest('Missing required fields for question: questionText, options (min 2), and correctAnswer (index).');
    }

    const questionId = uuid();

    const questionEntry = {
        PK: `QUIZ#${quizId}`,
        SK: `QUESTION#${questionId}`, 
        ownerId: userId,
        questionText,
        options,
        correctAnswer,
        createdAt: new Date().toISOString(),
    };

    const putCommand = new PutCommand({
        TableName: TABLE_NAME,
        Item: questionEntry, 
    });
    
    await docClient.send(putCommand);

    return {
        statusCode: 201,
        body: JSON.stringify({ questionId, message: 'Question created successfully' }),
    };
}

async function deleteQuiz(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
    const { quizId } = event.pathParameters as any;
    const userId = event.auth?.userId;

    const metadataCommand = new GetCommand({
        TableName: TABLE_NAME,
        Key: { 
            PK: `QUIZ#${quizId}`, 
            SK: `METADATA#${quizId}` },
    });

    const { Item: quizMetadata } = await docClient.send(metadataCommand);
    if (!quizMetadata) {
        throw new createError.NotFound('Quiz not found.');
    }

    if (quizMetadata.ownerId !== userId) {
        throw new createError.Forbidden('Du har inte behörighet att radera detta quiz.');
    }

    const quizQueryCommand = new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: {
        
            ':pk': `QUIZ#${quizId}`,
        },
        ProjectionExpression: 'PK, SK',
    });
    const { Items: quizItems } = await docClient.send(quizQueryCommand);

    const scoreQueryCommand = new QueryCommand({ 
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk AND begins_with(GSI1SK, :gsi1skPrefix)',
        ExpressionAttributeValues: {
        ':gsi1pk': `QUIZ#${quizId}`, 
        ':gsi1skPrefix': `SCORE#`, 
        },
        ProjectionExpression: 'PK, SK',
    });
    const { Items: scoreItems } = await docClient.send(scoreQueryCommand);
    
    let deletedScores = 0;

    if (scoreItems && scoreItems.length > 0) {
        for (const item of scoreItems) {
            try {
                const deleteScoreCommand = new DeleteCommand({
                TableName: TABLE_NAME,
                Key: { PK: item.PK, SK: item.SK },
                });
                await docClient.send(deleteScoreCommand);
                deletedScores++;
            } catch (e) {
                console.warn(`VARNING: Misslyckades med att radera SCORE-objekt PK=${item.PK}, SK=${item.SK}. Fortsätter.`, e);
            }
        }
    }

    let deletedQuizItems = 0;

    if (quizItems && quizItems.length > 0) {
        for (const item of quizItems) {
            try {
                const deleteCommand = new DeleteCommand({
                TableName: TABLE_NAME,
                Key: { PK: item.PK, SK: item.SK },
                });
                await docClient.send(deleteCommand);
                deletedQuizItems++;
            } catch (e) {
                console.warn(`VARNING: Misslyckades med att radera QUIZ-objekt PK=${item.PK}, SK=${item.SK}. Fortsätter.`, e);
            } 
        }
    }

    console.log(`DEBUG: Raderade ${deletedQuizItems} quiz-objekt och ${deletedScores} poäng-objekt för quiz ${quizId}.`);

    return { statusCode: 204, body: '' }; 
}

// --- MIDDY WRAPPERS (EXPORTERS) ---

export const createQuizHandler = middy(createQuiz)
    .use(authMiddleware())
    .use(httpJsonBodyParser())
    .use(httpErrorHandler());

export const getQuizzesHandler = middy(getQuizzes)
    .use(httpErrorHandler());

export const getQuizQuestionsHandler = middy(getQuizQuestions)
    .use(httpErrorHandler());

export const getQuizHandler = middy(getQuiz) 
    .use(httpErrorHandler());

export const createQuizQuestionHandler = middy(createQuizQuestion)
    .use(authMiddleware())
    .use(httpJsonBodyParser())
    .use(httpErrorHandler());

export const deleteQuizHandler = middy(deleteQuiz)
    .use(authMiddleware())
    .use(httpErrorHandler());

export const registerScoreHandler = middy(registerScore)
    .use(authMiddleware())
    .use(httpJsonBodyParser())
    .use(httpErrorHandler());

export const getLeaderboardHandler = middy(getLeaderboard)
    .use(httpErrorHandler());
