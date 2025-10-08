"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteQuizHandler = exports.createQuizQuestionHandler = exports.getQuizQuestionsHandler = exports.getQuizzesHandler = exports.createQuizHandler = void 0;
const core_1 = __importDefault(require("@middy/core"));
const http_json_body_parser_1 = __importDefault(require("@middy/http-json-body-parser"));
const http_error_handler_1 = __importDefault(require("@middy/http-error-handler"));
const http_errors_1 = __importDefault(require("http-errors"));
const uuid_1 = require("uuid");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const dynamodb_1 = require("../services/dynamodb");
const auth_1 = require("../middleware/auth");
// Handler to create a new quiz
async function createQuiz(event) {
    const { title } = event.body;
    const userId = event.auth?.userId;
    if (!title) {
        throw new http_errors_1.default.BadRequest('Title is required');
    }
    const quizId = (0, uuid_1.v4)();
    const quiz = {
        PK: `QUIZ#${quizId}`,
        SK: `METADATA#${quizId}`,
        GSI1PK: 'QUIZZES',
        GSI1SK: `QUIZ#${quizId}`,
        ownerId: userId,
        title,
        createdAt: new Date().toISOString(),
    };
    const command = new lib_dynamodb_1.PutCommand({
        TableName: dynamodb_1.TABLE_NAME,
        Item: quiz,
    });
    await dynamodb_1.docClient.send(command);
    return {
        statusCode: 201,
        body: JSON.stringify(quiz),
    };
}
// Handler to get all quizzes
async function getQuizzes() {
    const command = new lib_dynamodb_1.QueryCommand({
        TableName: dynamodb_1.TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :gsi1pk',
        ExpressionAttributeValues: {
            ':gsi1pk': 'QUIZZES',
        },
    });
    const { Items: quizzes } = await dynamodb_1.docClient.send(command);
    return {
        statusCode: 200,
        body: JSON.stringify(quizzes),
    };
}
// Handler to get a specific quiz's questions
async function getQuizQuestions(event) {
    const { quizId } = event.pathParameters;
    const command = new lib_dynamodb_1.QueryCommand({
        TableName: dynamodb_1.TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        ExpressionAttributeValues: {
            ':pk': `QUIZ#${quizId}`,
            ':sk': 'QUESTION#',
        },
    });
    const { Items: questions } = await dynamodb_1.docClient.send(command);
    if (!questions || questions.length === 0) {
        throw new http_errors_1.default.NotFound('Quiz or questions not found');
    }
    return {
        statusCode: 200,
        body: JSON.stringify(questions),
    };
}
// Handler to add a question to a quiz
async function createQuizQuestion(event) {
    const { quizId } = event.pathParameters;
    const { question, answer, longitude, latitude } = event.body;
    const userId = event.auth?.userId;
    if (!question || !answer || !longitude || !latitude) {
        throw new http_errors_1.default.BadRequest('Question, answer, longitude, and latitude are required');
    }
    // First, verify that the current user owns the quiz
    const getQuizCommand = new lib_dynamodb_1.GetCommand({
        TableName: dynamodb_1.TABLE_NAME,
        Key: {
            PK: `QUIZ#${quizId}`,
            SK: `METADATA#${quizId}`,
        },
    });
    const { Item: quiz } = await dynamodb_1.docClient.send(getQuizCommand);
    if (!quiz || quiz.ownerId !== userId) {
        throw new http_errors_1.default.Forbidden('You are not allowed to add questions to this quiz');
    }
    const questionId = (0, uuid_1.v4)();
    const quizQuestion = {
        PK: `QUIZ#${quizId}`,
        SK: `QUESTION#${questionId}`,
        question,
        answer,
        longitude,
        latitude,
    };
    const putCommand = new lib_dynamodb_1.PutCommand({
        TableName: dynamodb_1.TABLE_NAME,
        Item: quizQuestion,
    });
    await dynamodb_1.docClient.send(putCommand);
    return {
        statusCode: 201,
        body: JSON.stringify(quizQuestion),
    };
}
// Handler to delete a quiz
async function deleteQuiz(event) {
    const { quizId } = event.pathParameters;
    const userId = event.auth?.userId;
    // First, verify that the current user owns the quiz
    const getQuizCommand = new lib_dynamodb_1.GetCommand({
        TableName: dynamodb_1.TABLE_NAME,
        Key: {
            PK: `QUIZ#${quizId}`,
            SK: `METADATA#${quizId}`,
        },
    });
    const { Item: quiz } = await dynamodb_1.docClient.send(getQuizCommand);
    if (!quiz || quiz.ownerId !== userId) {
        throw new http_errors_1.default.Forbidden('You are not allowed to delete this quiz');
    }
    // Get all questions to delete them along with the quiz
    const queryCommand = new lib_dynamodb_1.QueryCommand({
        TableName: dynamodb_1.TABLE_NAME,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: {
            ':pk': `QUIZ#${quizId}`,
        },
    });
    const { Items: quizItems } = await dynamodb_1.docClient.send(queryCommand);
    if (quizItems && quizItems.length > 0) {
        for (const item of quizItems) {
            const deleteCommand = new lib_dynamodb_1.DeleteCommand({
                TableName: dynamodb_1.TABLE_NAME,
                Key: {
                    PK: item.PK,
                    SK: item.SK,
                },
            });
            await dynamodb_1.docClient.send(deleteCommand);
        }
    }
    return {
        statusCode: 200,
        body: JSON.stringify({ message: 'Quiz deleted successfully' }),
    };
}
// Middy wrappers
exports.createQuizHandler = (0, core_1.default)(createQuiz)
    .use((0, auth_1.authMiddleware)())
    .use((0, http_json_body_parser_1.default)())
    .use((0, http_error_handler_1.default)());
exports.getQuizzesHandler = (0, core_1.default)(getQuizzes)
    .use((0, http_error_handler_1.default)());
exports.getQuizQuestionsHandler = (0, core_1.default)(getQuizQuestions)
    .use((0, http_error_handler_1.default)());
exports.createQuizQuestionHandler = (0, core_1.default)(createQuizQuestion)
    .use((0, auth_1.authMiddleware)())
    .use((0, http_json_body_parser_1.default)())
    .use((0, http_error_handler_1.default)());
exports.deleteQuizHandler = (0, core_1.default)(deleteQuiz)
    .use((0, auth_1.authMiddleware)())
    .use((0, http_error_handler_1.default)());
