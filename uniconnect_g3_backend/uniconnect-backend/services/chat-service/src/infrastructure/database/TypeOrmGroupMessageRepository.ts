import { AppDataSource } from '@uniconnect/database';
import { Message, Membership } from '@uniconnect/database';
import { LessThan, MoreThan } from 'typeorm';
import { IGroupMessageRepository } from '../../domain/repositories';

export class TypeOrmGroupMessageRepository implements IGroupMessageRepository {
  async create(groupId: number, messageData: Record<string, unknown>): Promise<string> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const senderId = messageData.senderId as number | undefined;
    if (!senderId) throw new Error('senderId is required');

    let membership = await membershipRepo.findOne({ where: { id_group: groupId, id_user: senderId } });
    if (!membership) {
      membership = membershipRepo.create({ id_group: groupId, id_user: senderId, is_admin: false, joined_at: new Date() });
      await membershipRepo.save(membership);
    }

    const metadata = messageData.metadata ? JSON.stringify(messageData.metadata) : null;
    const attachments = messageData.fileUrl ? JSON.stringify([{ url: messageData.fileUrl, name: messageData.fileName }]) : metadata;

    const message = messageRepo.create({
      id_membership: membership.id_membership!,
      text_content: (messageData.text as string) || null,
      attachments,
    } as Partial<Message>);

    const saved = await messageRepo.save(message);
    return String(saved.id_message);
  }

  async findWithPagination(groupId: number, limitCount = 20, lastMessageId?: number | null): Promise<Record<string, unknown>[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const memberships = await membershipRepo.find({ where: { id_group: groupId } });
    const membershipIds = memberships.map((m) => m.id_membership).filter((id): id is number => id !== null);

    if (membershipIds.length === 0) return [];

    const where = membershipIds.map((id) => ({ id_membership: id }));

    let messages: Message[];
    if (lastMessageId) {
      messages = await messageRepo.find({
        where: where.map((w) => ({ ...w, id_message: LessThan(lastMessageId) })),
        order: { id_message: 'DESC' },
        take: limitCount,
      });
    } else {
      messages = await messageRepo.find({
        where,
        order: { id_message: 'DESC' },
        take: limitCount,
      });
    }

    return messages.map((m) => this.toDTO(m, groupId)).reverse();
  }

  async getMessagesSince(groupId: number, timestamp: number | string | Date): Promise<Record<string, unknown>[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const memberships = await membershipRepo.find({ where: { id_group: groupId } });
    const membershipIds = memberships.map((m) => m.id_membership).filter((id): id is number => id !== null);

    if (membershipIds.length === 0) return [];

    const ts = typeof timestamp === 'string' ? new Date(timestamp) : timestamp instanceof Date ? timestamp : new Date(timestamp);

    const messages = await messageRepo.find({
      where: membershipIds.map((id) => ({ id_membership: id, send_at: MoreThan(ts) })),
      order: { send_at: 'ASC' },
    });

    return messages.map((m) => this.toDTO(m, groupId));
  }

  async getById(groupId: number, messageId: number): Promise<Record<string, unknown> & { groupId: number } | null> {
    const messageRepo = AppDataSource.getRepository(Message);
    const message = await messageRepo.findOne({ where: { id_message: messageId } });
    if (!message) return null;
    return { ...this.toDTO(message, groupId), groupId };
  }

  async update(_groupId: number, messageId: number, data: Record<string, unknown>): Promise<void> {
    const messageRepo = AppDataSource.getRepository(Message);
    const message = await messageRepo.findOne({ where: { id_message: messageId } });
    if (!message) throw new Error('Message not found');

    if (data.text !== undefined) message.text_content = data.text as string;
    if (data.metadata !== undefined) {
      message.attachments = JSON.stringify(data.metadata);
    }
    message.is_edited = true;
    message.edited_at = new Date();

    await messageRepo.save(message);
  }

  async findActivePolls(): Promise<Array<Record<string, unknown> & { groupId: number }>> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const messages = await messageRepo.find({
      order: { send_at: 'DESC' },
      take: 1000,
    });

    const polls: Array<Record<string, unknown> & { groupId: number }> = [];
    for (const msg of messages) {
      if (!msg.attachments) continue;
      try {
        const metadata = JSON.parse(msg.attachments);
        if (metadata.encuesta && !metadata.encuesta.isClosed) {
          const membership = await membershipRepo.findOne({ where: { id_membership: msg.id_membership } });
          if (membership && membership.id_group) {
            polls.push({ ...this.toDTO(msg, membership.id_group), groupId: membership.id_group });
          }
        }
      } catch {
        // Not valid JSON, skip
      }
    }

    return polls;
  }

  private toDTO(msg: Message, groupId: number): Record<string, unknown> {
    return {
      id: msg.id_message,
      messageId: msg.id_message,
      senderId: msg.id_membership,
      text: msg.text_content,
      content: msg.text_content,
      createdAt: msg.send_at,
      metadata: msg.attachments ? (() => {
        try { return JSON.parse(msg.attachments); } catch { return {}; }
      })() : {},
      groupId,
    };
  }
}
