import { In, Repository } from 'typeorm';
import { AppDataSource, Faculty, Career, Subject, Section, AcademicLevel, FormationLevel, AcademicMapping } from '@uniconnect/database';
import { IAcademicCatalogRepository } from '../../domain/repositories';
import {
  Faculty as FacultyModel,
  Career as CareerModel,
  Subject as SubjectModel,
  Section as SectionModel,
  AcademicLevel as AcademicLevelModel,
  FormationLevel as FormationLevelModel,
  AcademicMapping as AcademicMappingModel,
} from '../../domain/models';

export class TypeOrmAcademicCatalogRepository implements IAcademicCatalogRepository {
  private facultyRepo: Repository<Faculty>;
  private careerRepo: Repository<Career>;
  private subjectRepo: Repository<Subject>;
  private sectionRepo: Repository<Section>;
  private academicLevelRepo: Repository<AcademicLevel>;
  private formationLevelRepo: Repository<FormationLevel>;
  private academicMappingRepo: Repository<AcademicMapping>;

  constructor() {
    this.facultyRepo = AppDataSource.getRepository(Faculty);
    this.careerRepo = AppDataSource.getRepository(Career);
    this.subjectRepo = AppDataSource.getRepository(Subject);
    this.sectionRepo = AppDataSource.getRepository(Section);
    this.academicLevelRepo = AppDataSource.getRepository(AcademicLevel);
    this.formationLevelRepo = AppDataSource.getRepository(FormationLevel);
    this.academicMappingRepo = AppDataSource.getRepository(AcademicMapping);
  }

  async getAllFaculties(): Promise<FacultyModel[]> {
    const faculties = await this.facultyRepo.find();
    return faculties.map(f => ({ id: String(f.id_faculty), name: f.name, code: f.code, description: f.description }) as FacultyModel);
  }

  async getAllCareers(): Promise<CareerModel[]> {
    const careers = await this.careerRepo.find();
    return careers.map(c => ({ id: String(c.id_career), name: c.name, code: c.code, description: c.description, facultyId: c.id_faculty ? String(c.id_faculty) : undefined }) as CareerModel);
  }

  async getAllSubjects(): Promise<SubjectModel[]> {
    const subjects = await this.subjectRepo.find();
    return subjects.map((s: Subject) => ({ id: String(s.id_subject), name: s.name, code: s.code, description: s.description, credits: s.credits }) as SubjectModel);
  }

  async getSubjectById(id: string): Promise<SubjectModel | null> {
    const subject = await this.subjectRepo.findOne({ where: { id_subject: parseInt(id, 10) } });
    if (!subject) return null;
    return { id: String(subject.id_subject), name: subject.name, code: subject.code, description: subject.description, credits: subject.credits } as SubjectModel;
  }

  async getSubjectsByIds(ids: string[]): Promise<Array<Partial<SubjectModel> & { id: string; exists: boolean }>> {
    if (!ids || ids.length === 0) return [];
    const numericIds = ids.map(id => parseInt(id, 10));
    const subjects = await this.subjectRepo.findBy({ id_subject: In(numericIds) });
    return ids.map(id => {
      const found = subjects.find((s: Subject) => s.id_subject === parseInt(id, 10));
      return found
        ? { id, exists: true, name: found.name, code: found.code, description: found.description, credits: found.credits }
        : { id, exists: false };
    });
  }

  async getSectionsByCareerId(careerId: string): Promise<SectionModel[]> {
    const sections = await this.sectionRepo.find({ where: { id_career: parseInt(careerId, 10) } });
    return sections.map((s: Section) => ({ id: String(s.id_section), name: s.name, code: s.code, careerId: s.id_career ? String(s.id_career) : undefined }) as SectionModel);
  }

  async getMappingsByFilter(filter: {
    facultyId?: string;
    academicLevelId?: string;
    formationLevelId?: string;
    careerId?: string;
  }): Promise<AcademicMappingModel[]> {
    const where: Record<string, unknown> = {};
    if (filter.facultyId) where.id_faculty = parseInt(filter.facultyId, 10);
    if (filter.academicLevelId) where.id_academic_level = parseInt(filter.academicLevelId, 10);
    if (filter.formationLevelId) where.id_formation_level = parseInt(filter.formationLevelId, 10);
    if (filter.careerId) where.id_career = parseInt(filter.careerId, 10);

    const mappings = await this.academicMappingRepo.find({ where });
    return mappings.map((m: AcademicMapping) => ({
      id: String(m.id_mapping),
      facultyId: m.id_faculty ? String(m.id_faculty) : undefined,
      academicLevelId: m.id_academic_level ? String(m.id_academic_level) : undefined,
      formationLevelId: m.id_formation_level ? String(m.id_formation_level) : undefined,
      careerId: m.id_career ? String(m.id_career) : undefined,
    }) as AcademicMappingModel);
  }

  async getMappingById(id: string): Promise<AcademicMappingModel | null> {
    const mapping = await this.academicMappingRepo.findOne({ where: { id_mapping: parseInt(id, 10) } });
    if (!mapping) return null;
    return {
      id: String(mapping.id_mapping),
      facultyId: mapping.id_faculty ? String(mapping.id_faculty) : undefined,
      academicLevelId: mapping.id_academic_level ? String(mapping.id_academic_level) : undefined,
      formationLevelId: mapping.id_formation_level ? String(mapping.id_formation_level) : undefined,
      careerId: mapping.id_career ? String(mapping.id_career) : undefined,
    } as AcademicMappingModel;
  }

  async getAcademicLevelById(id: string): Promise<AcademicLevelModel | null> {
    if (!id) return null;
    const level = await this.academicLevelRepo.findOne({ where: { id_academic_level: parseInt(id, 10) } });
    if (!level) return null;
    return { id: String(level.id_academic_level), name: level.name, code: level.code } as AcademicLevelModel;
  }

  async getFormationLevelById(id: string): Promise<FormationLevelModel | null> {
    if (!id) return null;
    const level = await this.formationLevelRepo.findOne({ where: { id_formation_level: parseInt(id, 10) } });
    if (!level) return null;
    return { id: String(level.id_formation_level), name: level.name, code: level.code } as FormationLevelModel;
  }

  async getFacultyById(id: string): Promise<FacultyModel | null> {
    if (!id) return null;
    const faculty = await this.facultyRepo.findOne({ where: { id_faculty: parseInt(id, 10) } });
    if (!faculty) return null;
    return { id: String(faculty.id_faculty), name: faculty.name, code: faculty.code, description: faculty.description } as FacultyModel;
  }

  async getCareerById(id: string): Promise<CareerModel | null> {
    if (!id) return null;
    const career = await this.careerRepo.findOne({ where: { id_career: parseInt(id, 10) } });
    if (!career) return null;
    return { id: String(career.id_career), name: career.name, code: career.code, description: career.description, facultyId: career.id_faculty ? String(career.id_faculty) : undefined } as CareerModel;
  }

  async getAcademicLevelsByIds(ids: string[]): Promise<AcademicLevelModel[]> {
    if (!ids || ids.length === 0) return [];
    const numericIds = ids.map(id => parseInt(id, 10));
    const levels = await this.academicLevelRepo.findBy({ id_academic_level: In(numericIds) });
    return levels.map((l: AcademicLevel) => ({ id: String(l.id_academic_level), name: l.name, code: l.code }) as AcademicLevelModel);
  }

  async getFormationLevelsByIds(ids: string[]): Promise<FormationLevelModel[]> {
    if (!ids || ids.length === 0) return [];
    const numericIds = ids.map(id => parseInt(id, 10));
    const levels = await this.formationLevelRepo.findBy({ id_formation_level: In(numericIds) });
    return levels.map((l: FormationLevel) => ({ id: String(l.id_formation_level), name: l.name, code: l.code }) as FormationLevelModel);
  }

  async getCareersByIds(ids: string[]): Promise<CareerModel[]> {
    if (!ids || ids.length === 0) return [];
    const numericIds = ids.map(id => parseInt(id, 10));
    const careers = await this.careerRepo.findBy({ id_career: In(numericIds) });
    return careers.map((c: Career) => ({ id: String(c.id_career), name: c.name, code: c.code, description: c.description, facultyId: c.id_faculty ? String(c.id_faculty) : undefined }) as CareerModel);
  }
}
