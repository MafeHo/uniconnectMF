import { Repository } from 'typeorm';
import { AppDataSource, User } from '@uniconnect/database';

export interface AcademicProfileData {
  studentId: number;
  mappingId: string;
  subjects: string[];
  updatedAt: Date;
  facultyId?: string;
  academicLevelId?: string;
  formationLevelId?: string;
  careerId?: string;
}

export interface IAcademicProfileRepository {
  findByStudentId(studentId: number): Promise<AcademicProfileData | null>;
  save(studentId: number, data: Partial<AcademicProfileData>): Promise<void>;
  findBySubjectFilter(subjects: string[] | null): Promise<AcademicProfileData[]>;
}

export class TypeOrmAcademicProfileRepository implements IAcademicProfileRepository {
  private repo: Repository<User>;

  constructor() {
    this.repo = AppDataSource.getRepository(User);
  }

  async findByStudentId(studentId: number): Promise<AcademicProfileData | null> {
    const user = await this.repo.findOne({ where: { id_user: studentId } });
    if (!user) return null;

    return {
      studentId: user.id_user,
      mappingId: '',
      subjects: user.subjects || [],
      updatedAt: user.updated_at || new Date(),
      facultyId: user.faculty_id || undefined,
      careerId: user.career_id || undefined,
      academicLevelId: user.academic_level_id || undefined,
      formationLevelId: user.formation_level_id || undefined,
    };
  }

  async save(studentId: number, data: Partial<AcademicProfileData>): Promise<void> {
    const updateData: Partial<User> = {};

    if (data.facultyId !== undefined) updateData.faculty_id = data.facultyId;
    if (data.careerId !== undefined) updateData.career_id = data.careerId;
    if (data.academicLevelId !== undefined) updateData.academic_level_id = data.academicLevelId;
    if (data.formationLevelId !== undefined) updateData.formation_level_id = data.formationLevelId;
    if (data.subjects !== undefined) updateData.subjects = data.subjects;

    await this.repo.update(studentId, updateData);
  }

  async findBySubjectFilter(subjects: string[] | null): Promise<AcademicProfileData[]> {
    const qb = this.repo.createQueryBuilder('u');

    if (subjects && subjects.length > 0) {
      const conditions = subjects.map((_s, i) => `u.subjects LIKE :subject${i}`);
      const params = subjects.reduce(
        (acc, s, i) => ({ ...acc, [`subject${i}`]: `%,${s},%` }),
        {}
      );
      qb.where(`(${conditions.join(' OR ')})`, params);
    }

    const users = await qb.getMany();

    return users.map((u) => ({
      studentId: u.id_user,
      mappingId: '',
      subjects: u.subjects || [],
      updatedAt: u.updated_at || new Date(),
      facultyId: u.faculty_id || undefined,
      careerId: u.career_id || undefined,
      academicLevelId: u.academic_level_id || undefined,
      formationLevelId: u.formation_level_id || undefined,
    }));
  }
}
