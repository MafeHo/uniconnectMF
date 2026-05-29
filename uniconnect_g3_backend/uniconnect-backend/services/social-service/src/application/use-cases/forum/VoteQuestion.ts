import { IForumQuestionRepository, IUserRepository } from '../../../domain/repositories';
import { ForumQuestion } from '../../../domain/ForumQuestion';
import { AppDataSource, Enrollment } from '@uniconnect/database';

export class VoteQuestion {
  private forumQuestionRepo: IForumQuestionRepository;
  private userRepo: IUserRepository;
  private enrollmentRepo = AppDataSource.getRepository(Enrollment);

  constructor(
    forumQuestionRepo: IForumQuestionRepository,
    userRepo: IUserRepository
  ) {
    this.forumQuestionRepo = forumQuestionRepo;
    this.userRepo = userRepo;
  }

  async execute(subjectId: number, questionId: number, userId: number, value: 1 | -1): Promise<ForumQuestion> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new Error('PROFILE_NOT_FOUND');
    }

    const enrollment = await this.enrollmentRepo.findOne({
      where: { id_user: userId, id_course: subjectId },
    });
    if (!enrollment) {
      throw new Error('NOT_ENROLLED');
    }

    const question = await this.forumQuestionRepo.findById(subjectId, questionId);
    if (!question) {
      throw new Error('QUESTION_NOT_FOUND');
    }

    question.applyVote(String(userId), value);

    await this.forumQuestionRepo.update(subjectId, questionId, {
      votes: question.votes,
      voteCount: question.voteCount,
      updatedAt: question.updatedAt,
    });

    return question;
  }
}

export default VoteQuestion;
