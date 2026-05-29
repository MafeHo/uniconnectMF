import { IMessageRepository } from '../../domain/repositories';

export class GetMessages {
  private messageRepo: IMessageRepository;

  constructor(messageRepo: IMessageRepository) {
    this.messageRepo = messageRepo;
  }

  async execute(chatId: number): Promise<Record<string, unknown>[]> {
    return await this.messageRepo.findByChatId(chatId);
  }
}
