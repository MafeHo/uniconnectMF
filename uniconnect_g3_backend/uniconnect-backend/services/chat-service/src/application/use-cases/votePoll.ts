import { IGroupMessageRepository, IGroupMemberRepository } from '../../domain/repositories';
import chatSubject from '../observer/ChatSubject';
import { ChatEvents } from '../../domain/observer/ISubject';

export class VotePoll {
  private groupMessageRepo: IGroupMessageRepository;
  private groupMemberRepo: IGroupMemberRepository;

  constructor(
    groupMessageRepo: IGroupMessageRepository,
    groupMemberRepo: IGroupMemberRepository
  ) {
    this.groupMessageRepo = groupMessageRepo;
    this.groupMemberRepo = groupMemberRepo;
  }

  async execute(
    groupId: number,
    messageId: number,
    userId: number,
    optionIndex: number
  ): Promise<Record<string, unknown>> {
    const isMember = await this.groupMemberRepo.isMember(groupId, userId);
    if (!isMember) {
      const err = new Error('El usuario no es miembro del grupo de estudio') as Error & { codigo?: string };
      err.codigo = 'NOT_A_MEMBER';
      throw err;
    }

    const msg = await this.groupMessageRepo.getById(groupId, messageId);
    if (!msg) {
      const err = new Error('La encuesta no fue encontrada') as Error & { codigo?: string };
      err.codigo = 'POLL_NOT_FOUND';
      throw err;
    }

    const metadata = (msg.metadata || {}) as Record<string, any>;
    const encuesta = metadata.encuesta || msg.encuesta;

    if (!encuesta) {
      const err = new Error('El mensaje especificado no contiene una encuesta') as Error & { codigo?: string };
      err.codigo = 'NOT_A_POLL';
      throw err;
    }

    if (encuesta.isClosed) {
      const err = new Error('La encuesta ya está cerrada') as Error & { codigo?: string };
      err.codigo = 'POLL_CLOSED';
      throw err;
    }

    const closesAtTime = new Date(encuesta.closesAt).getTime();
    if (closesAtTime < Date.now()) {
      const err = new Error('La encuesta ya ha expirado') as Error & { codigo?: string };
      err.codigo = 'POLL_EXPIRED';
      throw err;
    }

    if (optionIndex < 0 || optionIndex >= encuesta.options.length) {
      const err = new Error('La opción seleccionada es inválida') as Error & { codigo?: string };
      err.codigo = 'INVALID_OPTION';
      throw err;
    }

    const votes = (encuesta.votes || {}) as Record<string, number[]>;
    
    encuesta.options.forEach((_: string, idx: number) => {
      const key = String(idx);
      if (!votes[key]) {
        votes[key] = [];
      }
    });

    for (const key of Object.keys(votes)) {
      if (Array.isArray(votes[key]) && votes[key].includes(userId)) {
        const err = new Error('Ya registraste tu voto en esta encuesta') as Error & { codigo?: string };
        err.codigo = 'DUPLICATE_VOTE';
        throw err;
      }
    }

    const optionKey = String(optionIndex);
    votes[optionKey].push(userId);

    const totalVotes = Object.values(votes).reduce((sum, arr) => sum + arr.length, 0);
    const results = encuesta.options.map((optionText: string, idx: number) => {
      const optVotes = (votes[String(idx)] || []).length;
      return {
        text: optionText,
        votes: optVotes,
        percentage: totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0,
        voters: votes[String(idx)] || []
      };
    });

    encuesta.votes = votes;
    metadata.encuesta = encuesta;

    await this.groupMessageRepo.update(groupId, messageId, {
      metadata: metadata
    });

    chatSubject.notify(ChatEvents.ENCUESTA_ACTUALIZADA, {
      groupId,
      messageId,
      results,
      totalVotes
    });

    return {
      success: true,
      results,
      totalVotes
    };
  }
}
