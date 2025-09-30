import {
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
  Context
} from "aws-lambda";
import middy from '@middy/core';
import jwt from 'jsonwebtoken';
import createError from 'http-errors';

export interface AuthenticatedEvent extends APIGatewayProxyEvent {
  auth?: {
    userId: string;
  };
}

const JWT_SECRET = process.env.JWT_SECRET as string;

export const authMiddleware = (): middy.MiddlewareObj<
  AuthenticatedEvent, 
  APIGatewayProxyResult
> => {
  const before: middy.MiddlewareFn<AuthenticatedEvent, APIGatewayProxyResult> = async (request) => {
    const token = request.event.headers?.Authorization?.split(' ')[1];

    if (!token) {
      throw new createError.Unauthorized('Missing authorization token');
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      
      request.event.auth = {
        userId: decoded.userId
      };
    } catch (err) {
      throw new createError.Unauthorized('Invalid token');
    }
  };

  return {
    before,
  };
};