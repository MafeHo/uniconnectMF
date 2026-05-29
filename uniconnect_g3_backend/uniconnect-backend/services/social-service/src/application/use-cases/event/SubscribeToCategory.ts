import { IEventSubscriptionRepository } from '../../../domain/repositories';

export class SubscribeToCategory {
  private subscriptionRepo: IEventSubscriptionRepository;

  constructor(subscriptionRepo: IEventSubscriptionRepository) {
    this.subscriptionRepo = subscriptionRepo;
  }

  async execute(userId: number, categoryId: number): Promise<void> {
    const current = await this.subscriptionRepo.findByUser(userId);
    const currentIds = current.map(sub => sub.categoryId);
      
    if (currentIds.includes(categoryId)) {
      const err = new Error('El estudiante ya está suscrito a esta categoría') as Error & { code?: string };
      err.code = 'ALREADY_SUBSCRIBED';
      throw err;
    }
    await this.subscriptionRepo.subscribe(userId, categoryId);
  }
}
export default SubscribeToCategory;
