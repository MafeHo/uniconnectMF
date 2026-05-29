import { Repository } from 'typeorm';
import { AppDataSource, Program, Course } from '@uniconnect/database';

export interface Faculty {
  id: string;
  name: string;
}

export interface Career {
  id: string;
  name: string;
}

export interface AcademicLevel {
  id: string;
  name: string;
}

export interface FormationLevel {
  id: string;
  name: string;
}

export interface AcademicMapping {
  id: string;
  facultyId: string;
  academicLevelId: string;
  formationLevelId: string;
  careerId: string;
}

export interface Subject {
  id: string;
  name: string;
  exists?: boolean;
}

export interface IAcademicCatalogRepository {
  getMappingById(id: string): Promise<AcademicMapping | null>;
  getFacultyById(id: string): Promise<Faculty | null>;
  getAcademicLevelById(id: string): Promise<AcademicLevel | null>;
  getFormationLevelById(id: string): Promise<FormationLevel | null>;
  getCareerById(id: string): Promise<Career | null>;
  getSubjectsByIds(ids: string[]): Promise<Subject[]>;
  getMappingsByFilter(filter: Partial<AcademicMapping>): Promise<AcademicMapping[]>;
}

/**
 * Repositorio de catálogo académico sobre PostgreSQL.
 *
 * Nota: En el modelo relacional, Program = Faculty y Course = Career/Subject.
 * Los campos facultyId, careerId, etc. del modelo Firestore se mapean
 * directamente a Program.id y Course.id.
 */
export class TypeOrmAcademicCatalogRepository implements IAcademicCatalogRepository {
  private programRepo: Repository<Program>;
  private courseRepo: Repository<Course>;

  constructor() {
    this.programRepo = AppDataSource.getRepository(Program);
    this.courseRepo = AppDataSource.getRepository(Course);
  }

  async getMappingById(_id: string): Promise<AcademicMapping | null> {
    // En el modelo relacional no hay "academic_mappings" como tabla separada.
    // Los mappings se resuelven directamente desde los campos en User.
    return null;
  }

  async getFacultyById(id: string): Promise<Faculty | null> {
    const program = await this.programRepo.findOne({ where: { id_program: parseInt(id, 10) } });
    return program ? { id: String(program.id_program), name: program.name || '' } : null;
  }

  async getAcademicLevelById(_id: string): Promise<AcademicLevel | null> {
    // No existe como entidad separada en el modelo relacional
    return { id: _id, name: 'N/A' };
  }

  async getFormationLevelById(_id: string): Promise<FormationLevel | null> {
    // No existe como entidad separada en el modelo relacional
    return { id: _id, name: 'N/A' };
  }

  async getCareerById(id: string): Promise<Career | null> {
    const course = await this.courseRepo.findOne({ where: { id_course: parseInt(id, 10) } });
    return course ? { id: String(course.id_course), name: course.name || '' } : null;
  }

  async getSubjectsByIds(ids: string[]): Promise<Subject[]> {
    if (!ids || ids.length === 0) return [];
    const courses = await this.courseRepo.find({
      where: ids.map((id) => ({ id_course: parseInt(id, 10) })),
    });
    const foundIds = new Set(courses.map((c) => String(c.id_course)));
    return ids.map((id) => {
      const course = courses.find((c) => String(c.id_course) === id);
      return {
        id,
        name: course?.name || 'Materia desconocida',
        exists: foundIds.has(id),
      };
    });
  }

  async getMappingsByFilter(_filter: Partial<AcademicMapping>): Promise<AcademicMapping[]> {
    // No hay tabla de mappings en el modelo relacional
    return [];
  }
}
