import { BaseForumHandler } from './BaseForumHandler';
import { ForumValidationRequest, ForumValidationResult } from './IManejadorPregunta';
import { IUserRepository } from '../../../domain/repositories';
import { AppDataSource, Enrollment } from '@uniconnect/database';

export class ValidarMatriculaHandler extends BaseForumHandler {
  private userRepo: IUserRepository;
  private enrollmentRepo = AppDataSource.getRepository(Enrollment);

  constructor(userRepo: IUserRepository) {
    super();
    this.userRepo = userRepo;
  }

  async manejar(request: ForumValidationRequest): Promise<ForumValidationResult> {
    const { authorId, subjectId } = request;

    if (!authorId || !subjectId) {
      return this.retornarError('Falta información del autor o asignatura.', 'MISSING_IDS');
    }

    try {
      const user = await this.userRepo.findById(authorId);
      if (!user) {
        return this.retornarError('El perfil de estudiante no existe en el sistema.', 'PROFILE_NOT_FOUND');
      }

      const enrollment = await this.enrollmentRepo.findOne({
        where: { id_user: authorId, id_course: subjectId },
      });

      if (!enrollment) {
        return this.retornarError(
          'No tienes permiso para publicar aquí. Debes estar matriculado en esta asignatura.',
          'NOT_ENROLLED'
        );
      }
    } catch (error) {
      console.error('[ValidarMatriculaHandler] Error validando matrícula:', error);
      return this.retornarError('Error al validar la matrícula del estudiante.', 'INTERNAL_ERROR');
    }

    return await super.manejar(request);
  }
}
