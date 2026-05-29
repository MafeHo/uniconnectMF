import { IManejadorPregunta, ForumValidationRequest, ForumValidationResult } from './IManejadorPregunta';

export class BaseForumHandler implements IManejadorPregunta {
  protected siguiente: IManejadorPregunta | null = null;

  setSiguiente(handler: IManejadorPregunta): IManejadorPregunta {
    this.siguiente = handler;
    return handler;
  }

  async manejar(request: ForumValidationRequest): Promise<ForumValidationResult> {
    if (this.siguiente) {
      return await this.siguiente.manejar(request);
    }
    return {
      esValido: true,
      error: null,
      codigo: 'OK',
      question: request.questionDecorada
    };
  }

  protected retornarError(error: string, codigo = 'VALIDATION_ERROR'): ForumValidationResult {
    return {
      esValido: false,
      error,
      codigo
    };
  }
}
