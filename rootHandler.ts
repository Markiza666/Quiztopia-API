import {
    signupHandler,
    loginHandler
} from './src/auth/handler';
import {
    createQuizHandler,
    getQuizzesHandler,
    getQuizHandler, 
    getQuizQuestionsHandler,
    createQuizQuestionHandler,
    deleteQuizHandler
} from './src/quizzes/handler';
import {
    registerQuizScoreHandler,
    getLeaderboardHandler
} from './src/leaderboard/handler';
import { swaggerHandler } from './swaggerEntry';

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
