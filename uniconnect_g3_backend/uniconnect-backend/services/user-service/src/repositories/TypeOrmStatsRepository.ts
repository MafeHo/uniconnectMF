import { Repository } from 'typeorm';
import { AppDataSource, Membership, Message } from '@uniconnect/database';
import { Estadisticas } from '@uniconnect/shared';

export interface IStatsRepository {
  getStudentStats(studentId: number): Promise<Estadisticas>;
}

export class TypeOrmStatsRepository implements IStatsRepository {
  private membershipRepo: Repository<Membership>;
  private messageRepo: Repository<Message>;

  constructor() {
    this.membershipRepo = AppDataSource.getRepository(Membership);
    this.messageRepo = AppDataSource.getRepository(Message);
  }

  async getStudentStats(studentId: number): Promise<Estadisticas> {
    const membershipRecords = await this.membershipRepo.find({
      where: { id_user: studentId },
      relations: ['group'],
    });

    const groupCount = membershipRecords.length;
    const createdGroups = membershipRecords.filter(
      (m) => m.group?.owner_id === studentId
    ).length;

    const membershipIds = membershipRecords.map((m) => m.id_membership);

    let messageCount = 0;
    if (membershipIds.length > 0) {
      messageCount = await this.messageRepo.count({
        where: membershipIds.map((id) => ({ id_membership: id })),
      });
    }

    return {
      gruposCreados: createdGroups,
      gruposParticipa: groupCount,
      mensajesEnviados: messageCount,
    };
  }
}
