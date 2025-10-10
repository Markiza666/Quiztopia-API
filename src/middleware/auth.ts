import {
    APIGatewayProxyEvent,
    APIGatewayProxyResult
} from "aws-lambda";
import middy from '@middy/core';
import { jwtVerify } from 'jose';
import createError from 'http-errors';

// Define a custom event type that includes auth information
export interface AuthenticatedEvent extends APIGatewayProxyEvent {
    auth?: {
    userId: string;
    username: string; 
    };
}

// Middleware to authenticate requests using JWT
export const authMiddleware = (): middy.MiddlewareObj<
    AuthenticatedEvent, 
    APIGatewayProxyResult
> => {  // Define the before middleware function to verify JWT
    const before: middy.MiddlewareFn<AuthenticatedEvent, APIGatewayProxyResult> = async (request) => {

        const JWT_SECRET = process.env.JWT_SECRET as string;
        const secretKey = new TextEncoder().encode(JWT_SECRET);
        const headers = request.event.headers || {};
        const authorizationHeader = headers['Authorization'] || headers['authorization']; 
        
        const token = authorizationHeader?.split(' ')[1]; 
        
        if (!token) {
            throw new createError.Unauthorized('Missing authorization token');
        }
        // Verify the token
        try {
            const { payload } = await jwtVerify(token, secretKey);
            const decoded = payload as { userId: string, username: string };
        
            request.event.auth = {
                userId: decoded.userId,
                username: decoded.username
            };
        } catch (err) {
            throw new createError.Unauthorized('Invalid token');
        }
    };
    // Return the middleware object with the before function attached
    return {
        before,
    };
};
