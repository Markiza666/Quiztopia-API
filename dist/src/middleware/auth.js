import { jwtVerify } from 'jose';
import createError from 'http-errors';
// Middleware to authenticate requests using JWT
export const authMiddleware = () => {
    const before = async (request) => {
        const JWT_SECRET = process.env.JWT_SECRET;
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
            const decoded = payload;
            request.event.auth = {
                userId: decoded.userId,
                username: decoded.username
            };
        }
        catch (err) {
            throw new createError.Unauthorized('Invalid token');
        }
    };
    // Return the middleware object with the before function attached
    return {
        before,
    };
};
