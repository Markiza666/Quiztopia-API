

import { jwtVerify, SignJWT } from 'jose';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import bcrypt from 'bcryptjs';
import createError from 'http-errors';
import { v4 as uuid } from 'uuid';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

import { docClient, TABLE_NAME } from '../services/dynamodb';

const JWT_SECRET = process.env.JWT_SECRET as string;

async function signup(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const { username, password } = event.body as any;

  if (!username || !password) {
    throw new createError.BadRequest('Username and password are required');
  }

  const queryCommand = new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: 'GSI1',
    KeyConditionExpression: 'GSI1PK = :gsi1pk',
    ExpressionAttributeValues: {
      ':gsi1pk': `USER#${username}`, 
    },
  });
  const { Items: users } = await docClient.send(queryCommand);

  if (users && users.length > 0) {
    throw new createError.Conflict('Username already exists');
  }

  const userId = uuid();
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = {
    PK: `USER#${userId}`,
    SK: `METADATA#${userId}`,
    username,
    password: hashedPassword,
    GSI1PK: `USER#${username}`,
    GSI1SK: `METADATA#${userId}`,
    createdAt: new Date().toISOString(),
  };

  const putCommand = new PutCommand({
    TableName: TABLE_NAME,
    Item: user,
  });
  await docClient.send(putCommand);

  return {
    statusCode: 201,
    body: JSON.stringify({ message: 'User created successfully' }),
  };
}

async function login(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const { username, password } = event.body as any;

  if (!username || !password) {
    throw new createError.BadRequest('Username and password are required');
  }

  const queryCommand = new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: 'GSI1',
    KeyConditionExpression: 'GSI1PK = :gsi1pk',
    ExpressionAttributeValues: {
      ':gsi1pk': `USER#${username}`,
    },
  });
  const { Items: users } = await docClient.send(queryCommand);

  const user = users?.[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new createError.Unauthorized('Invalid username or password');
  }
  
const secretKey = new TextEncoder().encode(JWT_SECRET);

const token = await new SignJWT(
        {
            userId: user.PK.split('#')[1],
            username: user.username
        }
    )
    .setProtectedHeader({ alg: 'HS256' }) // Välj algoritm (HS256 är standard)
    .setIssuedAt()
    .setExpirationTime('1h') // Sätt utgångstid till 1 timme
    .sign(secretKey); // Signera med din nyckel (MÅSTE vara await)

  return {
    statusCode: 200,
    body: JSON.stringify({ token }),
  };
}

export const signupHandler = middy(signup)
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());

export const loginHandler = middy(login)
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());
