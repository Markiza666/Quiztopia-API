"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginHandler = exports.signupHandler = void 0;
const core_1 = __importDefault(require("@middy/core"));
const http_json_body_parser_1 = __importDefault(require("@middy/http-json-body-parser"));
const http_error_handler_1 = __importDefault(require("@middy/http-error-handler"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const http_errors_1 = __importDefault(require("http-errors"));
const uuid_1 = require("uuid");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const dynamodb_1 = require("../services/dynamodb");
const JWT_SECRET = process.env.JWT_SECRET;
async function signup(event) {
    const { username, password } = event.body;
    if (!username || !password) {
        throw new http_errors_1.default.BadRequest('Username and password are required');
    }
    const queryCommand = new lib_dynamodb_1.QueryCommand({
        TableName: dynamodb_1.TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
            ':gsi1pk': `USER#${username}`,
        },
    });
    const { Items: users } = await dynamodb_1.docClient.send(queryCommand);
    if (users && users.length > 0) {
        throw new http_errors_1.default.Conflict('Username already exists');
    }
    const userId = (0, uuid_1.v4)();
    const hashedPassword = await bcryptjs_1.default.hash(password, 10);
    const user = {
        PK: `USER#${userId}`,
        SK: `METADATA#${userId}`,
        username,
        password: hashedPassword,
        GSI1PK: `USER#${username}`,
        GSI1SK: `METADATA#${userId}`,
        createdAt: new Date().toISOString(),
    };
    const putCommand = new lib_dynamodb_1.PutCommand({
        TableName: dynamodb_1.TABLE_NAME,
        Item: user,
    });
    await dynamodb_1.docClient.send(putCommand);
    return {
        statusCode: 201,
        body: JSON.stringify({ message: 'User created successfully' }),
    };
}
async function login(event) {
    const { username, password } = event.body;
    if (!username || !password) {
        throw new http_errors_1.default.BadRequest('Username and password are required');
    }
    const queryCommand = new lib_dynamodb_1.QueryCommand({
        TableName: dynamodb_1.TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
            ':gsi1pk': `USER#${username}`,
        },
    });
    const { Items: users } = await dynamodb_1.docClient.send(queryCommand);
    const user = users?.[0];
    if (!user || !(await bcryptjs_1.default.compare(password, user.password))) {
        throw new http_errors_1.default.Unauthorized('Invalid username or password');
    }
    const token = jsonwebtoken_1.default.sign({ userId: user.PK.split('#')[1] }, JWT_SECRET, { expiresIn: '1h' });
    return {
        statusCode: 200,
        body: JSON.stringify({ token }),
    };
}
exports.signupHandler = (0, core_1.default)(signup)
    .use((0, http_json_body_parser_1.default)())
    .use((0, http_error_handler_1.default)());
exports.loginHandler = (0, core_1.default)(login)
    .use((0, http_json_body_parser_1.default)())
    .use((0, http_error_handler_1.default)());
