import { IForumAnswerRepository, IForumQuestionRepository } from '../../../domain/repositories';
import { ISubject } from '../../../domain/observer/ISubject';
import { ForumAnswer } from '../../../domain/ForumAnswer';

export class AcceptAnswer {
  private forumAnswerRepo: IForumAnswerRepository;
  private forumQuestionRepo: IForumQuestionRepository;
  private studyGroupSubject: ISubject;

  constructor(
    forumAnswerRepo: IForumAnswerRepository,
    forumQuestionRepo: IForumQuestionRepository,
    studyGroupSubject: ISubject
  ) {
    this.forumAnswerRepo = forumAnswerRepo;
    this.forumQuestionRepo = forumQuestionRepo;
    this.studyGroupSubject = studyGroupSubject;
  }

  async execute(
    subjectId: number,
    questionId: number,
    answerId: number,
    userId: number
  ): Promise<ForumAnswer> {
    const question = await this.forumQuestionRepo.findById(subjectId, questionId);
    if (!question) {
      throw new Error('QUESTION_NOT_FOUND');
    }

    if (question.authorId !== userId) {
      throw new Error('NOT_QUESTION_AUTHOR');
    }

    const answer = await this.forumAnswerRepo.findById(subjectId, questionId, answerId);
    if (!answer) {
      throw new Error('ANSWER_NOT_FOUND');
    }

    answer.markAsAccepted();

    question.status = 'resolved';
    question.acceptedAnswerId = answerId;

    await this.forumAnswerRepo.update(subjectId, questionId, answerId, {
      isAccepted: true,
      updatedAt: answer.updatedAt
    });

    await this.forumQuestionRepo.update(subjectId, questionId, {
      status: 'resolved',
      acceptedAnswerId: answerId
    });

    try {
      this.studyGroupSubject.notify('RESPUESTA_ACEPTADA', {
        subjectId,
        questionId,
        questionTitle: question.title,
        answerId,
        authorName: answer.authorName,
        targetUserId: answer.authorId
      });
    } catch (err) {
      console.warn('[AcceptAnswer] Error notificando observers:', err);
    }

    return answer;
  }
}

export default AcceptAnswer;
