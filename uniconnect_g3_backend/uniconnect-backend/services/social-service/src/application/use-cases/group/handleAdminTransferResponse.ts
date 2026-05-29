import { GroupMember } from '../../../domain/GroupMember';
import { IGroupRepository, IGroupMemberRepository } from '../../../domain/repositories';
import { ISubject } from '../../../domain/observer/ISubject';

export class HandleAdminTransferResponse {
  private groupRepo: IGroupRepository;
  private groupMemberRepo: IGroupMemberRepository;
  private subject: ISubject;

  constructor(
    groupRepo: IGroupRepository,
    groupMemberRepo: IGroupMemberRepository,
    subject: ISubject
  ) {
    this.groupRepo = groupRepo;
    this.groupMemberRepo = groupMemberRepo;
    this.subject = subject;
  }

  async execute(groupId: number, candidateId: number, action: string): Promise<any> {
    const group = await this.groupRepo.findById(groupId);
    const transfer = group ? group.pendingAdminTransfer : null;
    const requesterId = transfer ? transfer.requesterId : null;

    const member = new GroupMember({
      groupId,
      userId: candidateId,
    });

    member.state = { subject: this.subject } as unknown as typeof member.state;
    member.transitionTo('PendienteTransferencia');

    if (action === 'accept') {
      await member.aceptar();

      if (member.state && member.state.constructor.name === 'TransferenciaAceptada') {
        try {
          await this.groupRepo.update(groupId, {
            creatorId: candidateId,
            pendingAdminTransfer: null,
          });

          await this.groupMemberRepo.updateRole(groupId, candidateId, 'admin');

          if (requesterId) {
            await this.groupMemberRepo.remove(groupId, requesterId);
          }

          return { success: true, message: 'Transferencia completada. Estado: TransferenciaAceptada' };
        } catch (error: unknown) {
          member.transitionTo('PendienteTransferencia');
          const errMsg = error instanceof Error ? error.message : String(error);
          throw new Error('Fallo en la persistencia, el estado se ha revertido: ' + errMsg);
        }
      }
    } else if (action === 'reject') {
      await member.rechazar();

      if (member.state && member.state.constructor.name === 'Activo') {
        try {
          await this.groupRepo.update(groupId, { pendingAdminTransfer: null });
          return { success: true, message: 'Solicitud de transferencia rechazada. Estado regresó a Activo.' };
        } catch (error: unknown) {
          member.transitionTo('PendienteTransferencia');
          const errMsg = error instanceof Error ? error.message : String(error);
          throw new Error('Fallo en la persistencia del rechazo, estado revertido: ' + errMsg);
        }
      }
    }
  }
}
export default HandleAdminTransferResponse;
