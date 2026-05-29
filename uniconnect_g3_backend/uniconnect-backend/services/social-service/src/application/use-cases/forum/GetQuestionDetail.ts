import { IForumQuestionRepository } from '../../../domain/repositories';
import { ForumQuestion } from '../../../domain/ForumQuestion';

export class GetQuestionDetail {
  private forumQuestionRepo: IForumQuestionRepository;

  constructor(forumQuestionRepo: IForumQuestionRepository) {
    this.forumQuestionRepo = forumQuestionRepo;
  }

  async execute(subjectId: number, questionId: number): Promise<ForumQuestion | null> {
    const question = await this.forumQuestionRepo.findById(subjectId, questionId);
    if (!question) {
      throw new Error('QUESTION_NOT_FOUND');
    }
    return question;
  }
}

export default GetQuestionDetail;
