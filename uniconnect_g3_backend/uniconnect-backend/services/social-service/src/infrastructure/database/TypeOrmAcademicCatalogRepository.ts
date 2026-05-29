import { AppDataSource } from '@uniconnect/database';
import { Course } from '@uniconnect/database';
import { Subject } from '../../domain/repositories';

export class TypeOrmAcademicCatalogRepository {
  private repo = AppDataSource.getRepository(Course);

  async findSubjectById(subjectId: number): Promise<Subject | null> {
    const course = await this.repo.findOne({ where: { id_course: subjectId } });
    if (!course) return null;
    return this.mapToDomain(course);
  }

  async findSubjectsByIds(subjectIds: number[]): Promise<Subject[]> {
    const courses = await this.repo.findByIds(subjectIds);
    return courses.map((c) => this.mapToDomain(c));
  }

  async getSubjectById(subjectId: number): Promise<Subject | null> {
    return this.findSubjectById(subjectId);
  }

  async getAllSubjects(): Promise<Subject[]> {
    const courses = await this.repo.find();
    return courses.map((c) => this.mapToDomain(c));
  }

  private mapToDomain(entity: Course): Subject {
    return {
      id: entity.id_course,
      name: entity.name || '',
    };
  }
}
