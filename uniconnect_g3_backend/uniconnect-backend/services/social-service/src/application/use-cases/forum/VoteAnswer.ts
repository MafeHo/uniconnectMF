import { IForumAnswerRepository, IForumQuestionRepository, IUserRepository } from '../../../domain/repositories';
import { ForumAnswer } from '../../../domain/ForumAnswer';
import { AppDataSource, Enrollment } from '@uniconnect/database';

export class VoteAnswer {
  private forumAnswerRepo: IForumAnswerRepository;
  private forumQuestionRepo: IForumQuestionRepository;
  private userRepo: IUserRepository;
  private enrollmentRepo = AppDataSource.getRepository(Enrollment);

  constructor(
    forumAnswerRepo: IForumAnswerRepository,
    forumQuestionRepo: IForumQuestionRepository,
    userRepo: IUserRepository
  ) {
    this.forumAnswerRepo = forumAnswerRepo;
    this.forumQuestionRepo = forumQuestionRepo;
    this.userRepo = userRepo;
  }

  async execute(
    subjectId: number,
    questionId: number,
    answerId: number,
    userId: number,
    value: 1 | -1
  ): Promise<ForumAnswer> {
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

    const answer = await this.forumAnswerRepo.findById(subjectId, questionId, answerId);
    if (!answer) {
      throw new Error('ANSWER_NOT_FOUND');
    }

    answer.applyVote(String(userId), value);

    await this.forumAnswerRepo.update(subjectId, questionId, answerId, {
      votes: answer.votes,
      voteCount: answer.voteCount,
      updatedAt: answer.updatedAt,
    });

    return answer;
  }
}

export default VoteAnswer;
