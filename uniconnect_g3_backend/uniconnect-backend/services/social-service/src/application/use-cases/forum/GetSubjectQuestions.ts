import { IForumQuestionRepository } from '../../../domain/repositories';
import { ForumQuestion } from '../../../domain/ForumQuestion';

export class GetSubjectQuestions {
  private forumQuestionRepo: IForumQuestionRepository;

  constructor(forumQuestionRepo: IForumQuestionRepository) {
    this.forumQuestionRepo = forumQuestionRepo;
  }

  async execute(subjectId: number, statusFilter?: string): Promise<ForumQuestion[]> {
    return this.forumQuestionRepo.findBySubjectId(subjectId, statusFilter);
  }
}

export default GetSubjectQuestions;
