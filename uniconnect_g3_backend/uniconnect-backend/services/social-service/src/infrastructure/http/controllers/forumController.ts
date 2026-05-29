import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/errorMiddleware';
import { SocialSchemas } from '@uniconnect/api-types';

interface UseCase {
  execute(...args: any[]): Promise<any>;
}

export interface ForumUseCases {
  createQuestion: UseCase;
  getSubjectQuestions: UseCase;
  getQuestionDetail: UseCase;
  answerQuestion: UseCase;
  getQuestionAnswers: UseCase;
  voteQuestion: UseCase;
  voteAnswer: UseCase;
  acceptAnswer: UseCase;
}

export class ForumController {
  private createQuestionUC: UseCase;
  private getSubjectQuestionsUC: UseCase;
  private getQuestionDetailUC: UseCase;
  private answerQuestionUC: UseCase;
  private getQuestionAnswersUC: UseCase;
  private voteQuestionUC: UseCase;
  private voteAnswerUC: UseCase;
  private acceptAnswerUC: UseCase;

  constructor(useCases: ForumUseCases) {
    this.createQuestionUC = useCases.createQuestion;
    this.getSubjectQuestionsUC = useCases.getSubjectQuestions;
    this.getQuestionDetailUC = useCases.getQuestionDetail;
    this.answerQuestionUC = useCases.answerQuestion;
    this.getQuestionAnswersUC = useCases.getQuestionAnswers;
    this.voteQuestionUC = useCases.voteQuestion;
    this.voteAnswerUC = useCases.voteAnswer;
    this.acceptAnswerUC = useCases.acceptAnswer;
  }

  createQuestion = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId } = SocialSchemas.ForumParamsSchema.parse({ subjectId: req.params.subjectId });
    const data = SocialSchemas.CreateQuestionRequestSchema.parse(req.body);
    const result = await this.createQuestionUC.execute(subjectId, data);
    res.status(201).json(result);
  });

  getSubjectQuestions = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId } = SocialSchemas.ForumParamsSchema.parse({ subjectId: req.params.subjectId });
    const query = SocialSchemas.ForumFilterQuerySchema.parse(req.query);
    const result = await this.getSubjectQuestionsUC.execute(subjectId, query.status);
    res.json(result);
  });

  getQuestionDetail = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId, questionId } = SocialSchemas.ForumParamsSchema.parse({
      subjectId: req.params.subjectId,
      questionId: req.params.questionId
    });
    const result = await this.getQuestionDetailUC.execute(subjectId, questionId);
    res.json(result);
  });

  answerQuestion = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId, questionId } = SocialSchemas.ForumParamsSchema.parse({
      subjectId: req.params.subjectId,
      questionId: req.params.questionId
    });
    const data = SocialSchemas.AnswerQuestionRequestSchema.parse(req.body);
    const result = await this.answerQuestionUC.execute(subjectId, questionId!, data);
    res.status(201).json(result);
  });

  getQuestionAnswers = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId, questionId } = SocialSchemas.ForumParamsSchema.parse({
      subjectId: req.params.subjectId,
      questionId: req.params.questionId
    });
    const result = await this.getQuestionAnswersUC.execute(subjectId, questionId!);
    res.json(result);
  });

  voteQuestion = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId, questionId } = SocialSchemas.ForumParamsSchema.parse({
      subjectId: req.params.subjectId,
      questionId: req.params.questionId
    });
    const data = SocialSchemas.VoteRequestSchema.parse(req.body);
    const result = await this.voteQuestionUC.execute(subjectId, questionId!, data.userId, data.value);
    res.json(result);
  });

  voteAnswer = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId, questionId, answerId } = SocialSchemas.ForumParamsSchema.parse({
      subjectId: req.params.subjectId,
      questionId: req.params.questionId,
      answerId: req.params.answerId
    });
    const data = SocialSchemas.VoteRequestSchema.parse(req.body);
    const result = await this.voteAnswerUC.execute(subjectId, questionId!, answerId!, data.userId, data.value);
    res.json(result);
  });

  acceptAnswer = asyncHandler(async (req: Request, res: Response) => {
    const { subjectId, questionId, answerId } = SocialSchemas.ForumParamsSchema.parse({
      subjectId: req.params.subjectId,
      questionId: req.params.questionId,
      answerId: req.params.answerId
    });
    const data = SocialSchemas.AcceptAnswerRequestSchema.parse(req.body);
    const result = await this.acceptAnswerUC.execute(subjectId, questionId!, answerId!, data.userId);
    res.json(result);
  });
}

export default ForumController;
