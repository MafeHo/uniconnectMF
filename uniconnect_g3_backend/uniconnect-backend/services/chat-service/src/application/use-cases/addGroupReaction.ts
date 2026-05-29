import { IGroupMessageRepository } from '../../domain/repositories';
import { ISocketService } from './addReaction';

export class AddGroupReaction {
    private groupMessageRepo: IGroupMessageRepository;
    private socketService: ISocketService | null;

    constructor(groupMessageRepo: IGroupMessageRepository, socketService?: ISocketService) {
        this.groupMessageRepo = groupMessageRepo;
        this.socketService = socketService || null;
    }

    async execute(groupId: number, messageId: number, emoji: string, userId: number): Promise<Record<string, unknown>> {
        const message = await this.groupMessageRepo.getById(groupId, messageId);
        if (!message) throw new Error('GROUP_MESSAGE_NOT_FOUND');

        const metadata = (message.metadata as Record<string, unknown>) || {};
        const reactions = ((metadata as any).reacciones || {}) as Record<string, { count: number; users: number[] }>;

        if (!reactions[emoji]) {
            reactions[emoji] = { count: 0, users: [] };
        }

        const userIndex = reactions[emoji].users.indexOf(userId);
        if (userIndex === -1) {
            reactions[emoji].count += 1;
            reactions[emoji].users.push(userId);
        } else {
            reactions[emoji].count -= 1;
            reactions[emoji].users.splice(userIndex, 1);
            if (reactions[emoji].count <= 0) {
                delete reactions[emoji];
            }
        }

        await this.groupMessageRepo.update(groupId, messageId, { metadata: { ...metadata, reacciones: reactions } });

        if (this.socketService && this.socketService.emitToGroup) {
            this.socketService.emitToGroup(groupId, 'message_updated', {
                messageId,
                reacciones: reactions
            });
        }

        return reactions;
    }
}
