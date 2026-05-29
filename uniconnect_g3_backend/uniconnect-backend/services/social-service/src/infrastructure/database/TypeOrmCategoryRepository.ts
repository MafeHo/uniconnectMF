import { AppDataSource } from '@uniconnect/database';
import { Program } from '@uniconnect/database';
import { Category } from '../../domain/repositories';

export class TypeOrmCategoryRepository {
  private repo = AppDataSource.getRepository(Program);

  async findAll(): Promise<Category[]> {
    const programs = await this.repo.find();
    return programs.map((p) => ({
      id: p.id_program,
      name: p.name || '',
    }));
  }
}
