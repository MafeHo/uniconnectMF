import { IAcademicProfileRepository, IUserRepository } from '../../domain/repositories';

export interface SearchStudentResult {
  id_user: number;
  full_name: string;
  email: string;
  picture?: string;
  materiasIds: string[];
}

export default class SearchStudents {
  private academicProfileRepo: IAcademicProfileRepository;
  private userRepo: IUserRepository;

  constructor(academicProfileRepo: IAcademicProfileRepository, userRepo: IUserRepository) {
    this.academicProfileRepo = academicProfileRepo;
    this.userRepo = userRepo;
  }

  async execute({ name, subjectId, excludeId }: { name?: string; subjectId?: string; excludeId?: number }): Promise<SearchStudentResult[]> {
    let subjectIdsArray: string[] = [];
    if (subjectId) {
      subjectIdsArray = subjectId.split(',');
    }

    const profiles = await this.academicProfileRepo.findBySubjectFilter(
      subjectIdsArray.length > 0 ? subjectIdsArray : null
    );

    if (profiles.length === 0) return [];

    let filteredProfiles = profiles;

    if (subjectId && subjectId.includes(',')) {
      filteredProfiles = filteredProfiles.filter(p =>
        subjectIdsArray.every(id => (p.subjects || []).includes(id))
      );
    }

    const studentIds = filteredProfiles.map(p => p.studentId);
    if (studentIds.length === 0) return [];

    const users = await this.userRepo.findByUids(studentIds.slice(0, 10));

    let results: SearchStudentResult[] = users.map((userData) => {
      const userProfile = filteredProfiles.find(p => p.studentId === userData.id_user);
      return {
        id_user: userData.id_user,
        full_name: userData.full_name || '',
        email: userData.email || '',
        picture: userData.picture || undefined,
        materiasIds: userProfile ? (userProfile.subjects || []) : []
      };
    });

    if (excludeId) results = results.filter(u => u.id_user !== excludeId);
    if (name) {
      const searchName = name.toLowerCase();
      results = results.filter(u => u.full_name.toLowerCase().includes(searchName));
    }

    return results;
  }
}
