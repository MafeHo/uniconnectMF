import { IForumAnswerRepository, IForumQuestionRepository, IUserRepository } from '../../../domain/repositories';
import { ForumAnswer } from '../../../domain/ForumAnswer';
import { ISubject } from '../../../domain/observer/ISubject';
import { AppDataSource, Enrollment } from '@uniconnect/database';

export interface AnswerQuestionData {
  body: string;
  authorId: number;
  authorName: string;
}

export class AnswerQuestion {
  private forumAnswerRepo: IForumAnswerRepository;
  private forumQuestionRepo: IForumQuestionRepository;
  private userRepo: IUserRepository;
  private studyGroupSubject: ISubject;
  private enrollmentRepo = AppDataSource.getRepository(Enrollment);

  constructor(
    forumAnswerRepo: IForumAnswerRepository,
    forumQuestionRepo: IForumQuestionRepository,
    userRepo: IUserRepository,
    studyGroupSubject: ISubject
  ) {
    this.forumAnswerRepo = forumAnswerRepo;
    this.forumQuestionRepo = forumQuestionRepo;
    this.userRepo = userRepo;
    this.studyGroupSubject = studyGroupSubject;
  }

  async execute(subjectId: number, questionId: number, data: AnswerQuestionData): Promise<ForumAnswer> {
    const user = await this.userRepo.findById(data.authorId);
    if (!user) {
      throw new Error('PROFILE_NOT_FOUND');
    }

    const enrollment = await this.enrollmentRepo.findOne({
      where: { id_user: data.authorId, id_course: subjectId },
    });
    if (!enrollment) {
      throw new Error('NOT_ENROLLED');
    }

    const question = await this.forumQuestionRepo.findById(subjectId, questionId);
    if (!question) {
      throw new Error('QUESTION_NOT_FOUND');
    }

    const answer = new ForumAnswer({
      questionId,
      body: data.body,
      authorId: data.authorId,
      authorName: data.authorName,
      isAccepted: false,
      voteCount: 0,
      votes: {},
    });

    answer.validate();

    const answerId = await this.forumAnswerRepo.create(subjectId, questionId, answer);
    answer.id = answerId;

    try {
      this.studyGroupSubject.notify('RESPUESTA_PUBLICADA', {
        subjectId,
        questionId,
        questionTitle: question.title,
        answerId,
        authorName: answer.authorName,
        targetUserId: question.authorId,
      });
    } catch (err) {
      console.warn('[AnswerQuestion] Error enviando notificación:', err);
    }

    return answer;
  }
}

export default AnswerQuestion;
