import { IForumQuestionRepository } from '../../../domain/repositories';
import { IManejadorPregunta } from '../../validations/forum/IManejadorPregunta';
import { ForumQuestion } from '../../../domain/ForumQuestion';
import { ISubject } from '../../../domain/observer/ISubject';

export interface CreateQuestionData {
  title: string;
  body: string;
  authorId: number;
  authorName: string;
}

export class CreateQuestion {
  private forumQuestionRepo: IForumQuestionRepository;
  private validationChain: IManejadorPregunta;
  private studyGroupSubject: ISubject;

  constructor(
    forumQuestionRepo: IForumQuestionRepository,
    validationChain: IManejadorPregunta,
    studyGroupSubject: ISubject
  ) {
    this.forumQuestionRepo = forumQuestionRepo;
    this.validationChain = validationChain;
    this.studyGroupSubject = studyGroupSubject;
  }

  async execute(subjectId: number, data: CreateQuestionData): Promise<ForumQuestion> {
    const validationResult = await this.validationChain.manejar({
      title: data.title,
      body: data.body,
      authorId: data.authorId,
      subjectId: subjectId
    });

    if (!validationResult.esValido) {
      throw new Error(validationResult.codigo);
    }

    const question = new ForumQuestion({
      title: data.title,
      body: data.body,
      authorId: data.authorId,
      authorName: data.authorName,
      subjectId: subjectId,
      status: 'open',
      voteCount: 0,
      votes: {}
    });

    question.validate();

    const questionId = await this.forumQuestionRepo.create(subjectId, question);
    question.id = questionId;

    try {
      this.studyGroupSubject.notify('PREGUNTA_PUBLICADA', {
        subjectId,
        questionId,
        questionTitle: question.title,
        authorName: question.authorName,
        authorId: question.authorId
      });
    } catch (err) {
      console.warn('[CreateQuestion] Error notificando observer:', err);
    }

    return question;
  }
}

export default CreateQuestion;
