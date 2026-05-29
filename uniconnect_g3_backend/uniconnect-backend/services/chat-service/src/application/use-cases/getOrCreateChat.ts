import { IChatRepository } from '../../domain/repositories';

export class GetOrCreateChat {
  private chatRepo: IChatRepository;

  constructor(chatRepo: IChatRepository) {
    this.chatRepo = chatRepo;
  }

  async execute(userA: number, userB: number): Promise<number> {
    return this.chatRepo.findOrCreateBetween(userA, userB);
  }
}
