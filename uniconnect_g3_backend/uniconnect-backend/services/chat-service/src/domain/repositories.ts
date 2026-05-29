export interface User {
  id: string;
  name?: string;
  displayName?: string;
  email?: string;
  [key: string]: unknown;
}

export interface IChatRepository {
  findById(chatId: number): Promise<{ id: number; participants: number[]; lastMessage?: string } | null>;
  findOrCreateBetween(userA: number, userB: number): Promise<number>;
  updateLastMessage(chatId: number, text: string): Promise<void>;
  findByUserId(userId: number): Promise<Array<{ id: number; participants: number[]; lastMessage?: string }>>;
}

export interface IGroupMemberRepository {
  getGroupMembersWithNames(groupId: number): Promise<User[]>;
  isMember(groupId: number, userId: number): Promise<boolean>;
  getGroupsByUserId(userId: number): Promise<number[]>;
}

export interface IGroupMessageRepository {
  create(groupId: number, messageData: Record<string, unknown>): Promise<string>;
  findWithPagination(groupId: number, limitCount?: number, lastMessageId?: number | null): Promise<Record<string, unknown>[]>;
  getMessagesSince(groupId: number, timestamp: number | string | Date): Promise<Record<string, unknown>[]>;
  getById(groupId: number, messageId: number): Promise<(Record<string, unknown> & { groupId: number }) | null>;
  update(groupId: number, messageId: number, data: Record<string, unknown>): Promise<void>;
  findActivePolls(): Promise<Array<Record<string, unknown> & { groupId: number }>>;
}

export interface IMessageRepository {
  findByChatId(chatId: number): Promise<Record<string, unknown>[]>;
  findWithPagination(chatId: number, limitCount?: number, lastMessageId?: number | null): Promise<Record<string, unknown>[]>;
  getMessagesSince(chatId: number, timestamp: number | string | Date): Promise<Record<string, unknown>[]>;
  create(chatId: number, messageData: Record<string, unknown>): Promise<void>;
  getById(chatId: number, messageId: number): Promise<Record<string, unknown> | null>;
  update(chatId: number, messageId: number, data: Record<string, unknown>): Promise<void>;
}
