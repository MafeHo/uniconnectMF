import express, { Router } from 'express';
import { ForumController } from '../controllers/forumController';

export function createForumRoutes(controller: ForumController): Router {
  const router = express.Router();

  router.post('/:subjectId/forum', controller.createQuestion);
  router.get('/:subjectId/forum', controller.getSubjectQuestions);
  router.get('/:subjectId/forum/:questionId', controller.getQuestionDetail);
  router.post('/:subjectId/forum/:questionId/answers', controller.answerQuestion);
  router.get('/:subjectId/forum/:questionId/answers', controller.getQuestionAnswers);
  router.post('/:subjectId/forum/:questionId/vote', controller.voteQuestion);
  router.post('/:subjectId/forum/:questionId/answers/:answerId/vote', controller.voteAnswer);
  router.post('/:subjectId/forum/:questionId/answers/:answerId/accept', controller.acceptAnswer);

  return router;
}

export default createForumRoutes;
