import { User } from '@uniconnect/database';
import { IAcademicProfileRepository, IUserRepository, IAcademicCatalogRepository, Subject } from '../../domain/repositories';

export default class GetFullProfile {
  private academicProfileRepo: IAcademicProfileRepository;
  private userRepo: IUserRepository;
  private catalogRepo: IAcademicCatalogRepository;

  constructor(
    academicProfileRepo: IAcademicProfileRepository,
    userRepo: IUserRepository,
    catalogRepo: IAcademicCatalogRepository
  ) {
    this.academicProfileRepo = academicProfileRepo;
    this.userRepo = userRepo;
    this.catalogRepo = catalogRepo;
  }

  async execute(studentId: number): Promise<User> {
    const [profileData, userData] = await Promise.all([
      this.academicProfileRepo.findByStudentId(studentId),
      this.userRepo.findById(studentId)
    ]);

    if (!userData) {
      throw new Error('PROFILE_NOT_FOUND');
    }

    const facultyId = profileData?.facultyId || (userData as any).faculty_id;
    const academicLevelId = profileData?.academicLevelId || (userData as any).academic_level_id;
    const formationLevelId = profileData?.formationLevelId || (userData as any).formation_level_id;
    const careerId = profileData?.careerId || (userData as any).career_id;

    const [faculty, academicLevel, formationLevel, career, subjectDocs] = await Promise.all([
      facultyId ? this.catalogRepo.getFacultyById(facultyId) : Promise.resolve(null),
      academicLevelId ? this.catalogRepo.getAcademicLevelById(academicLevelId) : Promise.resolve(null),
      formationLevelId ? this.catalogRepo.getFormationLevelById(formationLevelId) : Promise.resolve(null),
      careerId ? this.catalogRepo.getCareerById(careerId) : Promise.resolve(null),
      profileData?.subjects && profileData.subjects.length > 0
        ? this.catalogRepo.getSubjectsByIds(profileData.subjects)
        : Promise.resolve([] as Subject[])
    ]);

    const result = {
      ...userData,
      userName: (userData as any).full_name || 'Sin nombre',
      facultyName: faculty ? faculty.name : 'No especificada',
      academicLevelName: academicLevel ? academicLevel.name : 'No especificado',
      formationLevelName: formationLevel ? formationLevel.name : 'No especificado',
      careerName: career ? career.name : 'No encontrada',
      subjectNames: subjectDocs.map((d: Subject) => d.exists !== false ? d.name : 'Materia desconocida')
    };

    return result as unknown as User;
  }
}
