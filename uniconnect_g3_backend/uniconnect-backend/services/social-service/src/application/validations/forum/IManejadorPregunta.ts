import { ForumQuestion } from '../../../domain/ForumQuestion';

export interface ForumValidationRequest {
  title: string;
  body: string;
  authorId: number;
  subjectId: number;
  questionDecorada?: ForumQuestion;
  [key: string]: unknown;
}

export interface ForumValidationResult {
  esValido: boolean;
  error: string | null;
  codigo: string;
  question?: ForumQuestion;
}

export interface IManejadorPregunta {
  setSiguiente(handler: IManejadorPregunta): IManejadorPregunta;
  manejar(request: ForumValidationRequest): Promise<ForumValidationResult>;
}
