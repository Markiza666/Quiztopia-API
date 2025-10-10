import {
    signupHandler,
    loginHandler
} from './src/auth/handler.js';
import {
    createQuizHandler,
    getQuizzesHandler,
    getQuizHandler, 
    getQuizQuestionsHandler,
    createQuizQuestionHandler,
    deleteQuizHandler
} from './src/quizzes/handler.js';
import {
    registerQuizScoreHandler,
    getLeaderboardHandler
} from './src/leaderboard/handler.js';
import { swaggerHandler } from './swaggerEntry.js';

export {
    signupHandler,
    loginHandler,
    createQuizHandler,
    getQuizzesHandler,
    getQuizHandler, 
    getQuizQuestionsHandler,
    createQuizQuestionHandler,
    deleteQuizHandler,
    registerQuizScoreHandler,
    getLeaderboardHandler,
    swaggerHandler
};
