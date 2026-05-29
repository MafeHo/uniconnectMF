import { AppDataSource } from '@uniconnect/database';
import { Message, Membership } from '@uniconnect/database';
import { LessThan, MoreThan } from 'typeorm';
import { IMessageRepository } from '../../domain/repositories';

export class TypeOrmMessageRepository implements IMessageRepository {
  async findByChatId(chatId: number): Promise<Record<string, unknown>[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const memberships = await membershipRepo.find({ where: { id_group: chatId } });
    const membershipIds = memberships.map((m) => m.id_membership).filter((id): id is number => id !== null);

    if (membershipIds.length === 0) return [];

    const messages = await messageRepo.find({
      where: membershipIds.map((id) => ({ id_membership: id })),
      order: { send_at: 'ASC' },
    });

    return messages.map(this.toDTO);
  }

  async findWithPagination(chatId: number, limitCount = 20, lastMessageId?: number | null): Promise<Record<string, unknown>[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const memberships = await membershipRepo.find({ where: { id_group: chatId } });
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

    return messages.map(this.toDTO).reverse();
  }

  async getMessagesSince(chatId: number, timestamp: number | string | Date): Promise<Record<string, unknown>[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const memberships = await membershipRepo.find({ where: { id_group: chatId } });
    const membershipIds = memberships.map((m) => m.id_membership).filter((id): id is number => id !== null);

    if (membershipIds.length === 0) return [];

    const ts = typeof timestamp === 'string' ? new Date(timestamp) : timestamp instanceof Date ? timestamp : new Date(timestamp);

    const messages = await messageRepo.find({
      where: membershipIds.map((id) => ({ id_membership: id, send_at: MoreThan(ts) })),
      order: { send_at: 'ASC' },
    });

    return messages.map(this.toDTO);
  }

  async create(chatId: number, messageData: Record<string, unknown>): Promise<void> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const messageRepo = AppDataSource.getRepository(Message);

    const senderId = messageData.senderId as number | undefined;
    if (!senderId) throw new Error('senderId is required');

    let membership = await membershipRepo.findOne({ where: { id_group: chatId, id_user: senderId } });
    if (!membership) {
      membership = membershipRepo.create({ id_group: chatId, id_user: senderId, is_admin: false, joined_at: new Date() });
      await membershipRepo.save(membership);
    }

    const message = messageRepo.create({
      id_membership: membership.id_membership!,
      text_content: (messageData.text as string) || null,
      attachments: messageData.fileUrl ? JSON.stringify([{ url: messageData.fileUrl, name: messageData.fileName }]) : null,
    } as Partial<Message>);

    await messageRepo.save(message);
  }

  async getById(_chatId: number, messageId: number): Promise<Record<string, unknown> | null> {
    const messageRepo = AppDataSource.getRepository(Message);
    const message = await messageRepo.findOne({ where: { id_message: messageId } });
    if (!message) return null;
    return this.toDTO(message);
  }

  async update(_chatId: number, messageId: number, data: Record<string, unknown>): Promise<void> {
    const messageRepo = AppDataSource.getRepository(Message);
    const message = await messageRepo.findOne({ where: { id_message: messageId } });
    if (!message) throw new Error('Message not found');

    if (data.text !== undefined) message.text_content = data.text as string;
    if (data.metadata !== undefined) {
      const metadata = data.metadata as Record<string, unknown>;
      if (metadata.reactions) {
        message.attachments = JSON.stringify({ ...JSON.parse(message.attachments || '{}'), reactions: metadata.reactions });
      }
    }
    message.is_edited = true;
    message.edited_at = new Date();

    await messageRepo.save(message);
  }

  private toDTO(msg: Message): Record<string, unknown> {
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
    };
  }
}
