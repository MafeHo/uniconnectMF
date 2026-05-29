import { IForumAnswerRepository, IForumQuestionRepository } from '../../../domain/repositories';
import { ForumAnswer } from '../../../domain/ForumAnswer';

export class GetQuestionAnswers {
  private forumAnswerRepo: IForumAnswerRepository;
  private forumQuestionRepo: IForumQuestionRepository;

  constructor(
    forumAnswerRepo: IForumAnswerRepository,
    forumQuestionRepo: IForumQuestionRepository
  ) {
    this.forumAnswerRepo = forumAnswerRepo;
    this.forumQuestionRepo = forumQuestionRepo;
  }

  async execute(subjectId: number, questionId: number): Promise<ForumAnswer[]> {
    const question = await this.forumQuestionRepo.findById(subjectId, questionId);
    if (!question) {
      throw new Error('QUESTION_NOT_FOUND');
    }

    return await this.forumAnswerRepo.findByQuestionId(subjectId, questionId);
  }
}

export default GetQuestionAnswers;
