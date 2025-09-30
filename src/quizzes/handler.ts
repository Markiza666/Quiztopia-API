import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import createError from 'http-errors';
import { v4 as uuid } from 'uuid';
import { PutCommand, QueryCommand, DeleteCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

import { docClient, TABLE_NAME } from '../services/dynamodb';
import { authMiddleware, AuthenticatedEvent } from '../middleware/auth'; 

// Handler to create a new quiz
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

// Handler to get all quizzes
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

// Handler to get a specific quiz's questions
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
    throw new createError.NotFound('Quiz or questions not found');
  }

  return {
    statusCode: 200,
    body: JSON.stringify(questions),
  };
}

// Handler to add a question to a quiz
async function createQuizQuestion(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
  const { quizId } = event.pathParameters as any;
  const { question, answer, longitude, latitude } = event.body as any;
  const userId = event.auth?.userId;

  if (!question || !answer || !longitude || !latitude) {
    throw new createError.BadRequest('Question, answer, longitude, and latitude are required');
  }

  // First, verify that the current user owns the quiz
  const getQuizCommand = new GetCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `QUIZ#${quizId}`,
      SK: `METADATA#${quizId}`,
    },
  });
  const { Item: quiz } = await docClient.send(getQuizCommand);

  if (!quiz || quiz.ownerId !== userId) {
    throw new createError.Forbidden('You are not allowed to add questions to this quiz');
  }

  const questionId = uuid();
  const quizQuestion = {
    PK: `QUIZ#${quizId}`,
    SK: `QUESTION#${questionId}`,
    question,
    answer,
    longitude,
    latitude,
  };

  const putCommand = new PutCommand({
    TableName: TABLE_NAME,
    Item: quizQuestion,
  });
  await docClient.send(putCommand);

  return {
    statusCode: 201,
    body: JSON.stringify(quizQuestion),
  };
}

// Handler to delete a quiz
async function deleteQuiz(event: AuthenticatedEvent): Promise<APIGatewayProxyResult> {
  const { quizId } = event.pathParameters as any;
  const userId = event.auth?.userId;

  // First, verify that the current user owns the quiz
  const getQuizCommand = new GetCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `QUIZ#${quizId}`,
      SK: `METADATA#${quizId}`,
    },
  });
  const { Item: quiz } = await docClient.send(getQuizCommand);

  if (!quiz || quiz.ownerId !== userId) {
    throw new createError.Forbidden('You are not allowed to delete this quiz');
  }

  // Get all questions to delete them along with the quiz
  const queryCommand = new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: 'PK = :pk',
    ExpressionAttributeValues: {
      ':pk': `QUIZ#${quizId}`,
    },
  });
  const { Items: quizItems } = await docClient.send(queryCommand);

  if (quizItems && quizItems.length > 0) {
    for (const item of quizItems) {
      const deleteCommand = new DeleteCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: item.PK,
          SK: item.SK,
        },
      });
      await docClient.send(deleteCommand);
    }
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ message: 'Quiz deleted successfully' }),
  };
}

// Middy wrappers
export const createQuizHandler = middy(createQuiz)
  .use(authMiddleware())
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());

export const getQuizzesHandler = middy(getQuizzes)
  .use(httpErrorHandler());

export const getQuizQuestionsHandler = middy(getQuizQuestions)
  .use(httpErrorHandler());

export const createQuizQuestionHandler = middy(createQuizQuestion)
  .use(authMiddleware())
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());

export const deleteQuizHandler = middy(deleteQuiz)
  .use(authMiddleware())
  .use(httpErrorHandler());
