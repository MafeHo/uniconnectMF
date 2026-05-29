import 'reflect-metadata';
import { AppDataSource, Faculty, Career, Subject, Section, AcademicLevel, FormationLevel, AcademicMapping } from '@uniconnect/database';

async function seed() {
  try {
    await AppDataSource.initialize();
    console.log('✅ PostgreSQL conectado');

    const facultyRepo = AppDataSource.getRepository(Faculty);
    const careerRepo = AppDataSource.getRepository(Career);
    const subjectRepo = AppDataSource.getRepository(Subject);
    const sectionRepo = AppDataSource.getRepository(Section);
    const academicLevelRepo = AppDataSource.getRepository(AcademicLevel);
    const formationLevelRepo = AppDataSource.getRepository(FormationLevel);
    const mappingRepo = AppDataSource.getRepository(AcademicMapping);

    // Check if already seeded
    const existingFaculties = await facultyRepo.count();
    if (existingFaculties > 0) {
      console.log('⚠️  Catálogo ya contiene datos. Saltando seed.');
      process.exit(0);
    }

    // Seed Formation Levels
    const formationLevels = await formationLevelRepo.save([
      { name: 'Pregrado', code: 'PRE' },
      { name: 'Posgrado', code: 'POS' },
      { name: 'Doctorado', code: 'DOC' },
      { name: 'Especialización', code: 'ESP' },
      { name: 'Diplomado', code: 'DIP' },
    ]);
    console.log(`✅ ${formationLevels.length} formation levels creados`);

    // Seed Academic Levels
    const academicLevels = await academicLevelRepo.save([
      { name: 'Básico', code: 'BAS' },
      { name: 'Intermedio', code: 'INT' },
      { name: 'Avanzado', code: 'AVZ' },
      { name: 'Complementario', code: 'COMP' },
    ]);
    console.log(`✅ ${academicLevels.length} academic levels creados`);

    // Seed Faculties
    const faculties = await facultyRepo.save([
      { name: 'Facultad de Ciencias Exactas y Naturales', code: 'FCEN', description: 'Ciencias exactas, naturales y computación' },
      { name: 'Facultad de Ingeniería', code: 'FI', description: 'Ingenierías y tecnologías' },
      { name: 'Facultad de Ciencias Económicas y Administrativas', code: 'FCEA', description: 'Economía, administración y contaduría' },
      { name: 'Facultad de Ciencias Jurídicas', code: 'FCJ', description: 'Derecho y ciencias jurídicas' },
      { name: 'Facultad de Artes y Humanidades', code: 'FAH', description: 'Artes, letras y humanidades' },
      { name: 'Facultad de Ciencias de la Salud', code: 'FCS', description: 'Medicina, enfermería y salud' },
    ]);
    console.log(`✅ ${faculties.length} faculties creadas`);

    // Seed Careers
    const careers = await careerRepo.save([
      { name: 'Ingeniería de Sistemas', code: 'IS', description: 'Desarrollo de software y sistemas', id_faculty: 2 },
      { name: 'Ingeniería Industrial', code: 'II', description: 'Optimización de procesos industriales', id_faculty: 2 },
      { name: 'Matemáticas', code: 'MAT', description: 'Matemáticas puras y aplicadas', id_faculty: 1 },
      { name: 'Física', code: 'FIS', description: 'Física teórica y experimental', id_faculty: 1 },
      { name: 'Administración de Empresas', code: 'ADE', description: 'Gestión empresarial', id_faculty: 3 },
      { name: 'Contaduría Pública', code: 'CP', description: 'Contabilidad y auditoría', id_faculty: 3 },
      { name: 'Derecho', code: 'DER', description: 'Ciencias jurídicas', id_faculty: 4 },
      { name: 'Medicina', code: 'MED', description: 'Medicina y cirugía', id_faculty: 6 },
      { name: 'Enfermería', code: 'ENF', description: 'Cuidado y enfermería', id_faculty: 6 },
      { name: 'Artes Plásticas', code: 'AP', description: 'Artes visuales y plásticas', id_faculty: 5 },
    ]);
    console.log(`✅ ${careers.length} careers creadas`);

    // Seed Subjects
    const subjects = await subjectRepo.save([
      { name: 'Cálculo Diferencial', code: 'MAT101', description: 'Límites, derivadas y aplicaciones', credits: 4 },
      { name: 'Cálculo Integral', code: 'MAT102', description: 'Integrales y aplicaciones', credits: 4 },
      { name: 'Álgebra Lineal', code: 'MAT103', description: 'Matrices, vectores y espacios vectoriales', credits: 3 },
      { name: 'Programación I', code: 'IS101', description: 'Fundamentos de programación', credits: 4 },
      { name: 'Programación II', code: 'IS102', description: 'Programación orientada a objetos', credits: 4 },
      { name: 'Estructuras de Datos', code: 'IS201', description: 'Listas, pilas, colas, árboles y grafos', credits: 4 },
      { name: 'Base de Datos', code: 'IS301', description: 'Diseño y administración de bases de datos', credits: 4 },
      { name: 'Física Mecánica', code: 'FIS101', description: 'Mecánica clásica', credits: 4 },
      { name: 'Química General', code: 'QUI101', description: 'Fundamentos de química', credits: 3 },
      { name: 'Estadística', code: 'MAT201', description: 'Probabilidad y estadística', credits: 3 },
    ]);
    console.log(`✅ ${subjects.length} subjects creadas`);

    // Seed Sections
    const sections = await sectionRepo.save([
      { name: 'Sección A - Mañana', code: 'A-M', id_career: 1 },
      { name: 'Sección B - Tarde', code: 'B-T', id_career: 1 },
      { name: 'Sección A - Mañana', code: 'A-M', id_career: 2 },
      { name: 'Sección A - Mañana', code: 'A-M', id_career: 3 },
      { name: 'Sección A - Mañana', code: 'A-M', id_career: 4 },
    ]);
    console.log(`✅ ${sections.length} sections creadas`);

    // Seed Academic Mappings
    await mappingRepo.save([
      { id_faculty: 1, id_academic_level: 1, id_formation_level: 1, id_career: 3 },
      { id_faculty: 1, id_academic_level: 1, id_formation_level: 1, id_career: 4 },
      { id_faculty: 2, id_academic_level: 1, id_formation_level: 1, id_career: 1 },
      { id_faculty: 2, id_academic_level: 1, id_formation_level: 1, id_career: 2 },
      { id_faculty: 3, id_academic_level: 1, id_formation_level: 1, id_career: 5 },
      { id_faculty: 3, id_academic_level: 1, id_formation_level: 1, id_career: 6 },
      { id_faculty: 4, id_academic_level: 1, id_formation_level: 1, id_career: 7 },
      { id_faculty: 6, id_academic_level: 1, id_formation_level: 1, id_career: 8 },
      { id_faculty: 6, id_academic_level: 1, id_formation_level: 1, id_career: 9 },
      { id_faculty: 5, id_academic_level: 1, id_formation_level: 1, id_career: 10 },
    ]);
    console.log(`✅ 10 academic mappings creados`);

    console.log('🎉 Seed completado exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en seed:', error);
    process.exit(1);
  }
}

seed();
