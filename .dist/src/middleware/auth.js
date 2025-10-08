"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const http_errors_1 = __importDefault(require("http-errors"));
const JWT_SECRET = process.env.JWT_SECRET;
const authMiddleware = () => {
    const before = async (request) => {
        const token = request.event.headers?.Authorization?.split(' ')[1];
        if (!token) {
            throw new http_errors_1.default.Unauthorized('Missing authorization token');
        }
        try {
            const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
            request.event.auth = {
                userId: decoded.userId
            };
        }
        catch (err) {
            throw new http_errors_1.default.Unauthorized('Invalid token');
        }
    };
    return {
        before,
    };
};
exports.authMiddleware = authMiddleware;
