import { User } from '@uniconnect/database';
import { IAcademicProfileRepository, IUserRepository } from '../../domain/repositories';
import GetFullProfile from './getFullProfile';

export interface SaveProfileInput {
  studentId: number;
  biography?: string;
  showEmail?: boolean;
  phone?: string;
  age?: string | number;
  studyPreference?: string;
  facultyId?: string;
  academicLevelId?: string;
  formationLevelId?: string;
  careerId?: string;
  subjects?: string[];
}

export default class SaveAcademicProfile {
  private academicProfileRepo: IAcademicProfileRepository;
  private userRepo: IUserRepository;
  private getFullProfileUseCase: GetFullProfile;

  constructor(
    academicProfileRepo: IAcademicProfileRepository,
    userRepo: IUserRepository,
    _catalogRepo: unknown,
    getFullProfileUseCase: GetFullProfile
  ) {
    this.academicProfileRepo = academicProfileRepo;
    this.userRepo = userRepo;
    this.getFullProfileUseCase = getFullProfileUseCase;
  }

  async execute(data: SaveProfileInput): Promise<User> {
    const {
      studentId,
      biography,
      phone,
      age,
      facultyId,
      academicLevelId,
      formationLevelId,
      careerId,
      subjects,
    } = data;

    console.log('DATOS RECIBIDOS PARA GUARDAR:', data);

    // Guardar información personal en User (campos que existen en la entidad)
    const personalInfo: Partial<User> = {};
    if (biography !== undefined) personalInfo.picture = biography;
    if (phone !== undefined) personalInfo.cell_phone = phone;
    if (age !== undefined) {
      personalInfo.current_semester = typeof age === 'string' ? parseInt(age, 10) : age;
    }

    if (Object.keys(personalInfo).length > 0) {
      await this.userRepo.save(studentId, personalInfo);
    }

    // Guardar información académica directamente en User (ADR-001)
    await this.academicProfileRepo.save(studentId, {
      facultyId,
      careerId,
      academicLevelId,
      formationLevelId,
      subjects: subjects || [],
    });

    const result = await this.getFullProfileUseCase.execute(studentId);
    console.log('PERFIL COMPLETO RETORNADO TRAS GUARDAR:', result);
    return result;
  }
}
