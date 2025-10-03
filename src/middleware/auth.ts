import {
      APIGatewayProxyEvent,
      APIGatewayProxyResult
} from "aws-lambda";
import middy from '@middy/core';
import jwt from 'jsonwebtoken';
import createError from 'http-errors';

// KORRIGERING: Lägg till username i auth-objektet
export interface AuthenticatedEvent extends APIGatewayProxyEvent {
    auth?: {
    userId: string;
    username: string; 
    };
}

const JWT_SECRET = process.env.JWT_SECRET as string;

export const authMiddleware = (): middy.MiddlewareObj<
  AuthenticatedEvent, 
  APIGatewayProxyResult
> => {
  const before: middy.MiddlewareFn<AuthenticatedEvent, APIGatewayProxyResult> = async (request) => {
    const headers = request.event.headers || {};
    const authorizationHeader = headers['Authorization'] || headers['authorization']; 
    
    const token = authorizationHeader?.split(' ')[1]; 

    if (!token) {
      throw new createError.Unauthorized('Missing authorization token');
    }

    try {
      // KORRIGERING: Förvänta dig username vid dekodning
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string, username: string }; 
      
      request.event.auth = {
        userId: decoded.userId,
        username: decoded.username // TILLDELA USERNAME
      };
    } catch (err) {
      throw new createError.Unauthorized('Invalid token');
    }
  };

  return {
    before,
  };
};
