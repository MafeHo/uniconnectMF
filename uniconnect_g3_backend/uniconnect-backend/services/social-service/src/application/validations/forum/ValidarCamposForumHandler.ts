import { BaseForumHandler } from './BaseForumHandler';
import { ForumValidationRequest, ForumValidationResult } from './IManejadorPregunta';

export class ValidarCamposForumHandler extends BaseForumHandler {
  async manejar(request: ForumValidationRequest): Promise<ForumValidationResult> {
    const { title, body } = request;

    if (!title || title.trim().length < 5) {
      return this.retornarError('El título es requerido y debe tener al menos 5 caracteres.', 'INVALID_TITLE');
    }

    if (title.trim().length > 100) {
      return this.retornarError('El título no puede superar los 100 caracteres.', 'INVALID_TITLE');
    }

    if (!body || body.trim().length < 10) {
      return this.retornarError('El cuerpo de la pregunta es requerido y debe tener al menos 10 caracteres.', 'INVALID_BODY');
    }

    if (body.trim().length > 2000) {
      return this.retornarError('El cuerpo no puede superar los 2000 caracteres.', 'INVALID_BODY');
    }

    return await super.manejar(request);
  }
}
