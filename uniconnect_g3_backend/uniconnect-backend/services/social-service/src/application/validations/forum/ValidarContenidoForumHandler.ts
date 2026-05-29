import { BaseForumHandler } from './BaseForumHandler';
import { ForumValidationRequest, ForumValidationResult } from './IManejadorPregunta';

export class ValidarContenidoForumHandler extends BaseForumHandler {
  private palabrasProhibidas = ['ofensa', 'groseria', 'trampa', 'spam', 'ofensivo'];

  async manejar(request: ForumValidationRequest): Promise<ForumValidationResult> {
    const { title, body } = request;
    const combinacion = `${title} ${body}`.toLowerCase();

    for (const palabra of this.palabrasProhibidas) {
      if (combinacion.includes(palabra)) {
        return this.retornarError(
          `La pregunta contiene contenido inapropiado o prohibido: "${palabra}".`,
          'INVALID_CONTENT'
        );
      }
    }

    return await super.manejar(request);
  }
}
